import { create } from "zustand";
import { buildRoom, outwardNormal, polygonArea, wallLength, type Pt, type RoomDims } from "./shapes";
import type { Vars } from "./i18n";
import { getProduct, type FurnitureType, type Mount } from "./catalog";
import { fitItems, sampleFor, sampleItems, sampleWalls } from "./sample-room";
import { materials as baseMaterials, wallSwatches, groutColors, type Material } from "./materials";

/** text has {places} filled by vars. The panel and the PDF translate both. */
export type LogEntry = { t: number; key: string; text: string; vars?: Vars };

/** Human name for a colour: swatch name if it's one of ours, otherwise the hex code. */
export const colorName = (hex: string) => wallSwatches.find((w) => w.hex.toLowerCase() === hex.toLowerCase())?.name ?? hex.toUpperCase();

/** Positions in cm. floor: y=0 · ceiling: y=room height · wall: y = centre height, (x,z) on the wall face. */
export type Placed = { id: string; type: FurnitureType; mount: Mount; x: number; y: number; z: number; rot: number; color: string };

export type WallFinish = { paint: string; tile?: { id: string; height: number } };

type Selection = { kind: "wall"; id: string } | { kind: "item"; id: string } | null;

type State = {
  dims: RoomDims;
  defaultPaint: string;
  walls: Record<string, Partial<WallFinish>>;
  floor: string; // material id
  grout: string;
  customMaterials: Material[];
  items: Placed[];
  /** still the furniture the Studio opened with, nobody touched it */
  sample: boolean;
  /** what was in the room before it was emptied, so one tap brings it back */
  stash: Placed[] | null;
  selection: Selection;
  dragging: boolean;
  planOpen: boolean;
  log: LogEntry[];
  photoReport: (() => Promise<{ before: string; after: string } | null>) | null;

  pushLog: (key: string, text: string, vars?: Vars) => void;
  setPhotoReport: (f: State["photoReport"]) => void;
  setDims: (d: Partial<RoomDims>) => void;
  setPlanOpen: (v: boolean) => void;
  paintWall: (id: string, color: string) => void;
  paintAll: (color: string) => void;
  tileWall: (id: string, tile: WallFinish["tile"] | undefined) => void;
  tileAll: (tile: WallFinish["tile"] | undefined) => void;
  setFloor: (id: string) => void;
  setGrout: (hex: string) => void;
  addMaterial: (m: Material) => void;
  addItem: (type: FurnitureType) => void;
  updateItem: (id: string, p: Partial<Placed>) => void;
  removeItem: (id: string) => void;
  select: (s: Selection) => void;
  setDragging: (v: boolean) => void;
  emptyRoom: () => void;
  refill: () => void;
};

const initial = {
  dims: { shape: "chamfer" as const, width: 480, depth: 400, height: 270, cut: 140 } as RoomDims,
  defaultPaint: "#f3efe7",
  walls: sampleWalls,
  floor: "parchet-stejar",
  grout: "#a7a39b",
  customMaterials: [] as Material[],
  items: sampleItems,
  sample: true,
  stash: null as Placed[] | null,
  selection: null as Selection,
  dragging: false,
  planOpen: false,
  log: [] as LogEntry[],
};

let counter = 0;

/** Pick a wall that faces the default camera, so a new wall item lands somewhere visible. */
function defaultWallSpot(dims: RoomDims, k = 0) {
  const { outline, walls } = buildRoom(dims);
  const ccw = polygonArea(outline) > 0;
  const cam = { x: 0.55, z: 0.75 }; // default camera direction (from Scene)
  let best: { a: Pt; b: Pt; score: number } | null = null;
  for (const w of walls) {
    if (w.curved) continue;
    const [a, b] = w.pts;
    const n = outwardNormal(a, b, ccw);
    const score = n.x * cam.x + n.z * cam.z - wallLength(w) / 10000; // most "away" from camera, prefer long walls
    if (!best || score < best.score) best = { a, b, score };
  }
  const { a, b } = best!;
  const n = outwardNormal(a, b, ccw);
  const L = Math.hypot(b.x - a.x, b.z - a.z);
  const off = ([0, -1, 1][k % 3]) * Math.min(100, L / 3.2); // spread items along the wall
  const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
  return {
    x: (a.x + b.x) / 2 + ux * off - n.x * 0.5,
    z: (a.z + b.z) / 2 + uz * off - n.z * 0.5,
    rot: (Math.atan2(-n.x, -n.z) * 180) / Math.PI,
  };
}

