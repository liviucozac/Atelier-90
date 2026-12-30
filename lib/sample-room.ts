// The room the 3D Studio opens with, so nobody starts in front of four grey walls.
// Made for the default shape in store.ts: 480 × 400 cm, height 270, 45° corner of 140.

import { bbox, buildRoom, pointInPolygon, type Pt, type RoomDims } from "./shapes";
import { getProduct, type FurnitureType } from "./catalog";
import type { Placed, WallFinish } from "./store";

const LEFT = 90; // turned towards +x, for things along the left wall

const it = (id: string, type: FurnitureType, x: number, y: number, z: number, rot = 0, color?: string): Placed => {
  const p = getProduct(type);
  return { id: `ex-${id}`, type, mount: p.mount, x, y, z, rot, color: color ?? p.color };
};

export const sampleItems: Placed[] = [
  it("rug", "rug", -30, 0, -28, 0, "#c9b79c"),
  it("sofa", "sofa", -30, 0, -146),
  it("armchair", "armchair", -186, 0, -14, LEFT, "#c9a227"),
  it("coffee", "coffee-table", -24, 0, -34),
  it("lamp", "lamp", -194, 0, -160),
  it("plant", "plant", 112, 0, -168),
  it("bookshelf", "bookshelf", 188, 0, -183),
  it("globe", "pendant-globe", -24, 270, -34),
  it("frame-1", "frame", -72, 158, -199.5),
  it("frame-2", "frame", 8, 158, -199.5),
  it("mirror", "mirror", -239.5, 152, -14, LEFT),
  it("sconce", "sconce", -239.5, 172, 96, LEFT, "#c9a227"),
  it("shelf", "wall-shelf", -239.5, 128, 96, LEFT),
];

export const sampleWalls: Record<string, Partial<WallFinish>> = { w1: { paint: "#2e3c4b" } };

const MADE_FOR: RoomDims = { shape: "chamfer", width: 480, depth: 400, height: 270, cut: 140 };
// what stays when there isn't room for everything: the first ones win
const FIRST = ["sofa", "armchair", "coffee", "lamp", "bookshelf", "plant", "rug", "globe", "frame-1", "frame-2", "mirror", "shelf", "sconce"].map((k) => `ex-${k}`);

/** The example furniture for a room of any size. Pieces that would run into each other are left out. */
export function sampleFor(dims: RoomDims): Placed[] {
  const { outline } = buildRoom(dims), kept: Placed[] = [];
  const box = (i: Placed) => {
    const p = getProduct(i.type), turned = i.rot === LEFT;
    const w = (turned ? p.d : p.w) / 2, d = (turned ? p.w : p.d) / 2;
    return [i.x - w, i.x + w, i.z - d, i.z + d];
  };
  const clash = (a: Placed, b: Placed) => {
    const p = box(a), q = box(b), gap = -4; // cushions may touch, not overlap
    return p[0] < q[1] + gap && q[0] < p[1] + gap && p[2] < q[3] + gap && q[2] < p[3] + gap;
  };
  const all = fitItems(sampleItems, MADE_FOR, dims);
  for (const id of FIRST) {
    const i = all.find((x) => x.id === id)!;
    const [x0, x1, z0, z1] = box(i);
    // in a hand-drawn room the wall may be somewhere else: the item needs wall behind both its ends
    const sin = Math.round(Math.sin((i.rot * Math.PI) / 180)), cos = Math.round(Math.cos((i.rot * Math.PI) / 180)), half = getProduct(i.type).w / 2;
    const onWall = i.mount === "wall" && [-half, half].every((k) => {
      const x = i.x + cos * k, z = i.z - sin * k;
      return pointInPolygon({ x: x + sin * 6, z: z + cos * 6 }, outline) && !pointInPolygon({ x: x - sin * 6, z: z - cos * 6 }, outline);
    });
    const inRoom = i.mount === "wall" ? onWall : [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].every(([x, z]) => pointInPolygon({ x: x + Math.sign(i.x - x) * 2, z: z + Math.sign(i.z - z) * 2 }, outline));
    if (!inRoom) continue;
    if (i.type !== "rug" && i.mount !== "ceiling" && kept.some((k) => k.mount === i.mount && k.type !== "rug" && clash(i, k) && !(i.type === "sconce" && k.type === "wall-shelf"))) continue;
    // a tall bookcase must not hide a picture
    if (i.type === "frame" && kept.some((k) => k.type === "bookshelf" && box(k)[0] < box(i)[1] && box(i)[0] < box(k)[1])) continue;
    kept.push(i);
  }
  if (kept.length) return kept;
  // a room of an unusual shape: at least a table under a lamp, in the middle
  const x = Math.round(outline.reduce((n, p) => n + p.x, 0) / outline.length), z = Math.round(outline.reduce((n, p) => n + p.z, 0) / outline.length);
  return [it("rug", "rug", x, 0, z, 0, "#c9b79c"), it("coffee", "coffee-table", x, 0, z), it("globe", "pendant-globe", x, dims.height, z)];
}

/** After the room changes size: furniture keeps its distance to the back left corner and stays inside. */
export function fitItems(items: Placed[], from: RoomDims, to: RoomDims): Placed[] {
  const a = bbox(buildRoom(from).outline), { outline } = buildRoom(to), b = bbox(outline);
  const dx = b.minX - a.minX, dz = b.minZ - a.minZ;
  return items.map((i) => {
    const p = getProduct(i.type);
    if (i.mount === "wall") {
      const y = Math.min(i.y, to.height - p.h / 2 - 2);
      // on a wall along the room the item slides; it never leaves the wall it hangs on
      const onBack = Math.abs(i.z - a.minZ) < 2, onLeft = Math.abs(i.x - a.minX) < 2, half = p.w / 2 + 4;
      if (onBack) return { ...i, y, z: i.z + dz, x: Math.max(b.minX + half, Math.min(b.maxX - half, i.x + dx)) };
      if (onLeft) return { ...i, y, x: i.x + dx, z: Math.max(b.minZ + half, Math.min(b.maxZ - half, i.z + dz)) };
      return { ...i, y };
    }
    const turned = Math.abs(Math.sin((i.rot * Math.PI) / 180)) > 0.7;
    const hw = (turned ? p.d : p.w) / 2, hd = (turned ? p.w : p.d) / 2;
    const inside = (v: number, min: number, max: number, half: number) => (max - min < half * 2 ? (min + max) / 2 : Math.max(min + half, Math.min(max - half, v)));
    let x = inside(i.x + dx, b.minX, b.maxX, hw), z = inside(i.z + dz, b.minZ, b.maxZ, hd);
    // a cut or rounded corner: towards the back left until every corner of the item is in the room
    const fits = (cx: number, cz: number) => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).every(([u, v]) => pointInPolygon({ x: cx + u * (hw - 1), z: cz + v * (hd - 1) } as Pt, outline));
    if (i.mount === "floor" && !fits(x, z)) {
      const x0 = x, z0 = z, tx = b.minX + hw, tz = b.minZ + hd;
      for (let k = 1; k <= 20; k++) {
        x = x0 + ((tx - x0) * k) / 20;
        z = z0 + ((tz - z0) * k) / 20;
        if (fits(x, z)) break;
      }
    }
    return { ...i, x: Math.round(x), z: Math.round(z), y: i.mount === "ceiling" ? to.height : i.y };
  });
}
