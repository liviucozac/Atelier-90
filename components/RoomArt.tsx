// Illustrated interiors used as placeholders until real job photos arrive.
// `worn` draws the "before" state of a renovation (cracks, stains, old lino floor, bare bulb).

export type RoomPalette = {
  wall: string;
  wallSide: string;
  floor: string;
  accent: string;
  furniture: string;
};

export const palettes: Record<string, RoomPalette> = {
  warm: { wall: "#e9d8c2", wallSide: "#dcc6aa", floor: "#a77a52", accent: "#b4562f", furniture: "#3f3a33" },
  sage: { wall: "#cfd6c4", wallSide: "#bcc6ae", floor: "#c9a77f", accent: "#6e7656", furniture: "#efe7da" },
  mustard: { wall: "#e7c46a", wallSide: "#d6b057", floor: "#8a6a4a", accent: "#2f4a5a", furniture: "#f2ece1" },
  night: { wall: "#2f3a45", wallSide: "#26303a", floor: "#6b4f3a", accent: "#d9a441", furniture: "#c9bba5" },
  blush: { wall: "#ecd2c8", wallSide: "#e0c0b3", floor: "#d8c3a5", accent: "#7d4b3a", furniture: "#5b5148" },
  stone: { wall: "#e6e0d6", wallSide: "#d8d0c3", floor: "#b9b2a6", accent: "#1f1e1c", furniture: "#8a7f70" },
  worn: { wall: "#cfc9b8", wallSide: "#bdb6a3", floor: "#9a8f7a", accent: "#7c7466", furniture: "#5d564b" },
};

export type RoomVariant = "living" | "bedroom" | "library" | "bath" | "kitchen";

