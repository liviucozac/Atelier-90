// The illustrated room of the photo mode. The room itself is fixed; every object is drawn by <Sprite>
// in centimetres and placed by lib/demo-room.ts, so it can be removed, moved, recoloured or added.
// Coordinates: 1200 × 800.

import { boxOf, inOrder, scaleAt, sizeOf, type DemoItem, type SpriteType, type StyleId } from "@/lib/demo-room";

export { DEMO_W, DEMO_H } from "@/lib/demo-room";

// Wall regions for the demo image (what segmentation would return).
// The back wall has the window cut out (even-odd fill).
export const demoWalls = [
  { id: "back", name: "Peretele din spate", d: "M260 110 H1200 V548 H260 Z M806 162 H1054 V444 H806 Z" },
  { id: "left", name: "Peretele din stânga", d: "M0 0 L260 110 L260 548 L0 782 Z" },
];

/** Colour a moved towards b. */
function mix(a: string, b: string, k: number) {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k).toString(16).padStart(2, "0")).join("");
}
const dark = (c: string, k = 0.2) => mix(c, "#1a1410", k);
const light = (c: string, k = 0.2) => mix(c, "#ffffff", k);

type Kit = { wood: string; fabric: string; second: string; cushions: [string, string]; metal: string; textile: string; pot: string; art: string; r: number; shade: "cone" | "globe" | "dome" };
const KITS: Record<StyleId, Kit> = {
  modern: { wood: "#8b6a4c", fabric: "#8d8f92", second: "#3d4247", cushions: ["#2f3438", "#e9e6e0"], metal: "#2a2a2b", textile: "#d9d7d2", pot: "#e9e6e0", art: "#3d4247", r: 5, shade: "globe" },
  scandinav: { wood: "#d3ac7c", fabric: "#d9d3c7", second: "#8fa39a", cushions: ["#8fa39a", "#f3efe7"], metal: "#b7ab98", textile: "#ece6da", pot: "#f4f1ea", art: "#8fa39a", r: 14, shade: "cone" },
  clasic: { wood: "#7a5a3e", fabric: "#5f6f52", second: "#8e4a34", cushions: ["#e2b74f", "#f2ece1"], metal: "#b08d3c", textile: "#c9b79c", pot: "#3e3a35", art: "#b5653a", r: 22, shade: "cone" },
  industrial: { wood: "#6b4a33", fabric: "#8a5232", second: "#4b4a48", cushions: ["#3a3a3c", "#b98a5e"], metal: "#262525", textile: "#77736c", pot: "#4b4a48", art: "#262525", r: 6, shade: "dome" },
  japandi: { wood: "#b58f66", fabric: "#c9bca6", second: "#6f6a5c", cushions: ["#6f6a5c", "#e8dfcf"], metal: "#2f2b27", textile: "#ddd2bd", pot: "#58544b", art: "#2f2b27", r: 9, shade: "globe" },
  boho: { wood: "#a8764a", fabric: "#c0714a", second: "#5d7455", cushions: ["#e2b74f", "#5d7455"], metal: "#c79a55", textile: "#e4cfa9", pot: "#c0714a", art: "#e2b74f", r: 18, shade: "cone" },
};

const R = (p: { x: number; y: number; w: number; h: number; c: string; r?: number; o?: number }) => (
  <rect x={p.x} y={p.y} width={p.w} height={p.h} rx={p.r} fill={p.c} opacity={p.o} />
);
/** Left-to-right shading laid over a shape, so flat colours get some volume. */
const Vol = (p: { x: number; y: number; w: number; h: number; r?: number }) => <rect x={p.x} y={p.y} width={p.w} height={p.h} rx={p.r} fill="url(#dr-vol)" />;
const Legs = ({ w, h, c, t = 4, inset = 6 }: { w: number; h: number; c: string; t?: number; inset?: number }) => (
  <>
    <R x={-w / 2 + inset} y={-h} w={t} h={h} c={c} />
    <R x={w / 2 - inset - t} y={-h} w={t} h={h} c={c} />
  </>
);
const BOOKS = ["#b5653a", "#2f4a5a", "#e2b74f", "#f2ece1", "#5f6f52"];

