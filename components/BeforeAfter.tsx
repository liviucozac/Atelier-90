"use client";

import { useT } from "./Lang";
import { useState } from "react";

// Drag-to-compare slider. Pass any two nodes (illustrations now, <img>/<Image> for real photos later).
export default function BeforeAfter({
  before,
  after,
  className = "",
  initial = 50,
}: {
  before: React.ReactNode;
  after: React.ReactNode;
  className?: string;
  initial?: number;
}) {
  const t = useT();
  const [v, setV] = useState(initial);
  return (
    <div className={`relative overflow-hidden select-none ${className}`}>
      <div className="absolute inset-0">{after}</div>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - v}% 0 0)` }}>
        {before}
      </div>
      <div className="absolute inset-y-0 w-0.5 bg-white shadow pointer-events-none" style={{ left: `${v}%` }}>
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-white shadow-lg flex items-center justify-center text-sm text-night">
          ⇆
        </div>
      </div>
      <span className="absolute top-3 left-3 rounded-full bg-night/80 text-day text-[11px] px-2.5 py-1 pointer-events-none">{t("Înainte")}</span>
      <span className="absolute top-3 right-3 rounded-full bg-white/90 text-night text-[11px] px-2.5 py-1 pointer-events-none">{t("După")}</span>
      <input
        type="range"
        min={0}
        max={100}
        value={v}
        onChange={(e) => setV(+e.target.value)}
        className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
        aria-label={t("Compară înainte și după")}
      />
    </div>
  );
}
