// Finishes catalogue: tiles (faianță / gresie), parquet, paint.
// Names and prices are demo placeholders — in a real build they come from the client's admin panel.

export type Pattern = "solid" | "marble" | "wood" | "zellige" | "image";

export type Material = {
  id: string;
  kind: "wall-tile" | "floor-tile" | "parquet";
  name: string;
  w: number; // cm — along the wall / along x
  h: number; // cm
  price: number; // lei / m²
  pack: number; // m² per box / package
  pattern: Pattern;
  base: string;
  accent: string;
  stagger?: boolean; // brick / plank offset
  image?: string; // data URL for tiles made from a photo
};

export const materials: Material[] = [
  { id: "faianta-alba", kind: "wall-tile", name: "Faianță albă lucioasă", w: 60, h: 30, price: 65, pack: 1.44, pattern: "solid", base: "#f4f2ee", accent: "#e6e2da" },
  { id: "metro-salvie", kind: "wall-tile", name: "Faianță metro salvie", w: 20, h: 10, price: 99, pack: 1, pattern: "solid", base: "#a9b59a", accent: "#94a285", stagger: true },
  { id: "zellige-teracota", kind: "wall-tile", name: "Zellige teracotă", w: 13, h: 13, price: 189, pack: 0.5, pattern: "zellige", base: "#c0714a", accent: "#a85a36" },
  { id: "marmura-calacatta", kind: "wall-tile", name: "Efect marmură Calacatta", w: 60, h: 120, price: 139, pack: 1.44, pattern: "marble", base: "#f1eee9", accent: "#b9b2a6" },
  { id: "gresie-travertin", kind: "floor-tile", name: "Gresie travertin", w: 60, h: 60, price: 89, pack: 1.44, pattern: "marble", base: "#d9ccb6", accent: "#c4b394" },
  { id: "gresie-antracit", kind: "floor-tile", name: "Gresie antracit", w: 120, h: 60, price: 129, pack: 1.44, pattern: "solid", base: "#4a4a4b", accent: "#3e3e3f" },
  { id: "gresie-lemn", kind: "floor-tile", name: "Gresie efect lemn", w: 120, h: 20, price: 119, pack: 1.44, pattern: "wood", base: "#b08a62", accent: "#8f6c49", stagger: true },
  { id: "parchet-stejar", kind: "parquet", name: "Parchet stejar natur", w: 138, h: 19, price: 129, pack: 2.2, pattern: "wood", base: "#c49a6c", accent: "#a47c52", stagger: true },
  { id: "parchet-nuc", kind: "parquet", name: "Parchet nuc", w: 180, h: 19, price: 159, pack: 2.4, pattern: "wood", base: "#6e4b33", accent: "#583a27", stagger: true },
  { id: "parchet-alb", kind: "parquet", name: "Parchet stejar albit", w: 138, h: 19, price: 135, pack: 2.2, pattern: "wood", base: "#e0d3bf", accent: "#cbbba3", stagger: true },
];

export const groutColors = [
  { name: "Alb", hex: "#f3f1ec" },
  { name: "Gri", hex: "#a7a39b" },
  { name: "Antracit", hex: "#3b3a38" },
];

export const PAINT = { pricePerL: 45, coverage: 10, coats: 2, bucket: 15 }; // lei/L, m²/L per coat, L per bucket
export const WASTE = 0.1; // +10% for cuts

export const wallSwatches = [
  { name: "Alb cald", hex: "#f3efe7" },
  { name: "Nisip", hex: "#e3d2b8" },
  { name: "Galben muștar", hex: "#e2b74f" },
  { name: "Galben pai", hex: "#f1dc8f" },
  { name: "Teracotă", hex: "#c0714a" },
  { name: "Roz pudrat", hex: "#e8c7bb" },
  { name: "Salvie", hex: "#b7c2a7" },
  { name: "Verde pădure", hex: "#3f5a46" },
  { name: "Albastru ceață", hex: "#a9bccb" },
  { name: "Albastru noapte", hex: "#2e3c4b" },
  { name: "Gri piatră", hex: "#a8a39a" },
  { name: "Antracit", hex: "#3a3a3c" },
];
