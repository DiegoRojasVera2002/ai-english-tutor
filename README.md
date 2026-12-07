# AI English Tutor: speaking practice with local speech recognition

Practice speaking English out loud. The browser streams your voice to a FastAPI backend running
**faster-whisper large-v3 locally** (GPU if available, CPU otherwise), and the transcript appears
in a chat with room for corrections, tips and a fluency score. No audio leaves your machine.

![Next.js](https://img.shields.io/badge/Next.js-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-WebSocket-009688?logo=fastapi&logoColor=white)
![Whisper](https://img.shields.io/badge/faster--whisper-large--v3-412991)

## How it works

```
Browser (Next.js)
  getUserMedia → MediaRecorder (webm/opus, 100 ms chunks) + AnalyserNode volume meter
        │ WebSocket /ws/transcribe
        ▼
FastAPI
  faster-whisper large-v3 · tries CUDA float16 first, falls back to CPU int8
        │ {"text": "..."} → {"final": true}
        ▼
Chat UI: message bubbles · corrections · tip · fluency score badge
```

- **Model loading with fallback:** the server tries `cuda/float16`, then `cpu/int8`, and reports its state on `/health`
- **Real-time capture:** `useRealtimeRecorder` streams small chunks over a WebSocket and drives a live volume bar
- **Typed tutor contract** (`types/tutor.ts`): transcript, corrected sentence, list of corrections
  with explanations, tip and fluency score

## Status

Speech-to-text and the chat UI work end to end. The correction fields are rendered by the UI but not
filled yet; the next step is an LLM pass that returns the `TutorResponse` JSON.

## Run

```bash
./start.sh          # sets up backend (uv, Python 3.11) and frontend, then starts both
```

Or manually:

```bash
cd backend && uv venv && uv pip install -r requirements.txt && uvicorn main:app --port 8000
cd frontend && echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local && npm install && npm run dev
```

The first start downloads the large-v3 model (~3 GB).

## Structure

```
backend/main.py                 # model loading, /health, /ws/transcribe
frontend/src/components/        # TutorChat, MessageBubble, RecordButton, VolumeBar, ScoreBadge
frontend/src/hooks/             # useRealtimeRecorder (streaming), useAudioRecorder
frontend/src/types/tutor.ts
start.sh                        # one-command setup and launch
```

---

Built by [Diego Rojas](https://github.com/DiegoRojasVera2002).
