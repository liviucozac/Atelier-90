// Room geometry. Everything here is in centimetres, on the floor plane (x, z).
// A room = closed outline + list of walls. A wall is a polyline (2+ points),
// so a curved wall is simply many short segments that share one finish.

export type Pt = { x: number; z: number };
export type Wall = { id: string; name: string; pts: Pt[]; curved?: boolean };
export type ShapeKind = "rect" | "L" | "chamfer" | "rounded" | "custom";

export type RoomDims = {
  shape: ShapeKind;
  width: number; // cm, along x (presets)
  depth: number; // cm, along z (presets)
  height: number; // cm
  cut: number; // cm — L cut-out, 45° chamfer or corner radius (presets)
  points?: Pt[]; // cm — custom outline drawn in the plan editor
};

export const shapeInfo: Record<Exclude<ShapeKind, "custom">, { label: string; cutLabel?: string }> = {
  rect: { label: "Dreptunghi" },
  L: { label: "Formă L", cutLabel: "Decupaj L" },
  chamfer: { label: "Colț la 45°", cutLabel: "Latura teșită" },
  rounded: { label: "Colț rotunjit", cutLabel: "Raza colțului" },
};

const ARC_STEPS = 14;

/** Raw preset outline (not centred), used by buildRoom and to seed the plan editor. */
export function presetOutline(d: RoomDims): { pts: Pt[]; arc?: [number, number] } {
  const W = d.width;
  const D = d.depth;
  const c = Math.max(20, Math.min(d.cut, Math.min(W, D) - 60));
  switch (d.shape) {
    case "L":
      return { pts: [{ x: 0, z: 0 }, { x: W, z: 0 }, { x: W, z: D - c }, { x: W - c, z: D - c }, { x: W - c, z: D }, { x: 0, z: D }] };
    case "chamfer":
      return { pts: [{ x: 0, z: 0 }, { x: W, z: 0 }, { x: W, z: D - c }, { x: W - c, z: D }, { x: 0, z: D }] };
    case "rounded": {
      const pts: Pt[] = [{ x: 0, z: 0 }, { x: W, z: 0 }];
      for (let i = 0; i <= ARC_STEPS; i++) {
        const a = (i / ARC_STEPS) * (Math.PI / 2);
        pts.push({ x: W - c + c * Math.cos(a), z: D - c + c * Math.sin(a) });
      }
      pts.push({ x: 0, z: D });
      return { pts, arc: [2, 2 + ARC_STEPS] };
    }
    default:
      return { pts: [{ x: 0, z: 0 }, { x: W, z: 0 }, { x: W, z: D }, { x: 0, z: D }] };
  }
}

export function bbox(pts: Pt[]) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
  }
  return { minX, maxX, minZ, maxZ, w: maxX - minX, d: maxZ - minZ };
}

export function buildRoom(d: RoomDims): { outline: Pt[]; walls: Wall[] } {
  let raw: Pt[];
  let arc: [number, number] | undefined;
  if (d.shape === "custom" && d.points && d.points.length >= 3) {
    raw = d.points;
  } else {
    const p = presetOutline(d.shape === "custom" ? { ...d, shape: "rect" } : d);
    raw = p.pts;
    arc = p.arc;
  }

  // centre on the origin
  const b = bbox(raw);
  const cx = (b.minX + b.maxX) / 2;
  const cz = (b.minZ + b.maxZ) / 2;
  const outline = raw.map((p) => ({ x: p.x - cx, z: p.z - cz }));

  const walls: Wall[] = [];
  const n = outline.length;
  let i = 0;
  let wi = 1;
  while (i < n) {
    if (arc && i === arc[0]) {
      walls.push({ id: `w${wi}`, name: `Perete ${wi} (curb)`, pts: outline.slice(arc[0], arc[1] + 1), curved: true });
      i = arc[1];
    } else {
      walls.push({ id: `w${wi}`, name: `Perete ${wi}`, pts: [outline[i], outline[(i + 1) % n]] });
      i++;
    }
    wi++;
  }
  return { outline, walls };
}

export function wallLength(w: Wall) {
  let L = 0;
  for (let i = 0; i < w.pts.length - 1; i++) L += Math.hypot(w.pts[i + 1].x - w.pts[i].x, w.pts[i + 1].z - w.pts[i].z);
  return L;
}

export function polygonArea(pts: Pt[]) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p.x * q.z - q.x * p.z;
  }
  return a / 2; // signed
}

export function pointInPolygon(p: Pt, poly: Pt[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

/** Outward unit normal of segment a→b for an outline with the given orientation. */
export function outwardNormal(a: Pt, b: Pt, ccw: boolean) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const L = Math.hypot(dx, dz) || 1;
  const ux = dx / L, uz = dz / L;
  return ccw ? { x: uz, z: -ux } : { x: -uz, z: ux };
}
