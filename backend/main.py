"""
FastAPI backend for AI English Tutor
- STT: faster-whisper (large-v3) with CUDA
- Real-time transcription via WebSocket
"""

import json
import logging
import os
import tempfile
import time
import threading
from fastapi import FastAPI, File, UploadFile, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

logger = logging.getLogger("tutor")

app = FastAPI(title="AI English Tutor API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

stt_model = None
model_error = None


def load_models():
    global stt_model, model_error
    from faster_whisper import WhisperModel
    for device, size, dtype in [
        ("cuda", "large-v3", "float16"),
        ("cpu",  "large-v3", "int8"),
    ]:
        try:
            logger.info(f"Loading faster-whisper large-v3 on {device.upper()}...")
            stt_model = WhisperModel(size, device=device, compute_type=dtype)
            logger.info(f"✓ Model ready on {device.upper()}!")
            return
        except Exception as e:
            logger.warning(f"{device.upper()} failed: {e}")


def do_transcribe(audio_bytes: bytes) -> str:
    with tempfile.NamedTemporaryFile(suffix=".webm", delete=False) as tmp:
        tmp.write(audio_bytes)
        tmp_path = tmp.name
    try:
        segments, _ = stt_model.transcribe(tmp_path, language="en", beam_size=3)
        return " ".join(s.text.strip() for s in segments)
    finally:
        os.unlink(tmp_path)


@app.on_event("startup")
async def startup_event():
    threading.Thread(target=load_models, daemon=True).start()


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "model_loaded": stt_model is not None,
        "mock_mode": stt_model is None,
        "error": model_error,
    }


@app.websocket("/ws/transcribe")
async def ws_transcribe(websocket: WebSocket):
    """
    Real-time transcription via WebSocket.
    Client sends audio blobs (WebM) every ~2s.
    Server responds with {text: "..."} for each chunk.
    Final message: {text: "...", final: true}
    """
    await websocket.accept()

    if stt_model is None:
        await websocket.send_text(json.dumps({"error": "Model not loaded yet"}))
        await websocket.close()
        return

    try:
        while True:
            msg = await websocket.receive()

            # "end" signal from client = stop recording
            if msg.get("type") == "websocket.receive" and msg.get("text") == "end":
                await websocket.send_text(json.dumps({"final": True}))
                break

            audio_bytes = msg.get("bytes", b"")
            if not audio_bytes or len(audio_bytes) < 500:
                continue

            text = do_transcribe(audio_bytes)
            if text.strip():
                await websocket.send_text(json.dumps({"text": text}))

    except WebSocketDisconnect:
        pass
    except Exception as e:
        logger.error(f"WS error: {e}")
        try:
            await websocket.send_text(json.dumps({"error": str(e)}))
        except Exception:
            pass