/** One object, in centimetres. Origin: middle of the bottom edge (ceiling objects: the point they hang from). */
function Sprite({ i }: { i: DemoItem }) {
  const k = KITS[i.style];
  const { w, d, h } = sizeOf(i);
  const x = -w / 2, y = -h;
  switch (i.type) {
    case "photo":
      return <image href={i.url} x={x} y={y} width={w} height={h} preserveAspectRatio="none" />;
    case "rug": {
      const c = i.color ?? k.textile, ry = d * 0.17;
      if (i.style === "boho" || i.style === "clasic" || i.style === "scandinav")
        return (
          <g>
            <ellipse rx={w / 2} ry={ry} fill={c} />
            <ellipse rx={w * 0.44} ry={ry * 0.82} fill="none" stroke={dark(c, 0.28)} strokeWidth="2" />
            <ellipse rx={w * 0.36} ry={ry * 0.62} fill="none" stroke={light(c, 0.5)} strokeWidth="3" strokeDasharray={i.style === "boho" ? "5 4" : undefined} />
          </g>
        );
      return (
        <g>
          <polygon points={`${x + 14},${-ry} ${-x - 14},${-ry} ${-x},${ry} ${x},${ry}`} fill={c} />
          <polygon points={`${x + 21},${-ry * 0.8} ${-x - 21},${-ry * 0.8} ${-x - 10},${ry * 0.78} ${x + 10},${ry * 0.78}`} fill="none" stroke={dark(c, 0.2)} strokeWidth="1.5" />
        </g>
      );
    }
    case "sofa": {
      const c = i.color ?? k.fabric, r = k.r, leg = 10;
      return (
        <g>
          <Legs w={w} h={leg + 4} c={i.style === "industrial" || i.style === "modern" ? k.metal : k.wood} inset={14} />
          <R x={x + 8} y={y} w={w - 16} h={58} c={dark(c, 0.1)} r={r} />
          {[0, 1, 2].map((n) => <R key={n} x={x + 20 + n * 61} y={y + 7} w={58} h={40} c={c} r={Math.min(r, 10)} />)}
          <R x={x + 12} y={-leg - 34} w={w - 24} h={34} c={dark(c, 0.16)} r={5} />
          {[0, 1].map((n) => <R key={n} x={x + 20 + n * 91} y={-leg - 38} w={89} h={19} c={light(c, 0.1)} r={6} />)}
          <R x={x} y={-leg - 50} w={23} h={50} c={dark(c, 0.06)} r={Math.min(r, 11)} />
          <R x={-x - 23} y={-leg - 50} w={23} h={50} c={dark(c, 0.06)} r={Math.min(r, 11)} />
          <g transform="rotate(-8 -62 -55)"><R x={-80} y={-70} w={36} h={34} c={k.cushions[0]} r={7} /></g>
          <g transform="rotate(7 62 -55)"><R x={44} y={-70} w={36} h={34} c={k.cushions[1]} r={7} /></g>
          <Vol x={x} y={y} w={w} h={h - leg} r={r} />
        </g>
      );
    }
    case "armchair": {
      const c = i.color ?? k.second;
      return (
        <g>
          <Legs w={w} h={18} c={i.style === "industrial" ? k.metal : k.wood} inset={8} />
          <R x={x + 7} y={y} w={w - 14} h={62} c={dark(c, 0.12)} r={Math.max(k.r, 8)} />
          <R x={x + 14} y={y + 7} w={w - 28} h={44} c={c} r={Math.min(k.r, 12)} />
          <R x={x + 8} y={-44} w={w - 16} h={30} c={dark(c, 0.18)} r={5} />
          <R x={x + 14} y={-48} w={w - 28} h={17} c={light(c, 0.1)} r={6} />
          <R x={x} y={-58} w={16} h={46} c={dark(c, 0.05)} r={8} />
          <R x={-x - 16} y={-58} w={16} h={46} c={dark(c, 0.05)} r={8} />
          <Vol x={x + 7} y={y} w={w - 14} h={62} r={Math.max(k.r, 8)} />
        </g>
      );
    }
    case "coffee": case "table": {
      const c = i.color ?? k.wood, round = i.style === "boho" || i.style === "japandi", top = i.type === "coffee" ? 9 : 15;
      const metal = i.style === "industrial" || i.style === "modern";
      return (
        <g>
          <Legs w={w} h={h - 2} c={metal ? k.metal : dark(c, 0.15)} t={metal ? 3 : 6} inset={round ? 20 : 8} />
          {round
            ? <><ellipse cy={y + 4} rx={w / 2} ry={top / 1.6} fill={dark(c, 0.25)} /><ellipse cy={y} rx={w / 2} ry={top / 1.6} fill={c} /></>
            : <><polygon points={`${x + 9},${y - top + 4} ${-x - 9},${y - top + 4} ${-x},${y + 4} ${x},${y + 4}`} fill={c} /><R x={x} y={y + 4} w={w} h={5} c={dark(c, 0.25)} /></>}
          {i.type === "table"
            ? <g><ellipse cx="0" cy={y - 2} rx="19" ry="4.5" fill={k.cushions[1]} /><ellipse cx="-6" cy={y - 7} rx="5" ry="5" fill="#c0714a" /><ellipse cx="5" cy={y - 7} rx="5" ry="5" fill="#8c9a5b" /></g>
            : <g><R x={-26} y={y - 4} w={26} h={3.5} c={k.cushions[0]} /><R x={-23} y={y - 7} w={21} h={3} c={k.art} /><R x={15} y={y - 12} w={9} h={11} c={k.pot} r={2} /></g>}
        </g>
      );
    }
    case "desk": {
      const c = i.color ?? k.wood;
      return (
        <g>
          <Legs w={w} h={h - 4} c={i.style === "scandinav" || i.style === "clasic" ? dark(c, 0.12) : k.metal} t={4} />
          <R x={-x - 48} y={y + 6} w={40} h={34} c={dark(c, 0.14)} /><R x={-x - 32} y={y + 14} w={9} h={2} c={k.metal} /><R x={-x - 32} y={y + 30} w={9} h={2} c={k.metal} />
          <polygon points={`${x + 9},${y - 10} ${-x - 9},${y - 10} ${-x},${y + 2} ${x},${y + 2}`} fill={c} /><R x={x} y={y + 2} w={w} h={4} c={dark(c, 0.25)} />
          <R x={-33} y={y - 44} w={62} h={36} c="#1d1f22" r={2} /><R x={-31} y={y - 42} w={58} h={32} c="#9fb7c6" /><R x={-6} y={y - 9} w={8} h={5} c="#1d1f22" />
          <R x={48} y={y - 30} w={2} h={24} c={k.metal} /><polygon points={`40,${y - 28} 62,${y - 28} 56,${y - 40} 46,${y - 40}`} fill={k.cushions[0]} />
        </g>
      );
    }
    case "chair": {
      const c = i.color ?? k.second;
      return (
        <g>
          <Legs w={w} h={44} c={i.style === "industrial" || i.style === "modern" ? k.metal : k.wood} t={3.5} inset={3} />
          <R x={x + 3} y={y} w={w - 6} h={36} c={c} r={Math.min(k.r, 12)} /><R x={x + 5} y={y + 30} w={3} h={16} c={k.wood} /><R x={-x - 8} y={y + 30} w={3} h={16} c={k.wood} />
          <R x={x} y={-49} w={w} h={9} c={light(c, 0.08)} r={4} /><Vol x={x + 3} y={y} w={w - 6} h={36} r={8} />
        </g>
      );
    }
    case "bookshelf": {
      const c = i.color ?? k.wood, open = i.style === "industrial" || i.style === "scandinav";
      return (
        <g>
          <R x={x} y={y} w={w} h={h} c={open ? k.metal : c} r={1} />
          {[0, 1, 2, 3].map((n) => {
            const top = y + 4 + n * 43.5;
            return (
              <g key={n}>
                <R x={x + 4} y={top} w={w - 8} h={40} c={open ? "#d8d2c7" : dark(c, 0.35)} />
                {n % 2 === 0
                  ? BOOKS.concat(BOOKS).map((b, j) => <R key={j} x={x + 7 + j * 6.2} y={top + 9 + ((j * 5 + n) % 3) * 4} w={5.2} h={31 - ((j * 5 + n) % 3) * 4} c={b} />)
                  : <><R x={x + 9} y={top + 18} w={17} h={22} c={k.pot} r={4} /><R x={x + 34} y={top + 12} w={22} h={28} c={k.cushions[1]} /><R x={x + 37} y={top + 15} w={16} h={22} c={k.art} /></>}
                <R x={x + 4} y={top + 40} w={w - 8} h={3.5} c={c} />
              </g>
            );
          })}
          <Vol x={x} y={y} w={w} h={h} />
        </g>
      );
    }
    case "wardrobe": case "fridge": {
      const fridge = i.type === "fridge", c = i.color ?? (fridge ? (i.style === "scandinav" || i.style === "boho" ? "#e9e5dc" : "#a9acae") : k.wood);
      return (
        <g>
          <R x={x} y={y} w={w} h={h} c={c} r={fridge ? 3 : 1} />
          {fridge ? <R x={x} y={y + 62} w={w} h={1.6} c={dark(c, 0.4)} /> : <R x={-0.8} y={y + 3} w={1.6} h={h - 10} c={dark(c, 0.4)} />}
          {fridge ? <><R x={x + 6} y={y + 34} w={2.5} h={22} c={dark(c, 0.5)} /><R x={x + 6} y={y + 70} w={2.5} h={38} c={dark(c, 0.5)} /></> : <><R x={-6} y={y + 90} w={2} h={26} c={k.metal} /><R x={4} y={y + 90} w={2} h={26} c={k.metal} /></>}
          {!fridge && i.style === "clasic" && [x + 6, 5].map((a) => <rect key={a} x={a} y={y + 10} width={w / 2 - 11} height={h - 26} fill="none" stroke={light(c, 0.2)} strokeWidth="1.5" />)}
          <R x={x} y={-6} w={w} h={6} c={dark(c, 0.35)} /><Vol x={x} y={y} w={w} h={h} />
        </g>
      );
    }
    case "bed": {
      // seen from the foot of the bed: 48 cm of the height is the mattress going back
      const c = i.color ?? k.textile, hb = i.style === "clasic" || i.style === "boho" ? k.fabric : k.wood;
      return (
        <g>
          <R x={-66} y={-h - 48} w={132} h={82} c={hb} r={k.r} /><Vol x={-66} y={-h - 48} w={132} h={82} r={k.r} />
          <polygon points="-62,-90 62,-90 83,-42 -83,-42" fill="#f6f3ec" />
          <R x={-55} y={-106} w={50} h={22} c="#fbf9f4" r={8} /><R x={5} y={-106} w={50} h={22} c="#fbf9f4" r={8} />
          <R x={-40} y={-98} w={32} h={18} c={k.cushions[0]} r={6} /><R x={10} y={-98} w={32} h={18} c={k.cushions[1]} r={6} />
          <polygon points="-68,-76 68,-76 84,-40 -84,-40" fill={c} /><R x={-84} y={-41} w={168} h={27} c={dark(c, 0.12)} r={3} />
          <polygon points="-76,-58 76,-58 84,-40 -84,-40" fill={k.fabric} /><R x={-84} y={-41} w={168} h={18} c={dark(k.fabric, 0.12)} r={2} />
          <Legs w={w} h={14} c={i.style === "industrial" ? k.metal : k.wood} t={6} inset={4} />
        </g>
      );
    }
    case "nightstand": {
      const c = i.color ?? k.wood;
      return (
        <g>
          <Legs w={w} h={16} c={k.metal} t={3} inset={3} /><R x={x} y={y + 2} w={w} h={36} c={c} r={2} /><R x={x + 3} y={y + 19} w={w - 6} h={1.2} c={dark(c, 0.4)} />
          <R x={-4} y={y + 10} w={8} h={2} c={k.metal} /><R x={-4} y={y + 27} w={8} h={2} c={k.metal} />
          <R x={-1.5} y={y - 14} w={3} h={16} c={k.metal} /><polygon points={`-12,${y - 12} 12,${y - 12} 8,${y - 30} -8,${y - 30}`} fill="#f1e6cf" /><Vol x={x} y={y + 2} w={w} h={36} />
        </g>
      );
    }
    case "lamp": {
      const c = i.color ?? k.metal;
      return (
        <g>
          <ellipse cx="0" cy="-2" rx="16" ry="4" fill={c} /><R x={-1.6} y={y + 26} w={3.2} h={h - 28} c={c} />
          <circle cy={y + 18} r="42" fill="url(#dr-glow)" />
          {k.shade === "globe" ? <circle cy={y + 16} r="16" fill="#fbf0d8" /> : k.shade === "dome" ? <path d={`M-19 ${y + 26} a19 19 0 0 1 38 0 Z`} fill={c} /> : <polygon points={`-21,${y + 30} 21,${y + 30} 14,${y} -14,${y}`} fill="#f4e8cf" />}
        </g>
      );
    }
    case "plant": {
      const c = i.color ?? k.pot;
      return (
        <g>
          <R x={-1.2} y={-70} w={2.4} h={42} c="#5c4a35" />
          {[[-17, -78, -28], [16, -80, 26], [-8, -96, -10], [9, -98, 14], [0, -86, 0], [-22, -60, -52], [21, -62, 50]].map(([a, b, r], n) => (
            <ellipse key={n} cx={a} cy={b} rx="8.5" ry="23" fill={["#5f7a4f", "#6f8b5c", "#56704a"][n % 3]} transform={`rotate(${r} ${a} ${b})`} />
          ))}
          <polygon points="-17,-32 17,-32 13,0 -13,0" fill={c} /><R x={-18} y={-34} w={36} h={5} c={dark(c, 0.12)} r={1} />
        </g>
      );
    }
    case "bathtub": {
      const c = i.color ?? "#f7f6f3";
      return (
        <g>
          <path d={`M${x} ${y} H${-x} Q${-x - 4} -4 ${-x - 30} -4 H${x + 30} Q${x + 4} -4 ${x} ${y} Z`} fill={dark(c, 0.08)} />
          <path d={`M${x} ${y} H${-x} Q${-x - 4} -4 ${-x - 30} -4 H${x + 30} Q${x + 4} -4 ${x} ${y} Z`} fill="url(#dr-vol)" />
          <ellipse cy={y} rx={w / 2} ry="10" fill={c} /><ellipse cy={y + 1} rx={w / 2 - 8} ry="6.5" fill="#bcd3da" />
          <R x={-x - 26} y={y - 30} w={3} h={32} c={k.metal} /><R x={-x - 42} y={y - 30} w={18} h={3} c={k.metal} />
          <Legs w={w} h={5} c={k.metal} t={6} inset={30} />
        </g>
      );
    }
    case "vanity": {
      const c = i.color ?? k.wood;
      return (
        <g>
          <R x={x} y={y + 14} w={w} h={48} c={c} r={2} /><R x={x + 2} y={y + 37} w={w - 4} h={1.4} c={dark(c, 0.4)} /><R x={-8} y={y + 24} w={16} h={2} c={k.metal} /><R x={-8} y={y + 48} w={16} h={2} c={k.metal} />
          <R x={x - 2} y={y + 9} w={w + 4} h={6} c="#f4f1ea" r={1} /><path d={`M-24 ${y - 3} H24 Q22 ${y + 9} 12 ${y + 9} H-12 Q-22 ${y + 9} -24 ${y - 3} Z`} fill="#fdfcf9" />
          <R x={-1.4} y={y - 20} w={2.8} h={18} c={k.metal} /><R x={-1.4} y={y - 20} w={12} h={2.6} c={k.metal} /><R x={27} y={y - 3} w={7} h={12} c={k.cushions[0]} r={2} /><Vol x={x} y={y + 14} w={w} h={48} />
        </g>
      );
    }
    case "toilet":
      return (
        <g>
          <R x={-18} y={y} w={36} h={36} c="#f7f6f3" r={4} /><R x={-4} y={y + 5} w={8} h={3} c={k.metal} r={1} />
          <path d="M-19 -44 H19 Q19 -22 9 -14 L8 0 H-8 L-9 -14 Q-19 -22 -19 -44 Z" fill="#eceae5" /><ellipse cy="-44" rx="19.5" ry="5.5" fill="#fdfcf9" /><Vol x={-18} y={y} w={36} h={36} r={4} />
        </g>
      );
    case "kitchen": {
      const c = i.color ?? (i.style === "modern" ? "#54585c" : i.style === "scandinav" ? "#f0ece3" : i.style === "japandi" ? k.wood : k.second);
      return (
        <g>
          <R x={x} y={y + 4} w={w} h={h - 12} c={c} /><R x={x + 3} y={-9} w={w - 6} h={9} c="#26231f" />
          {[0, 1, 2, 3].map((n) => <g key={n}><rect x={x + 2 + n * 60} y={y + 6} width="56" height={h - 18} fill={n === 2 ? "#26282a" : "none"} stroke={dark(c, 0.3)} strokeWidth="1" /><R x={x + 20 + n * 60} y={y + 11} w={20} h={1.8} c={n === 2 ? "#c9c6c0" : k.metal} /></g>)}
          <R x={x + 128} y={y + 24} w={44} h={34} c="#101112" />
          <polygon points={`${x + 6},${y - 7} ${-x - 6},${y - 7} ${-x + 1},${y} ${x - 1},${y}`} fill={i.style === "japandi" || i.style === "modern" ? "#e9e5de" : light(k.wood, 0.12)} /><R x={x - 1} y={y} w={w + 2} h={4} c={dark(k.wood, 0.1)} />
          <R x={x + 34} y={y - 32} w={2.6} h={28} c={k.metal} /><R x={x + 34} y={y - 32} w={15} h={2.6} c={k.metal} />
          <R x={x + 135} y={y - 20} w={26} h={14} c={k.metal} r={2} /><R x={x + 196} y={y - 24} w={10} h={18} c={k.pot} r={2} /><R x={x + 210} y={y - 19} w={10} h={13} c={k.cushions[0]} r={2} />
          <Vol x={x} y={y} w={w} h={h - 9} />
        </g>
      );
    }
    case "wall-cabinet": {
      const c = i.color ?? (i.style === "modern" ? "#e9e6e0" : i.style === "scandinav" ? "#f0ece3" : i.style === "japandi" ? "#ece5d8" : k.wood);
      return (
        <g>
          <R x={x} y={y} w={120} h={h} c={c} /><R x={180 + x} y={y} w={60} h={h} c={c} />
          {[59, 119, 180].map((a) => <R key={a} x={x + a} y={y} w={1.2} h={h} c={dark(c, 0.35)} />)}
          <polygon points={`${x + 134},${y} ${x + 166},${y} ${x + 166},${y + 36} ${x + 178},${y + 52} ${x + 122},${y + 52} ${x + 134},${y + 36}`} fill={k.metal} />
          <R x={x} y={-3} w={120} h={3} c={dark(c, 0.3)} /><R x={x + 180} y={-3} w={60} h={3} c={dark(c, 0.3)} />
        </g>
      );
    }
    case "towel":
      return (
        <g>
          <R x={x} y={y} w={3} h={h} c={k.metal} /><R x={-x - 3} y={y} w={3} h={h} c={k.metal} />
          {[0, 1, 2, 3, 4].map((n) => <R key={n} x={x} y={y + 6 + n * 19} w={w} h={2.4} c={k.metal} />)}
          <R x={x + 7} y={y + 5} w={w - 14} h={44} c={i.color ?? k.fabric} r={2} /><R x={x + 7} y={y + 40} w={w - 14} h={3} c={k.cushions[1]} />
        </g>
      );
    case "curtains": {
      const c = i.color ?? k.textile;
      return (
        <g>
          <R x={x} y={y} w={w} h={3} c={k.metal} />
          {[x + 2, -x - 34].map((a) => (
            <g key={a}><R x={a} y={y + 2} w={32} h={h - 6} c={c} />{[5, 12, 19, 26].map((f) => <R key={f} x={a + f} y={y + 2} w={2.5} h={h - 6} c={dark(c, 0.16)} />)}</g>
          ))}
        </g>
      );
    }
    case "frame": {
      const c = i.color ?? k.metal;
      return (
        <g>
          <R x={x} y={y} w={w} h={h} c={c} /><R x={x + 3} y={y + 3} w={w - 6} h={h - 6} c="#f2ece1" />
          <circle cx="4" cy={-h * 0.58} r="13" fill={k.art} opacity="0.85" /><path d={`M${x + 9} -14 Q-8 -40 4 -26 T${-x - 9} -20 V-12 H${x + 9} Z`} fill={k.fabric} />
        </g>
      );
    }
    case "mirror":
      return <g><circle cy={y / 2} r={w / 2} fill={i.color ?? k.metal} /><circle cy={y / 2} r={w / 2 - 2.5} fill="#cfdbe0" /><path d={`M-20 ${y / 2 + 12} L8 ${y / 2 - 24} M-8 ${y / 2 + 18} L20 ${y / 2 - 16}`} stroke="#fff" strokeWidth="4" opacity="0.6" strokeLinecap="round" /></g>;
    case "tv":
      return <g><R x={x} y={y} w={w} h={h} c={i.color ?? "#141414"} r={2} /><R x={x + 2} y={y + 2} w={w - 4} h={h - 5} c="#23282d" r={1} /><polygon points={`${x + 60},${y + 2} ${x + 96},${y + 2} ${x + 50},-3 ${x + 14},-3`} fill="#fff" opacity="0.07" /></g>;
    case "wall-shelf": {
      const c = i.color ?? k.wood;
      return (
        <g>
          <R x={x} y={y} w={w} h={h} c={c} r={1} /><R x={x} y={-1} w={w} h={3} c={dark(c, 0.35)} />
          {BOOKS.map((b, n) => <R key={n} x={x + 8 + n * 5} y={y - 22 + (n % 2) * 4} w={4.3} h={22 - (n % 2) * 4} c={b} />)}
          <R x={18} y={y - 11} w={12} h={11} c={k.pot} r={2} /><ellipse cx="24" cy={y - 17} rx="9" ry="7" fill="#6f8b5c" />
        </g>
      );
    }
    case "sconce":
      return <g><circle cy={y / 2} r="34" fill="url(#dr-glow)" /><R x={-3} y={y + 4} w={6} h={h - 6} c={i.color ?? k.metal} r={2} /><polygon points={`-8,${y + 14} 8,${y + 14} 5,${y} -5,${y}`} fill="#f8ecd2" /></g>;
    case "pendant-rattan": {
      const c = i.color ?? (i.style === "boho" || i.style === "scandinav" || i.style === "japandi" ? "#d2bd94" : k.metal);
      return <g><circle cy="14" r="44" fill="url(#dr-glow)" /><path d={`M${x} 14 Q${x + 4} 0 0 0 Q${-x - 4} 0 ${-x} 14 Z`} fill={c} /><ellipse cy="14" rx={w / 2} ry="3.6" fill="#fbf0d8" />{[-14, -5, 5, 14].map((a) => <path key={a} d={`M${a * 0.4} 0.5 L${a} 13`} stroke={dark(c, 0.3)} strokeWidth="0.8" />)}</g>;
    }
    case "pendant-globe": {
      const c = i.color ?? k.metal;
      return <g><R x={-0.7} y={0} w={1.4} h={62} c={c} /><circle cy="75" r="44" fill="url(#dr-glow)" />{k.shade === "dome" ? <path d="M-19 82 a19 19 0 0 1 38 0 Z" fill={c} /> : <><circle cy="75" r="15" fill="#fbf0d8" /><R x={-5} y={58} w={10} h={4} c={c} /></>}</g>;
    }
    case "ceiling-spot":
      return <g><polygon points="-6,6 6,6 26,60 -26,60" fill="url(#dr-beam)" /><R x={-5} y={0} w={10} h={7} c={i.color ?? "#f7f5f0"} r={1} /><ellipse cy="7" rx="4.4" ry="1.4" fill="#fff3cf" /></g>;
  }
}

