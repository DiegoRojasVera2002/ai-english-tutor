"use client";

interface ScoreBadgeProps {
  score: number;
}

export function ScoreBadge({ score }: ScoreBadgeProps) {
  const color =
    score >= 85 ? "text-emerald-400 border-emerald-400/40 bg-emerald-400/10" :
    score >= 65 ? "text-yellow-400 border-yellow-400/40 bg-yellow-400/10" :
    "text-red-400 border-red-400/40 bg-red-400/10";

  const label =
    score >= 90 ? "Excellent" :
    score >= 80 ? "Good" :
    score >= 65 ? "Fair" :
    "Needs work";

  return (
    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${color}`}>
      <span className="text-base leading-none">{score}</span>
      <span>{label}</span>
    </div>
  );
}
