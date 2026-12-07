"use client";
import { Message } from "@/types/tutor";
import { CheckCircle, Lightbulb } from "lucide-react";

export function MessageBubble({ message }: { message: Message }) {
  if (message.type === "tutor") {
    return (
      <div className="flex gap-3 items-start">
        <div className="w-8 h-8 rounded-full bg-violet-100 border border-violet-200 flex items-center justify-center text-sm flex-shrink-0">
          🤖
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 max-w-lg shadow-sm">
          <p className="text-slate-700 text-sm">{message.text}</p>
        </div>
      </div>
    );
  }

  const hasCorrections = message.corrections && message.corrections.length > 0;

  return (
    <div className="flex gap-3 items-start flex-row-reverse">
      <div className="w-8 h-8 rounded-full bg-violet-100 border border-violet-200 flex items-center justify-center text-sm flex-shrink-0">
        🎤
      </div>
      <div className="flex flex-col gap-2 max-w-lg items-end">
        <div className="bg-violet-600 rounded-2xl rounded-tr-sm px-4 py-3 shadow-sm">
          <p className="text-white text-sm">{message.transcript}</p>
        </div>

        {hasCorrections && (
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 w-full space-y-2 shadow-sm">
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wide flex items-center gap-1">
              <CheckCircle size={12} className="text-emerald-500" /> Corrections
            </p>
            {message.corrections!.map((c, i) => (
              <div key={i} className="text-xs space-y-0.5">
                <div className="flex gap-2 items-center flex-wrap">
                  <span className="line-through text-red-400">{c.original}</span>
                  <span className="text-slate-300">→</span>
                  <span className="text-emerald-600 font-medium">{c.fixed}</span>
                </div>
                <p className="text-slate-400">{c.explanation}</p>
              </div>
            ))}
          </div>
        )}

        {message.tip && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 w-full">
            <p className="text-xs text-amber-700 flex items-start gap-1.5">
              <Lightbulb size={12} className="flex-shrink-0 mt-0.5 text-amber-500" />
              {message.tip}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
