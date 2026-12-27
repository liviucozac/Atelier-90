"use client";

import { useT } from "@/components/Lang";

// Atelier 90° — Amenajări Interioare
// Mark: a room seen from above — four walls with an open door and its swing arc (the architect's
// floor-plan symbol), "90°" inside. Works in one colour; the brick door swing is the only accent.

export function LogoMark({ className = "", accent = true }: { className?: string; accent?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* walls of a room, seen from above, with a door opening */}
      <path d="M29 55 H9 V9 H55 V55 H52" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="square" />
      {/* door leaf + swing */}
      <line x1="52" y1="55" x2="52" y2="32" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M52 32 A23 23 0 0 0 29 55" fill="none" stroke={accent ? "var(--color-brick, #b4562f)" : "currentColor"} strokeWidth="2.2" strokeLinecap="round" />
      <text x="28" y="32" textAnchor="middle" fontFamily="Fraunces Variable, Georgia, serif" fontSize="15" fontWeight="600" fill="currentColor" letterSpacing="-0.5">
        90°
      </text>
    </svg>
  );
}

export default function Logo({ className = "", light = false }: { className?: string; light?: boolean }) {
  const t = useT();
  return (
    <span className={`inline-flex items-center gap-2.5 ${light ? "text-day" : "text-graphite"} ${className}`}>
      <LogoMark className="w-9 h-9 md:w-10 md:h-10" />
      <span className="flex flex-col leading-none whitespace-nowrap">
        <span className="font-display text-[1.35rem] md:text-[1.55rem] tracking-tight" data-logo="name">Atelier 90°</span>
        <span data-logo="line" className={`mt-1 text-[9px] md:text-[10px] uppercase tracking-[0.28em] ${light ? "text-day/60" : "text-muted"}`}>
          {t("Amenajări interioare")}
        </span>
      </span>
    </span>
  );
}