// you can see under these, so their shadow is lighter
const AIRY = ["table", "coffee", "desk", "chair", "bed", "vanity"];

/** An object at its place in the picture. */
export function Item({ i, demo = true, f = 1 }: { i: DemoItem; demo?: boolean; f?: number }) {
  const s = scaleAt(i, demo, f);
  const { w, d, h } = sizeOf(i);
  const at = (...m: number[]) => `matrix(${m.map((v) => +v.toFixed(3)).join(" ")})`;
  if (i.mount === "wall") {
    // on the left wall things are squeezed and lean towards the vanishing point
    const side = demo && i.x < 260;
    const lean = side ? (i.y - 251) / (i.x - 594) : 0;
    return <g transform={at(side ? s * 0.5 : s, side ? lean * s * 0.5 : 0, 0, s, i.x, i.y)}><g transform={`translate(0 ${h / 2})`}><Sprite i={i} /></g></g>;
  }
  return (
    <g transform={at(s, 0, 0, s, i.x, i.y)}>
      {i.mount === "floor" && i.type !== "rug" && <ellipse cy="0" rx={w * 0.58} ry={Math.max(4, d * 0.13)} fill="url(#dr-shadow)" opacity={AIRY.includes(i.type) ? 0.45 : 1} />}
      <Sprite i={i} />
    </g>
  );
}