export default function RoomArt({
  palette = palettes.warm,
  variant = "living",
  worn = false,
  className = "",
}: {
  palette?: RoomPalette;
  variant?: RoomVariant;
  worn?: boolean;
  className?: string;
}) {
  const p = worn ? palettes.worn : palette;
  const tiled = variant === "bath" || variant === "kitchen";
  return (
    <svg viewBox="0 0 400 300" className={className} preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ilustrație interior">
      <rect width="400" height="300" fill={p.wall} style={{ transition: "fill .6s" }} />
      <polygon points="0,0 70,40 70,210 0,300" fill={p.wallSide} style={{ transition: "fill .6s" }} />
      <polygon points="70,210 400,210 400,300 0,300" fill={p.floor} />

      {/* floor pattern */}
      {worn ? (
        <g opacity="0.25" stroke="#3a352d" strokeWidth="1">
          {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={0} y1={220 + i * 14} x2={400} y2={220 + i * 14} />)}
          <path d="M120 260 q30 -10 60 4 t60 -2" fill="none" />
        </g>
      ) : tiled ? (
        <g opacity="0.22" stroke="#000" strokeWidth="1">
          {[0, 1, 2, 3].map((i) => <line key={i} x1={0} y1={232 + i * 22} x2={400} y2={232 + i * 22} />)}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => <line key={`v${i}`} x1={-40 + i * 80} y1={300} x2={70 + i * 55} y2={210} />)}
        </g>
      ) : (
        <g opacity="0.18" stroke="#000" strokeWidth="1">
          <line x1="40" y1="300" x2="110" y2="210" />
          <line x1="140" y1="300" x2="170" y2="210" />
          <line x1="240" y1="300" x2="240" y2="210" />
          <line x1="340" y1="300" x2="310" y2="210" />
        </g>
      )}

      {/* wall tiles (faianță) for bath & kitchen */}
      {tiled && !worn && (
        <g>
          <rect x="70" y={variant === "bath" ? 90 : 120} width="330" height={variant === "bath" ? 120 : 50} fill={p.furniture} opacity="0.55" />
          <g stroke="#fff" strokeOpacity="0.7" strokeWidth="1">
            {Array.from({ length: 22 }).map((_, i) => (
              <line key={i} x1={70 + i * 15} y1={variant === "bath" ? 90 : 120} x2={70 + i * 15} y2={variant === "bath" ? 210 : 170} />
            ))}
            {Array.from({ length: variant === "bath" ? 8 : 4 }).map((_, i) => (
              <line key={`h${i}`} x1={70} y1={(variant === "bath" ? 90 : 120) + i * 15} x2={400} y2={(variant === "bath" ? 90 : 120) + i * 15} />
            ))}
          </g>
        </g>
      )}

      {/* window */}
      <rect x="250" y="45" width="100" height="110" fill="#f8f4ec" opacity={worn ? 0.6 : 0.85} />
      <rect x="250" y="45" width="100" height="110" fill="none" stroke={p.furniture} strokeOpacity="0.35" strokeWidth="4" />
      <line x1="300" y1="45" x2="300" y2="155" stroke={p.furniture} strokeOpacity="0.35" strokeWidth="3" />

      {variant === "living" && (
        <g>
          <rect x="95" y="160" width="140" height="42" rx="8" fill={p.accent} />
          <rect x="95" y="140" width="140" height="30" rx="10" fill={p.accent} opacity="0.85" />
          <rect x="85" y="150" width="20" height="52" rx="6" fill={p.accent} />
          <rect x="225" y="150" width="20" height="52" rx="6" fill={p.accent} />
          <rect x="130" y="222" width="80" height="8" rx="3" fill={p.furniture} />
          <rect x="138" y="230" width="5" height="18" fill={p.furniture} />
          <rect x="197" y="230" width="5" height="18" fill={p.furniture} />
          {!worn && <circle cx="150" cy="80" r="18" fill="none" stroke={p.furniture} strokeOpacity="0.5" strokeWidth="3" />}
        </g>
      )}
      {variant === "bedroom" && (
        <g>
          <rect x="100" y="120" width="150" height="40" rx="6" fill={p.furniture} />
          <rect x="95" y="160" width="160" height="40" rx="6" fill={p.accent} />
          <rect x="110" y="148" width="50" height="18" rx="8" fill="#f8f4ec" />
          <rect x="190" y="148" width="50" height="18" rx="8" fill="#f8f4ec" />
          <rect x="265" y="172" width="30" height="30" fill={p.furniture} opacity="0.8" />
        </g>
      )}
      {variant === "library" && (
        <g>
          <rect x="95" y="60" width="110" height="145" fill={p.furniture} />
          {[0, 1, 2].map((r) => (
            <g key={r}>
              <rect x="101" y={72 + r * 45} width="98" height="34" fill={p.wallSide} opacity="0.4" />
              {[0, 1, 2, 3, 4, 5, 6].map((b) => (
                <rect key={b} x={104 + b * 13} y={80 + r * 45 + (b % 3) * 3} width="9" height={24 - (b % 3) * 3} fill={b % 2 ? p.accent : "#f2ece1"} />
              ))}
            </g>
          ))}
          <rect x="225" y="165" width="50" height="38" rx="10" fill={p.accent} />
        </g>
      )}
      {variant === "bath" && (
        <g>
          <rect x="95" y="150" width="140" height="52" rx="10" fill="#f8f6f2" stroke={p.furniture} strokeOpacity="0.3" />
          <rect x="105" y="158" width="120" height="14" rx="6" fill={p.wall} opacity="0.5" />
          <rect x="300" y="160" width="40" height="44" rx="6" fill="#f8f6f2" />
          <rect x="296" y="110" width="48" height="40" rx="4" fill="#cfe0ea" opacity="0.8" stroke={p.furniture} strokeOpacity="0.4" />
        </g>
      )}
      {variant === "kitchen" && (
        <g>
          <rect x="70" y="170" width="330" height="40" fill={p.accent} />
          <rect x="70" y="165" width="330" height="7" fill="#efe9df" />
          {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={70 + i * 66} y1={175} x2={70 + i * 66} y2={210} stroke="#000" strokeOpacity="0.2" />)}
          <rect x="80" y="60" width="150" height="50" fill={p.accent} opacity="0.9" />
          <line x1="155" y1="60" x2="155" y2="110" stroke="#000" strokeOpacity="0.2" />
        </g>
      )}

      {worn ? (
        <g>
          {/* cracks & stains */}
          <path d="M190 20 l8 18 -6 14 10 22 -4 16" fill="none" stroke="#5d564b" strokeWidth="1.5" opacity="0.6" />
          <path d="M360 170 l-10 8 4 10 -8 6" fill="none" stroke="#5d564b" strokeWidth="1.2" opacity="0.5" />
          <ellipse cx="40" cy="70" rx="22" ry="30" fill="#8f8569" opacity="0.25" />
          <ellipse cx="230" cy="30" rx="40" ry="12" fill="#8f8569" opacity="0.2" />
          {/* bare bulb */}
          <line x1="200" y1="0" x2="200" y2="40" stroke="#3a352d" strokeWidth="1.5" />
          <circle cx="200" cy="46" r="7" fill="#f3e3a8" />
        </g>
      ) : (
        <g>
          <line x1="370" y1="208" x2="370" y2="110" stroke={p.furniture} strokeWidth="3" />
          <path d="M352 112 L388 112 L380 88 L360 88 Z" fill={p.accent} opacity="0.9" />
          <rect x="40" y="235" width="26" height="28" rx="4" fill={p.furniture} />
          <ellipse cx="45" cy="222" rx="9" ry="20" fill="#5f7a4f" transform="rotate(-20 45 222)" />
          <ellipse cx="60" cy="220" rx="9" ry="22" fill="#6f8b5c" transform="rotate(18 60 220)" />
        </g>
      )}
    </svg>
  );
}
