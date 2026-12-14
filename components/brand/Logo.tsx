// Sorin Radu — Amenajări Interioare
// Mark: a doorway arch (the interior) holding an "SR" monogram, resting on a spirit-level line
// (the craft). Works in one colour; accent bubble optional.

export function LogoMark({ className = "", accent = true }: { className?: string; accent?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M12 56 V28 A20 20 0 0 1 52 28 V56"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <text
        x="32"
        y="45"
        textAnchor="middle"
        fontFamily="Fraunces Variable, Georgia, serif"
        fontSize="21"
        fontWeight="560"
        fill="currentColor"
        letterSpacing="-0.5"
      >
        SR
      </text>
      <line x1="6" y1="56" x2="58" y2="56" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      <rect x="25" y="52.4" width="14" height="7.2" rx="3.6" fill={accent ? "var(--color-brick, #b4562f)" : "currentColor"} />
      <circle cx="32" cy="56" r="1.7" fill="var(--color-lime, #f2eee6)" />
    </svg>
  );
}

export default function Logo({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${light ? "text-lime" : "text-graphite"} ${className}`}>
      <LogoMark className="w-9 h-9 md:w-10 md:h-10" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.35rem] md:text-[1.55rem] tracking-tight">Sorin Radu</span>
        <span className={`mt-1 text-[9px] md:text-[10px] uppercase tracking-[0.28em] ${light ? "text-lime/60" : "text-muted"}`}>
          Amenajări interioare
        </span>
      </span>
    </span>
  );
}
