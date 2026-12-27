import { buildRoom, polygonArea, wallLength, type RoomDims } from "./shapes";
import { PAINT, WASTE, type Material } from "./materials";
import type { T } from "./i18n";
import type { WallFinish } from "./store";

export type CostLine = { label: string; detail: string; area: number; qty: string; cost: number; waste: boolean };

/** Quantities & material cost for the current room. Openings (doors, windows) are not deducted. */
export function computeCost(
  dims: RoomDims,
  finishOf: (wallId: string) => WallFinish,
  floorId: string,
  mats: Material[],
  t: T,
) {
  const { outline, walls } = buildRoom(dims);
  const H = dims.height / 100;
  const floorArea = Math.abs(polygonArea(outline)) / 10000;
  const lines: CostLine[] = [];

  // walls: tiles up to height, paint above
  const tileArea: Record<string, number> = {};
  let paintArea = 0;
  let wallArea = 0;
  for (const w of walls) {
    const L = wallLength(w) / 100;
    wallArea += L * H;
    const f = finishOf(w.id);
    const th = f.tile ? Math.min(f.tile.height / 100, H) : 0;
    if (f.tile && th > 0) tileArea[f.tile.id] = (tileArea[f.tile.id] ?? 0) + L * th;
    paintArea += L * (H - th);
  }

  const matLine = (m: Material, area: number): CostLine => {
    const need = area * (1 + WASTE);
    const boxes = Math.ceil(need / m.pack);
    const pieces = Math.ceil(need / ((m.w / 100) * (m.h / 100)));
    const packs = m.kind === "parquet" ? "{n} pachete ({pieces} buc)" : "{n} cutii ({pieces} buc)";
    return {
      label: t(m.name),
      detail: `${m.w}×${m.h} cm · ${m.price} lei/m²`,
      area,
      qty: t(packs, { n: boxes, pieces }),
      cost: boxes * m.pack * m.price,
      waste: true,
    };
  };

  const floorMat = mats.find((m) => m.id === floorId);
  if (floorMat) lines.push(matLine(floorMat, floorArea));
  for (const [id, area] of Object.entries(tileArea)) {
    const m = mats.find((x) => x.id === id);
    if (m) lines.push(matLine(m, area));
  }
  if (paintArea > 0.01) {
    const litres = Math.ceil((paintArea * PAINT.coats) / PAINT.coverage);
    const buckets = Math.ceil(litres / PAINT.bucket);
    lines.push({
      label: t("Vopsea lavabilă"),
      detail: t("{n} straturi · {price} lei/L", { n: PAINT.coats, price: PAINT.pricePerL }),
      area: paintArea,
      qty: t(buckets === 1 ? "{l} L (o găleată de {size} L)" : "{l} L ({n} găleți de {size} L)", { l: litres, n: buckets, size: PAINT.bucket }),
      cost: litres * PAINT.pricePerL,
      waste: false,
    });
  }

  // labour range (placeholder rates, lei/m²)
  const tiled = Object.values(tileArea).reduce((a, b) => a + b, 0);
  const floorRate = floorMat?.kind === "parquet" ? [35, 60] : [90, 130];
  const labour = {
    min: paintArea * 30 + tiled * 95 + floorArea * floorRate[0],
    max: paintArea * 45 + tiled * 140 + floorArea * floorRate[1],
  };

  return {
    floorArea,
    wallArea,
    perimeter: walls.reduce((a, w) => a + wallLength(w) / 100, 0),
    lines,
    materials: lines.reduce((a, l) => a + l.cost, 0),
    labour,
  };
}

export const lei = (n: number) => (Math.round(n / 10) * 10).toLocaleString("ro-RO") + " lei";
export const m2 = (n: number) => n.toFixed(1).replace(".", ",") + " m²";
