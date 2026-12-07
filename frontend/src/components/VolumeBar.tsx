"use client";

interface VolumeBarProps {
  level: number;
}

export function VolumeBar({ level }: VolumeBarProps) {
  const bars = 20;
  const active = Math.round((level / 100) * bars);

  return (
    <div className="flex items-center gap-0.5 h-8">
      {Array.from({ length: bars }).map((_, i) => (
        <div
          key={i}
          className={`w-1.5 rounded-full transition-all duration-75 ${
            i < active
              ? i < bars * 0.6 ? "bg-violet-400" : i < bars * 0.85 ? "bg-amber-400" : "bg-red-400"
              : "bg-slate-200"
          }`}
          style={{ height: `${30 + Math.sin((i / bars) * Math.PI) * 70}%` }}
        />
      ))}
    </div>
  );
}
