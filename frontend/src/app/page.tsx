import { TutorChat } from "@/components/TutorChat";
import { BookOpen, Zap } from "lucide-react";

export default function Home() {
  return (
    <div className="h-screen flex flex-col bg-[#f5f7fa]">
      <header className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white flex-shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-violet-100 border border-violet-200 flex items-center justify-center">
            <BookOpen size={18} className="text-violet-600" />
          </div>
          <div>
            <h1 className="text-slate-800 font-semibold text-base leading-tight">AI English Tutor</h1>
            <p className="text-slate-400 text-xs">Local · Private · Free</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Zap size={12} className="text-yellow-500" />
          <span>faster-whisper large-v3</span>
        </div>
      </header>

      <main className="flex-1 overflow-hidden">
        <TutorChat />
      </main>
    </div>
  );
}