export const Items = ({ items, demo = true, f = 1 }: { items: DemoItem[]; demo?: boolean; f?: number }) => inOrder(items).map((i) => <Item key={i.id} i={i} demo={demo} f={f} />);

/** Shading used by the objects. Needed once in every picture that shows them. */
export function ItemDefs() {
  return (
    <defs>
      <radialGradient id="dr-shadow"><stop offset="0.45" stopColor="#000" stopOpacity="0.38" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
      <radialGradient id="dr-glow"><stop offset="0" stopColor="#ffe2a8" stopOpacity="0.55" /><stop offset="1" stopColor="#ffe2a8" stopOpacity="0" /></radialGradient>
      <linearGradient id="dr-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe9bd" stopOpacity="0.5" /><stop offset="1" stopColor="#ffe9bd" stopOpacity="0" /></linearGradient>
      <linearGradient id="dr-vol"><stop offset="0" stopColor="#000" stopOpacity="0.2" /><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity="0.14" /></linearGradient>
    </defs>
  );
}

/* ---------- night ----------
   Follows the light lever through --level (app/globals.css). It is only on the picture on screen;
   the copies that go to the AI and into the PDF stay in daylight. */

// the neighbours: x, top, width
const BLOCKS = [[820, 296, 62], [886, 262, 70], [962, 312, 78]];
// windows with somebody at home: block, column, row
const LIT = [[0, 0, 1], [0, 2, 2], [0, 1, 4], [1, 1, 0], [1, 0, 2], [1, 2, 3], [1, 1, 5], [2, 0, 0], [2, 2, 1], [2, 1, 3], [2, 0, 4]];