const wallName = (dims: RoomDims, id: string) => buildRoom(dims).walls.find((w) => w.id === id)?.name ?? id;
const matName = (s: { customMaterials: Material[] }, id: string) => [...baseMaterials, ...s.customMaterials].find((m) => m.id === id)?.name ?? id;
const SHAPES: Record<string, string> = { rect: "dreptunghi", L: "formă L", chamfer: "colț la 45°", rounded: "colț rotunjit", custom: "formă proprie, desenată de tine" };

export const useRoom = create<State>((set, get) => ({
  ...initial,
  photoReport: null,
  // consecutive changes to the same thing (e.g. dragging a slider) collapse into one entry
  pushLog: (key, text, vars) =>
    set((s) => {
      const last = s.log[s.log.length - 1];
      const entry = { t: Date.now(), key, text, vars };
      return { log: last?.key === key ? [...s.log.slice(0, -1), entry] : [...s.log, entry] };
    }),
  setPhotoReport: (photoReport) => set({ photoReport }),
  setDims: (d) => {
    set((s) => {
      const dims = { ...s.dims, ...d };
      // a room you draw yourself starts empty; in the ready-made shapes the furniture follows the walls
      if (d.points && s.sample) return { dims, items: [], walls: {}, sample: false, stash: null };
      return {
        dims,
        items: s.sample && !s.stash ? sampleFor(dims) : fitItems(s.items, s.dims, dims),
        stash: s.stash && (s.sample ? sampleFor(dims) : fitItems(s.stash, s.dims, dims)),
      };
    });
    const n = get().dims;
    if (d.shape) get().pushLog("shape", "Forma camerei: {shape}", { shape: SHAPES[n.shape] });
    if (d.width || d.depth || d.cut || d.points) get().pushLog("dims", "Dimensiuni: {w} × {d} cm", { w: n.width, d: n.depth });
    if (d.height) get().pushLog("height", "Înălțimea camerei: {h} cm", { h: n.height });
  },
  setPlanOpen: (planOpen) => set({ planOpen, selection: null }),
  paintWall: (id, color) => {
    set((s) => ({ walls: { ...s.walls, [id]: { ...s.walls[id], paint: color } } }));
    get().pushLog(`paint:${id}`, "{wall} vopsit: {color}", { wall: wallName(get().dims, id), color: colorName(color) });
  },
  paintAll: (color) => {
    set((s) => ({
      defaultPaint: color,
      walls: Object.fromEntries(Object.entries(s.walls).map(([k, v]) => [k, { ...v, paint: undefined }])),
    }));
    get().pushLog("paintAll", "Toți pereții vopsiți: {color}", { color: colorName(color) });
  },
  tileWall: (id, tile) => {
    set((s) => ({ walls: { ...s.walls, [id]: { ...s.walls[id], tile } } }));
    const wall = wallName(get().dims, id);
    if (tile) get().pushLog(`tile:${id}`, "{wall}: {tile}, până la {h} cm", { wall, tile: matName(get(), tile.id), h: tile.height });
    else get().pushLog(`tile:${id}`, "{wall}: ai scos faianța", { wall });
  },
  tileAll: (tile) => {
    const { walls } = buildRoom(get().dims);
    set((s) => ({ walls: Object.fromEntries(walls.map((w) => [w.id, { ...s.walls[w.id], tile }])) }));
    if (tile) get().pushLog("tileAll", "Toți pereții: {tile}, până la {h} cm", { tile: matName(get(), tile.id), h: tile.height });
    else get().pushLog("tileAll", "Ai scos faianța de pe toți pereții");
  },
  setFloor: (floor) => {
    set({ floor });
    get().pushLog("floor", "Pardoseală: {name}", { name: matName(get(), floor) });
  },
  setGrout: (grout) => {
    set({ grout });
    get().pushLog("grout", "Culoare rost: {name}", { name: groutColors.find((g) => g.hex === grout)?.name ?? grout });
  },
  addMaterial: (m) => {
    set((s) => ({ customMaterials: [...s.customMaterials, m] }));
    get().pushLog(`mat:${m.id}`, "Finisaj nou din poză: {name} ({w}×{h} cm)", { name: m.name, w: m.w, h: m.h });
  },
  addItem: (type) =>
    set((s) => {
      const c = getProduct(type);
      const id = `${type}-${++counter}`;
      const H = s.dims.height;
      let item: Placed;
      if (c.mount === "wall") {
        const spot = defaultWallSpot(s.dims, s.items.filter((i) => i.mount === "wall").length);
        const y = type === "sconce" ? 170 : type === "wall-shelf" ? 140 : type === "tv" ? 120 : 150;
        item = { id, type, mount: "wall", x: spot.x, y, z: spot.z, rot: spot.rot, color: c.color };
      } else if (c.mount === "ceiling") {
        const k = s.items.filter((i) => i.mount === "ceiling").length;
        item = { id, type, mount: "ceiling", x: (k % 3) * 60 - 60, y: H, z: Math.floor(k / 3) * 60, rot: 0, color: c.color };
      } else {
        const spots = [[0, 0.05], [-0.28, -0.3], [0.28, -0.3], [-0.3, 0.22], [0.3, 0.22], [0, -0.32], [0, 0.3]];
        const [fx, fz] = spots[s.items.filter((i) => i.mount === "floor").length % spots.length];
        item = { id, type, mount: "floor", x: Math.round(fx * s.dims.width * 0.8), y: 0, z: Math.round(fz * s.dims.depth * 0.8), rot: 0, color: c.color };
      }
      const text = c.mount === "wall" ? "Ai adăugat pe perete: {name}" : c.mount === "ceiling" ? "Ai adăugat pe tavan: {name}" : "Ai adăugat în cameră: {name}";
      const log = [...s.log, { t: Date.now(), key: `add:${id}`, text, vars: { name: c.name } }];
      return { items: [...s.items, item], sample: false, stash: null, selection: { kind: "item", id }, log };
    }),
  updateItem: (id, p) => {
    set((s) => ({ sample: false, items: s.items.map((i) => (i.id === id ? { ...i, ...p } : i)) }));
    if (p.color) {
      const it = get().items.find((i) => i.id === id);
      if (it) get().pushLog(`color:${id}`, "{name}: alt finisaj", { name: getProduct(it.type).name });
    }
  },
  removeItem: (id) => {
    const it = get().items.find((i) => i.id === id);
    set((s) => ({ items: s.items.filter((i) => i.id !== id), sample: false, selection: null }));
    if (it) get().pushLog(`remove:${id}`, "Ai scos: {name}", { name: getProduct(it.type).name });
  },
  select: (selection) => set({ selection }),
  setDragging: (dragging) => set({ dragging }),
  emptyRoom: () => {
    set((s) => ({ stash: s.items, items: [], selection: null }));
    get().pushLog("empty", "Ai golit camera");
  },
  refill: () => {
    // back to exactly what was there, at the size the room has now
    set((s) => ({ items: s.stash ?? sampleFor(s.dims), sample: s.stash ? s.sample : true, stash: null, selection: null }));
    get().pushLog("empty", "Ai adus mobilierul înapoi");
  },
}));

export function useAllMaterials() {
  const custom = useRoom((s) => s.customMaterials);
  return [...baseMaterials, ...custom];
}

export function wallFinish(s: { walls: Record<string, Partial<WallFinish>>; defaultPaint: string }, id: string): WallFinish {
  const w = s.walls[id] ?? {};
  return { paint: w.paint ?? s.defaultPaint, tile: w.tile };
}

/* ---- switching the language reloads the page, so the room waits in the tab's own storage ---- */
const KEEP = "atelier90-room";
const KEPT = ["dims", "defaultPaint", "walls", "floor", "grout", "customMaterials", "items", "sample", "stash", "log"] as const;

export function keepRoom() {
  const s = useRoom.getState();
  if (!s.log.length) return;
  try {
    sessionStorage.setItem(KEEP, JSON.stringify({ counter, room: Object.fromEntries(KEPT.map((k) => [k, s[k]])) }));
  } catch {
    // too many tile photos for the storage: the room starts fresh
  }
}

export function restoreRoom() {
  try {
    const saved = sessionStorage.getItem(KEEP);
    if (!saved) return;
    sessionStorage.removeItem(KEEP);
    const { counter: last, room } = JSON.parse(saved);
    counter = last;
    useRoom.setState(room);
  } catch {}
}
