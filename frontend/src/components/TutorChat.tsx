"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRealtimeRecorder } from "@/hooks/useRealtimeRecorder";
import { RecordButton } from "./RecordButton";
import { MessageBubble } from "./MessageBubble";
import { Message } from "@/types/tutor";
import { AlertCircle, Wifi, WifiOff } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const WS_URL  = API_URL.replace("http", "ws") + "/ws/transcribe";

const WELCOME_MESSAGE: Message = {
  id: "welcome",
  type: "tutor",
  timestamp: new Date(),
  text: "Hello! I'm your AI English tutor. Press the microphone button and speak in English. I'll transcribe exactly what you say. Let's go!",
};

export function TutorChat() {
  const [messages, setMessages]   = useState<Message[]>([WELCOME_MESSAGE]);
  const [liveText, setLiveText]   = useState<string>("");   // text appearing in real-time
  const [error, setError]         = useState<string | null>(null);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [modelReady, setModelReady]       = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Health polling — fast until model ready
  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch(`${API_URL}/health`, { signal: AbortSignal.timeout(3000) });
        if (res.ok) {
          const data = await res.json();
          setBackendOnline(true);
          setModelReady(!data.mock_mode);
        } else {
          setBackendOnline(false);
          setModelReady(false);
        }
      } catch {
        setBackendOnline(false);
        setModelReady(false);
      }
    };
    check();
    const interval = setInterval(check, modelReady ? 10000 : 2000);
    return () => clearInterval(interval);
  }, [modelReady]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, liveText]);

  const handlePartial = useCallback((text: string) => {
    setLiveText(text);
  }, []);

  const handleFinal = useCallback((text: string) => {
    setLiveText("");
    if (!text.trim()) return;
    setMessages((prev) => [...prev, {
      id: Date.now().toString(),
      type: "user",
      timestamp: new Date(),
      transcript: text,
      corrections: [],
    }]);
  }, []);

  const { state, volumeLevel, startRecording, stopRecording } = useRealtimeRecorder({
    wsUrl: WS_URL,
    onPartial: handlePartial,
    onFinal: handleFinal,
  });

  const handleStart = useCallback(async () => {
    setError(null);
    try {
      await startRecording();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Connection error");
    }
  }, [startRecording]);

  const isModelLoading = backendOnline && !modelReady;
  const isRecording = state === "recording";

  return (
    <div className="flex flex-col h-full">
      {/* Status bar */}
      <div className={`flex items-center gap-2 px-4 py-2 text-xs border-b transition-colors ${
        backendOnline
          ? "text-emerald-600 border-slate-100 bg-emerald-50"
          : backendOnline === false
          ? "text-red-500 border-slate-100 bg-red-50"
          : "text-slate-400 border-slate-100"
      }`}>
        {backendOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
        {backendOnline
          ? modelReady
            ? "Backend connected · faster-whisper large-v3"
            : "Backend connected · loading model..."
          : backendOnline === false
          ? "Backend offline — run ./start.sh"
          : "Checking backend..."}
      </div>

      {/* Model loading bar */}
      {isModelLoading && (
        <div className="mx-4 mt-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold text-slate-700">Loading faster-whisper large-v3</p>
            <span className="text-xs text-slate-400">please wait...</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full w-2/5 bg-violet-500 rounded-full"
              style={{ animation: "loading 1.5s ease-in-out infinite" }} />
          </div>
          <p className="text-xs text-slate-400 mt-2">
            Loading AI model into memory. This takes ~30 seconds on first start.
          </p>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}

        {/* Live transcription bubble */}
        {(isRecording || state === "processing") && (
          <div className="flex gap-3 items-start flex-row-reverse">
            <div className="w-8 h-8 rounded-full bg-violet-100 border border-violet-200 flex items-center justify-center text-sm flex-shrink-0">
              🎤
            </div>
            <div className="bg-violet-600 rounded-2xl rounded-tr-sm px-4 py-3 shadow-sm max-w-lg">
              {liveText ? (
                <p className="text-white text-sm">
                  {liveText}
                  <span className="inline-block w-0.5 h-4 bg-white/70 ml-1 animate-pulse align-middle" />
                </p>
              ) : (
                <div className="flex gap-1 items-center h-5">
                  <span className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              )}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="mx-4 mb-2 flex items-center gap-2 text-xs text-red-500 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          <AlertCircle size={12} />
          {error}
        </div>
      )}

      <div className="border-t border-slate-200 bg-white px-4 py-6 flex justify-center">
        <RecordButton
          state={isModelLoading ? "processing" : state}
          volumeLevel={volumeLevel}
          onStart={handleStart}
          onStop={stopRecording}
        />
      </div>
    </div>
  );
}
