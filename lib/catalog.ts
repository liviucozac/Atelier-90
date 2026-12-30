// Product catalogue. Sizes in cm (w along x, d along z / out of the wall, h height).
// mount decides how an item is placed and dragged: on the floor, on a wall, or hanging from the ceiling.
// In production each product comes from the admin panel, ideally with a .glb model.

export type Mount = "floor" | "wall" | "ceiling";

export type FurnitureType =
  | "bookshelf" | "sofa" | "armchair" | "bed" | "nightstand" | "table" | "coffee-table" | "lamp" | "plant" | "rug"
  | "bathtub" | "vanity" | "kitchen"
  | "pendant-rattan" | "pendant-globe" | "ceiling-spot"
  | "frame" | "mirror" | "tv" | "wall-shelf" | "sconce";

export type CatalogItem = {
  type: FurnitureType;
  name: string;
  group: "Mobilier" | "Baie & bucătărie" | "Tavan" | "Perete";
  mount: Mount;
  w: number;
  d: number;
  h: number;
  color: string;
  price?: string;
};

export const catalog: CatalogItem[] = [
  { type: "sofa", name: "Canapea 3 locuri", group: "Mobilier", mount: "floor", w: 220, d: 92, h: 82, color: "#b4562f", price: "4.900 lei" },
  { type: "armchair", name: "Fotoliu", group: "Mobilier", mount: "floor", w: 82, d: 82, h: 86, color: "#6e7656", price: "1.890 lei" },
  { type: "bookshelf", name: "Bibliotecă 3 rafturi", group: "Mobilier", mount: "floor", w: 90, d: 32, h: 180, color: "#7a5a3e", price: "1.450 lei" },
  { type: "bed", name: "Pat dublu", group: "Mobilier", mount: "floor", w: 166, d: 210, h: 100, color: "#d8cbb8", price: "3.600 lei" },
  { type: "nightstand", name: "Noptieră", group: "Mobilier", mount: "floor", w: 45, d: 40, h: 52, color: "#7a5a3e", price: "520 lei" },
  { type: "table", name: "Masă dining", group: "Mobilier", mount: "floor", w: 160, d: 90, h: 75, color: "#a27b55", price: "2.300 lei" },
  { type: "coffee-table", name: "Măsuță de cafea", group: "Mobilier", mount: "floor", w: 80, d: 80, h: 38, color: "#7a5a3e", price: "640 lei" },
  { type: "lamp", name: "Lampadar", group: "Mobilier", mount: "floor", w: 40, d: 40, h: 170, color: "#2f2a25", price: "680 lei" },
  { type: "plant", name: "Plantă decorativă", group: "Mobilier", mount: "floor", w: 45, d: 45, h: 120, color: "#3e3a35", price: "260 lei" },
  { type: "rug", name: "Covor", group: "Mobilier", mount: "floor", w: 200, d: 140, h: 1, color: "#c9b79c", price: "900 lei" },
  { type: "bathtub", name: "Cadă", group: "Baie & bucătărie", mount: "floor", w: 170, d: 75, h: 58, color: "#f7f6f3", price: "1.950 lei" },
  { type: "vanity", name: "Lavoar cu mobilier", group: "Baie & bucătărie", mount: "floor", w: 80, d: 46, h: 85, color: "#a27b55", price: "1.400 lei" },
  { type: "kitchen", name: "Corp bucătărie 240", group: "Baie & bucătărie", mount: "floor", w: 240, d: 60, h: 90, color: "#6e7656", price: "7.800 lei" },
  { type: "pendant-rattan", name: "Plafonieră ratan Ø45", group: "Tavan", mount: "ceiling", w: 45, d: 45, h: 15, color: "#d2bd94", price: "150 lei" },
  { type: "pendant-globe", name: "Pendul glob", group: "Tavan", mount: "ceiling", w: 30, d: 30, h: 90, color: "#c9a227", price: "420 lei" },
  { type: "ceiling-spot", name: "Spot tavan", group: "Tavan", mount: "ceiling", w: 10, d: 10, h: 8, color: "#f2f0ea", price: "60 lei" },
  { type: "frame", name: "Tablou 60×80", group: "Perete", mount: "wall", w: 60, d: 3, h: 80, color: "#1f1e1c", price: "240 lei" },
  { type: "mirror", name: "Oglindă rotundă Ø70", group: "Perete", mount: "wall", w: 70, d: 3, h: 70, color: "#c9a227", price: "390 lei" },
  { type: "tv", name: "TV 55\"", group: "Perete", mount: "wall", w: 123, d: 6, h: 71, color: "#141414", price: "2.700 lei" },
  { type: "wall-shelf", name: "Raft de perete", group: "Perete", mount: "wall", w: 80, d: 20, h: 4, color: "#a27b55", price: "180 lei" },
  { type: "sconce", name: "Aplică perete", group: "Perete", mount: "wall", w: 15, d: 20, h: 25, color: "#2f2a25", price: "210 lei" },
];

export const furnitureColors = ["#7a5a3e", "#a27b55", "#d8cbb8", "#f2ece1", "#2f2a25", "#b4562f", "#6e7656", "#2f4a5a", "#c9a227"];

export const getProduct = (t: FurnitureType) => catalog.find((c) => c.type === t)!;
