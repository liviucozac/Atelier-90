// Illustrated "photo" of a room, used as the built-in demo for photo mode.
// Swap for real photos (before = furnished, after = AI-emptied) in /public/rooms/.
// Coordinates: 1200 × 800.

export const DEMO_W = 1200;
export const DEMO_H = 800;

// Wall regions for the demo image (what segmentation would return).
// The back wall has the window cut out (even-odd fill).
export const demoWalls = [
  { id: "back", name: "Peretele din spate", d: "M260 110 H1200 V548 H260 Z M806 162 H1054 V444 H806 Z" },
  { id: "left", name: "Peretele din stânga", d: "M0 0 L260 110 L260 548 L0 782 Z" },
];

export function DemoRoom({ furnished }: { furnished: boolean }) {
  return (
    <g>
      <defs>
        <radialGradient id="dr-light" cx="0.72" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d9d5ce" />
        </radialGradient>
        <linearGradient id="dr-side" x1="0" x2="1">
          <stop offset="0" stopColor="#c9c4bb" />
          <stop offset="1" stopColor="#e4e0d9" />
        </linearGradient>
        <linearGradient id="dr-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b48b62" />
          <stop offset="1" stopColor="#8d6a48" />
        </linearGradient>
        <linearGradient id="dr-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfe3f1" />
          <stop offset="1" stopColor="#f4efe4" />
        </linearGradient>
        <radialGradient id="dr-shadow">
          <stop offset="0" stopColor="#000" stopOpacity="0.35" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* ceiling, walls, floor */}
      <polygon points="0,0 1200,0 1200,110 260,110" fill="#f2f0ec" />
      <rect x="260" y="110" width="940" height="450" fill="url(#dr-light)" />
      <polygon points="0,0 260,110 260,560 0,800" fill="url(#dr-side)" />
      <polygon points="260,560 1200,560 1200,800 0,800" fill="url(#dr-floor)" />
      <g stroke="#6e5238" strokeOpacity="0.35" strokeWidth="2">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <line key={i} x1={260 + i * 118} y1="560" x2={-60 + i * 170} y2="800" />
        ))}
      </g>
      {/* skirting */}
      <rect x="260" y="548" width="940" height="12" fill="#f7f5f1" />
      <polygon points="0,782 260,548 260,560 0,800" fill="#efece6" />

      {/* window */}
      <rect x="820" y="170" width="220" height="260" fill="url(#dr-sky)" />
      <rect x="820" y="170" width="220" height="260" fill="none" stroke="#f7f5f1" strokeWidth="14" />
      <line x1="930" y1="170" x2="930" y2="430" stroke="#f7f5f1" strokeWidth="8" />
      <rect x="806" y="430" width="248" height="14" fill="#f7f5f1" />
      {/* light patch on floor */}
      <polygon points="800,600 1060,600 1120,760 760,760" fill="#fff6e0" opacity="0.25" />

      {furnished && (
        <g>
          {/* rug */}
          <ellipse cx="640" cy="680" rx="330" ry="70" fill="#c9b79c" />
          <ellipse cx="640" cy="680" rx="290" ry="55" fill="none" stroke="#f2ece1" strokeWidth="6" />
          {/* bookshelf */}
          <ellipse cx="380" cy="568" rx="110" ry="14" fill="url(#dr-shadow)" />
          <rect x="300" y="190" width="160" height="372" fill="#7a5a3e" />
          {[0, 1, 2].map((r) => (
            <g key={r}>
              <rect x="312" y={204 + r * 118} width="136" height="102" fill="#5c432e" />
              {Array.from({ length: 9 }).map((_, b) => (
                <rect
                  key={b}
                  x={316 + b * 14.5}
                  y={226 + r * 118 + ((b * 5 + r) % 3) * 8}
                  width="11"
                  height={80 - ((b * 5 + r) % 3) * 8}
                  fill={["#b5653a", "#2f4a5a", "#e2b74f", "#f2ece1", "#5f6f52"][(b + r) % 5]}
                />
              ))}
            </g>
          ))}
          {/* sofa */}
          <ellipse cx="640" cy="650" rx="240" ry="22" fill="url(#dr-shadow)" />
          <rect x="430" y="470" width="420" height="110" rx="26" fill="#5f6f52" />
          <rect x="460" y="540" width="360" height="80" rx="18" fill="#6c7d5e" />
          <rect x="410" y="510" width="60" height="120" rx="20" fill="#56654a" />
          <rect x="810" y="510" width="60" height="120" rx="20" fill="#56654a" />
          <rect x="490" y="495" width="90" height="60" rx="16" fill="#e2b74f" />
          <rect x="700" y="495" width="90" height="60" rx="16" fill="#f2ece1" />
          {/* lamp */}
          <ellipse cx="1110" cy="640" rx="40" ry="8" fill="url(#dr-shadow)" />
          <rect x="1106" y="330" width="8" height="305" fill="#2f2a25" />
          <polygon points="1060,340 1160,340 1140,280 1080,280" fill="#f1e6cf" />
          <rect x="1080" y="632" width="60" height="8" rx="4" fill="#2f2a25" />
          {/* plant */}
          <rect x="140" y="620" width="70" height="80" rx="8" fill="#3e3a35" />
          <ellipse cx="160" cy="570" rx="24" ry="60" fill="#5f7a4f" transform="rotate(-18 160 570)" />
          <ellipse cx="195" cy="565" rx="22" ry="62" fill="#6f8b5c" transform="rotate(20 195 565)" />
          <ellipse cx="178" cy="545" rx="18" ry="58" fill="#56704a" />
          {/* frame on wall */}
          <rect x="560" y="250" width="160" height="110" fill="#f2ece1" stroke="#2f2a25" strokeWidth="6" />
          <circle cx="640" cy="305" r="28" fill="#b5653a" opacity="0.8" />
        </g>
      )}
    </g>
  );
}
