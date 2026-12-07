"use client";
import { useCallback, useRef, useState } from "react";

export type RecordingState = "idle" | "recording" | "processing";

interface UseRealtimeRecorderOptions {
  wsUrl: string;
  onPartial: (text: string) => void;  // called as text comes in
  onFinal: (text: string) => void;    // called when recording stops
}

export function useRealtimeRecorder({ wsUrl, onPartial, onFinal }: UseRealtimeRecorderOptions) {
  const [state, setState] = useState<RecordingState>("idle");
  const [volumeLevel, setVolumeLevel] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const chunksRef = useRef<Blob[]>([]);          // all chunks from start (keeps WebM header)
  const latestTextRef = useRef<string>("");
  const animRef = useRef<number>(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopVolumeMonitor = useCallback(() => {
    cancelAnimationFrame(animRef.current);
    setVolumeLevel(0);
  }, []);

  const startVolumeMonitor = useCallback((stream: MediaStream) => {
    const ctx = new AudioContext();
    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    src.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      analyser.getByteFrequencyData(data);
      const avg = data.reduce((a, b) => a + b, 0) / data.length;
      setVolumeLevel(Math.min(100, (avg / 128) * 100));
      animRef.current = requestAnimationFrame(tick);
    };
    tick();
  }, []);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      latestTextRef.current = "";

      // Open WebSocket
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.error) return;
        if (msg.text) {
          latestTextRef.current = msg.text;
          onPartial(msg.text);
        }
        if (msg.final) {
          onFinal(latestTextRef.current);
          setState("idle");
        }
      };

      // Wait for WS to open
      await new Promise<void>((resolve, reject) => {
        ws.onopen  = () => resolve();
        ws.onerror = () => reject(new Error("WebSocket connection failed"));
        ws.onclose = (e) => { if (e.code !== 1000) reject(new Error(`WS closed: ${e.code}`)); };
        setTimeout(() => reject(new Error("WS timeout")), 5000);
      });

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.start(100); // collect data every 100ms
      startVolumeMonitor(stream);
      setState("recording");

      // Every 2 seconds, send accumulated audio blob to WS
      intervalRef.current = setInterval(() => {
        if (chunksRef.current.length === 0 || ws.readyState !== WebSocket.OPEN) return;
        const blob = new Blob(chunksRef.current, { type: mimeType });
        blob.arrayBuffer().then((buf) => ws.send(buf));
      }, 2000);

    } catch (err) {
      console.error("Recording error:", err);
      wsRef.current?.close();
      setState("idle");
      throw err;
    }
  }, [wsUrl, onPartial, onFinal, startVolumeMonitor]);

  const stopRecording = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    stopVolumeMonitor();

    const recorder = mediaRecorderRef.current;
    const ws = wsRef.current;

    if (recorder?.state === "recording") {
      recorder.stop();
      recorder.stream.getTracks().forEach((t) => t.stop());
    }

    // Send final full blob, then "end" signal
    setTimeout(() => {
      if (ws?.readyState === WebSocket.OPEN) {
        const mimeType = "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mimeType });
        blob.arrayBuffer().then((buf) => {
          ws.send(buf);
          setTimeout(() => ws.send("end"), 500);
        });
      }
      setState("processing");
    }, 200);
  }, [stopVolumeMonitor]);

  return { state, volumeLevel, startRecording, stopRecording };
}