/** What the window shows after sunset. */
const NightView = () => (
  <g className="photo-night">
    <defs>
      <linearGradient id="dr-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f1a36" /><stop offset="1" stopColor="#3b4468" /></linearGradient>
    </defs>
    <rect x="820" y="170" width="220" height="260" fill="url(#dr-dark)" />
    {[[846, 204], [902, 190], [956, 226], [1012, 200], [990, 262]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.4" fill="#dfe6ff" />)}
    {BLOCKS.map(([x, y, w]) => <rect key={x} x={x} y={y} width={w} height={430 - y} fill="#141a2c" />)}
    {LIT.map(([b, col, row]) => <rect key={`${b}${col}${row}`} x={BLOCKS[b][0] + (b ? 8 : 14) + col * 22} y={BLOCKS[b][1] + 12 + row * 22} width="9" height="11" fill={(col + row) % 3 ? "#ffd184" : "#ffe9bd"} />)}
  </g>
);

const LAMPS: Partial<Record<SpriteType, { up: number; r: number }>> = {
  lamp: { up: 152, r: 860 }, sconce: { up: 0, r: 420 }, "pendant-globe": { up: -75, r: 860 }, "pendant-rattan": { up: -14, r: 860 }, "ceiling-spot": { up: -10, r: 620 },
};

/** Darkens the room and lets every lamp in it light its own surroundings. No lamp, no light. */
export function Night({ items }: { items: DemoItem[] }) {
  const lamps = items.flatMap((i) => {
    const l = LAMPS[i.type];
    if (!l) return [];
    const s = scaleAt(i, true);
    return [{ id: i.id, x: i.x, y: i.y - l.up * s, r: l.r * Math.sqrt(i.k), floor: i.type === "lamp" ? i.y : 0 }];
  });
  const shade = lamps.length ? "#5b5566" : "#4a5070";
  const inFront = items.filter((i) => i.type !== "curtains").map((i) => ({ id: i.id, b: boxOf(i, true) })).filter(({ b }) => b.x < 1033 && b.x + b.w > 827 && b.y < 423 && b.y + b.h > 177);
  return (
    <g className="photo-night" style={{ mixBlendMode: "multiply", isolation: "isolate", pointerEvents: "none" }}>
      <defs>
        <radialGradient id="dr-pool"><stop offset="0" stopColor="#ffe8c2" /><stop offset="0.2" stopColor="#d9a670" /><stop offset="0.45" stopColor="#8a623f" /><stop offset="0.75" stopColor="#38261a" /><stop offset="1" stopColor="#000" /></radialGradient>
        <clipPath id="dr-panes"><path d="M827 177 H926 V423 H827 Z M934 177 H1033 V423 H934 Z" /></clipPath>
      </defs>
      <rect width="1200" height="800" fill={shade} />
      {/* the panes keep their own light, except behind an object */}
      <g clipPath="url(#dr-panes)">
        <rect x="820" y="170" width="220" height="260" fill="#fff" />
        {inFront.map(({ id, b }) => <rect key={id} x={b.x} y={b.y} width={b.w} height={b.h} fill={shade} />)}
      </g>
      {lamps.map((l) => (
        <g key={l.id} style={{ mixBlendMode: "screen" }}>
          <circle cx={l.x} cy={l.y} r={l.r} fill="url(#dr-pool)" />
          {l.floor > 0 && <ellipse cx={l.x} cy={l.floor} rx={l.r * 0.45} ry={l.r * 0.13} fill="url(#dr-pool)" opacity="0.5" style={{ mixBlendMode: "screen" }} />}
        </g>
      ))}
    </g>
  );
}

/** The empty room. */
export function RoomShell({ night = false }: { night?: boolean }) {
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
      {BLOCKS.map(([x, y, w]) => <rect key={x} x={x} y={y} width={w} height={430 - y} fill="#c3ccd0" opacity="0.55" />)}
      {night && <NightView />}
      <rect x="820" y="170" width="220" height="260" fill="none" stroke="#f7f5f1" strokeWidth="14" />
      <line x1="930" y1="170" x2="930" y2="430" stroke="#f7f5f1" strokeWidth="8" />
      <rect x="806" y="430" width="248" height="14" fill="#f7f5f1" />
      {/* light patch on floor */}
      <polygon points="800,600 1060,600 1120,760 760,760" fill="#fff6e0" opacity="0.25" className={night ? "sun-patch" : undefined} />
    </g>
  );
}
