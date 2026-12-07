"use client";
import { useRef, useState, useCallback } from "react";

export type RecordingState = "idle" | "recording" | "processing";

interface UseAudioRecorderOptions {
  onAudioReady: (blob: Blob) => Promise<void>;
  maxDurationMs?: number;
}

export function useAudioRecorder({ onAudioReady, maxDurationMs = 60000 }: UseAudioRecorderOptions) {
  const [state, setState] = useState<RecordingState>("idle");
  const [volumeLevel, setVolumeLevel] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number>(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopVolumeMonitor = useCallback(() => {
    cancelAnimationFrame(animFrameRef.current);
    setVolumeLevel(0);
  }, []);

  const startVolumeMonitor = useCallback((stream: MediaStream) => {
    const ctx = new AudioContext();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    analyserRef.current = analyser;
    const data = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      analyser.getByteFrequencyData(data);
      const avg = data.reduce((a, b) => a + b, 0) / data.length;
      setVolumeLevel(Math.min(100, (avg / 128) * 100));
      animFrameRef.current = requestAnimationFrame(tick);
    };
    tick();
  }, []);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      // Use WebM/opus if available, fallback to whatever browser supports
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/ogg;codecs=opus")
        ? "audio/ogg;codecs=opus"
        : "audio/webm";

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stopVolumeMonitor();
        const blob = new Blob(chunksRef.current, { type: mimeType });
        chunksRef.current = [];
        stream.getTracks().forEach((t) => t.stop());
        setState("processing");
        await onAudioReady(blob);
        setState("idle");
      };

      recorder.start(100); // collect data every 100ms
      startVolumeMonitor(stream);
      setState("recording");

      // Auto-stop after max duration
      timeoutRef.current = setTimeout(() => stopRecording(), maxDurationMs);
    } catch (err) {
      console.error("Microphone error:", err);
      setState("idle");
    }
  }, [onAudioReady, maxDurationMs, startVolumeMonitor, stopVolumeMonitor]);

  const stopRecording = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  }, []);

  return { state, volumeLevel, startRecording, stopRecording };
}
