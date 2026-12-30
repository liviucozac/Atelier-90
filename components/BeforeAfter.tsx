"use client";

import { useT } from "./Lang";
import { animate } from "framer-motion";
import { useEffect, useRef, useState } from "react";

// Drag-to-compare slider. Pass any two nodes of the same size.
export default function BeforeAfter({
  before,
  after,
  className = "",
  initial = 50,
  sweep = false,
  id,
}: {
  before: React.ReactNode;
  after: React.ReactNode;
  className?: string;
  initial?: number;
  /** opens on "before" and slides to its place once, to show that it moves */
  sweep?: boolean;
  id?: string;
}) {
  const t = useT();
  const [v, setV] = useState(sweep ? 100 : initial);
  const intro = useRef<{ stop: () => void } | null>(null);
  useEffect(() => {
    if (!sweep) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setV(initial);
    intro.current = animate(100, initial, { delay: 0.9, duration: 1.8, ease: [0.65, 0, 0.35, 1], onUpdate: setV });
    return () => intro.current?.stop();
  }, [sweep, initial]);
  return (
    <div id={id} className={`relative overflow-hidden select-none ${className}`}>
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
        onPointerDown={() => intro.current?.stop()}
        onChange={(e) => { intro.current?.stop(); setV(+e.target.value); }}
        className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
        aria-label={t("Compară înainte și după")}
      />
    </div>
  );
}
