"use client";
import { Mic, MicOff, Loader2 } from "lucide-react";
import { RecordingState } from "@/hooks/useAudioRecorder";
import { VolumeBar } from "./VolumeBar";

interface RecordButtonProps {
  state: RecordingState;
  volumeLevel: number;
  onStart: () => void;
  onStop: () => void;
}

export function RecordButton({ state, volumeLevel, onStart, onStop }: RecordButtonProps) {
  const isRecording = state === "recording";
  const isProcessing = state === "processing";

  return (
    <div className="flex flex-col items-center gap-4">
      <div className={`transition-opacity duration-300 ${isRecording ? "opacity-100" : "opacity-0"}`}>
        <VolumeBar level={volumeLevel} />
      </div>

      <button
        onClick={isRecording ? onStop : onStart}
        disabled={isProcessing}
        className={`
          relative w-20 h-20 rounded-full flex items-center justify-center
          transition-all duration-200 select-none
          ${isRecording
            ? "bg-red-500 hover:bg-red-600 shadow-lg shadow-red-200 scale-110"
            : isProcessing
            ? "bg-slate-200 cursor-not-allowed"
            : "bg-violet-600 hover:bg-violet-500 shadow-lg shadow-violet-200 hover:scale-105 active:scale-95"
          }
        `}
      >
        {isRecording && (
          <span className="absolute inset-0 rounded-full bg-red-400 animate-ping opacity-30" />
        )}
        {isProcessing ? (
          <Loader2 size={28} className="text-slate-400 animate-spin" />
        ) : isRecording ? (
          <MicOff size={28} className="text-white" />
        ) : (
          <Mic size={28} className="text-white" />
        )}
      </button>

      <p className="text-sm text-slate-400">
        {isProcessing ? "Processing..." : isRecording ? "Tap to stop" : "Tap to speak"}
      </p>
    </div>
  );
}
