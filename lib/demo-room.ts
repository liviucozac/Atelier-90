// The demo room of the photo mode, as a list of separate objects. Because every piece is an object,
// "empty it", the brush, typed requests, furnishing and placing really change the picture, without an AI key.
// With GEMINI_API_KEY on the server, the same buttons go to the real AI and work on any photo.

import { getProduct, type FurnitureType, type Mount } from "./catalog";

export const DEMO_W = 1200;
export const DEMO_H = 800;

export type ExtraType = "coffee" | "desk" | "chair" | "wardrobe" | "fridge" | "toilet" | "towel" | "curtains" | "wall-cabinet";
export type SpriteType = FurnitureType | ExtraType | "photo";
export type StyleId = "modern" | "scandinav" | "clasic" | "industrial" | "japandi" | "boho";
export type RoomId = "living" | "dormitor" | "bucatarie" | "baie" | "birou";

export type DemoItem = {
  id: string;
  type: SpriteType;
  mount: Mount;
  /** picture coordinates: floor = middle of the front edge, wall = centre, ceiling = where it hangs from */
  x: number;
  y: number;
  k: number; // size factor chosen by the visitor
  style: StyleId;
  color?: string;
  // a product cut out of the visitor's own photo
  url?: string;
  name?: string;
  size?: { w: number; h: number };
};

const EXTRA: Record<ExtraType, { name: string; mount: Mount; w: number; d: number; h: number }> = {
  coffee: { name: "Măsuță de cafea", mount: "floor", w: 95, d: 50, h: 38 },
  desk: { name: "Masă de birou", mount: "floor", w: 150, d: 70, h: 75 },
  chair: { name: "Scaun", mount: "floor", w: 48, d: 50, h: 88 },
  wardrobe: { name: "Dulap", mount: "floor", w: 82, d: 58, h: 205 },
  fridge: { name: "Frigider", mount: "floor", w: 60, d: 65, h: 185 },
  toilet: { name: "Vas WC", mount: "floor", w: 38, d: 58, h: 80 },
  towel: { name: "Suport prosoape", mount: "wall", w: 55, d: 8, h: 90 },
  curtains: { name: "Draperii", mount: "wall", w: 212, d: 10, h: 245 },
  "wall-cabinet": { name: "Dulapuri suspendate", mount: "wall", w: 240, d: 32, h: 62 },
};

export const sizeOf = (i: { type: SpriteType; size?: { w: number; h: number } }) => {
  if (i.type === "photo") return { w: i.size?.w ?? 60, d: 10, h: i.size?.h ?? 60 };
  return i.type in EXTRA ? EXTRA[i.type as ExtraType] : getProduct(i.type as FurnitureType);
};
export const nameOf = (i: { type: SpriteType; name?: string }) =>
  i.type === "photo" ? i.name || "Obiectul din poză" : i.type in EXTRA ? EXTRA[i.type as ExtraType].name : getProduct(i.type as FurnitureType).name;
export const mountOf = (type: SpriteType): Mount =>
  type === "photo" ? "floor" : type in EXTRA ? EXTRA[type as ExtraType].mount : getProduct(type as FurnitureType).mount;

/* ---------- perspective ----------
   Eye level is at y=251 and 185 cm above the floor; the ceiling is 85 cm above it.
   So one centimetre on the floor at height y is (y-251)/185 pixels. */
const EYE = 251;
const LEFT = 260; // where the left wall ends
const wallHeight = (x: number) => 800 - 1.346 * x; // of the left wall, in pixels

/** Pixels per centimetre for an object at this place. `f` scales it to the size of a visitor's photo. */
export function scaleAt(i: Pick<DemoItem, "mount" | "x" | "y" | "k">, demo: boolean, f = 1) {
  const x = i.x / f, y = i.y / f;
  let s: number;
  if (i.mount === "floor") s = Math.max((y - EYE) / 185, 1.1);
  else if (i.mount === "ceiling") s = demo ? Math.max((EYE - y) / 85, 1.6) : 1.9;
  else s = demo && x < LEFT ? wallHeight(x) / 270 : 1.667;
  return s * f * i.k;
}

/** Keeps an object where it can be: rugs on the floor, lamps on the ceiling. */
export function snapSpot(mount: Mount, x: number, y: number) {
  if (mount === "floor") return { x, y: Math.min(795, Math.max(y, 572, x < LEFT ? 800 - 0.923 * x + 6 : 0)) };
  if (mount === "ceiling") return { x, y: Math.max(4, Math.min(y, 104, x < LEFT ? 0.423 * x - 6 : 104)) };
  return { x, y: Math.min(y, 500) };
}

export type Box = { x: number; y: number; w: number; h: number };

/** The rectangle an object covers in the picture. */
export function boxOf(i: DemoItem, demo: boolean, f = 1): Box {
  const s = scaleAt(i, demo, f);
  const { w, d, h } = sizeOf(i);
  if (i.type === "rug") return { x: i.x - (w * s) / 2, y: i.y - d * s * 0.17, w: w * s, h: d * s * 0.34 };
  const W = w * s * (demo && i.mount === "wall" && i.x < LEFT ? 0.5 : 1);
  const top = i.mount === "ceiling" ? i.y : i.mount === "wall" ? i.y - (h * s) / 2 : i.y - (h + (i.type === "bed" ? 48 : 0)) * s;
  return { x: i.x - W / 2, y: top, w: W, h: (h + (i.type === "bed" ? 48 : 0)) * s };
}

/* ---------- sizes ----------
   How far an object can be made smaller or bigger, so it stays something you could really buy. */
const RANGE: Partial<Record<SpriteType, [number, number]>> = {
  plant: [0.35, 1.5], rug: [0.6, 1.8], frame: [0.4, 1.8], mirror: [0.5, 1.7], tv: [0.6, 1.4], photo: [0.4, 2],
};
const ROOM_H = 260; // cm, nothing gets taller than the room

/** Smallest and biggest size factor. In a visitor's own photo the scale is a guess, so there only the picture is the limit. */
export function sizeRange(i: DemoItem, demo: boolean, f = 1, W = DEMO_W, H = DEMO_H): [number, number] {
  const { w, h } = sizeOf(i);
  if (demo) {
    const [min, max] = RANGE[i.type] ?? [0.75, 1.35];
    if (i.type === "photo") return [Math.min(min, ROOM_H / h, 420 / w), Math.min(max, ROOM_H / h, 420 / w)];
    return [min, Math.max(1, Math.min(max, ROOM_H / h))];
  }
  const b = boxOf({ ...i, k: 1 }, false, f);
  return [0.25, Math.min(4, (W * 0.9) / b.w, (H * 0.9) / b.h)];
}
export const clampSize = (i: DemoItem, k: number, demo: boolean, f = 1, W = DEMO_W, H = DEMO_H) => {
  const [min, max] = sizeRange(i, demo, f, W, H);
  return Math.min(max, Math.max(min, k));
};

/** Back to front: walls, rugs, ceiling, then the floor by distance. */
const depth = (i: DemoItem) => (i.type === "curtains" ? 1 : i.mount === "wall" ? 2 : i.type === "rug" ? 3 : i.mount === "ceiling" ? 4 : 10 + i.y);
export const inOrder = (items: DemoItem[]) => [...items].sort((a, b) => depth(a) - depth(b));

/* ---------- furnishing ---------- */

const SCENES: Record<RoomId, [SpriteType, number, number, number?][]> = {
  living: [
    ["curtains", 930, 322], ["rug", 640, 690, 1.35], ["bookshelf", 380, 566], ["frame", 640, 262], ["sofa", 640, 640],
    ["coffee", 640, 738], ["armchair", 985, 735], ["lamp", 1110, 640], ["plant", 170, 712],
  ],
  dormitor: [
    ["curtains", 930, 322], ["rug", 610, 712, 1.5], ["wardrobe", 335, 572], ["nightstand", 832, 600], ["bed", 610, 710],
    ["frame", 610, 245], ["pendant-rattan", 610, 70], ["plant", 1110, 660],
  ],
  bucatarie: [
    ["wall-cabinet", 490, 262], ["kitchen", 490, 582], ["fridge", 752, 584], ["pendant-globe", 690, 40], ["chair", 590, 690], ["chair", 790, 690],
    ["table", 690, 745], ["plant", 1120, 650], ["wall-shelf", 130, 330],
  ],
  baie: [
    ["mirror", 430, 300], ["sconce", 335, 300], ["sconce", 525, 300], ["vanity", 430, 590], ["toilet", 640, 602], ["bathtub", 920, 640],
    ["rug", 800, 735, 0.7], ["towel", 130, 380], ["plant", 1140, 700], ["ceiling-spot", 480, 70], ["ceiling-spot", 760, 70],
  ],
  birou: [
    ["curtains", 930, 322], ["rug", 610, 710, 1.25], ["bookshelf", 350, 566], ["wall-shelf", 610, 250], ["desk", 610, 640], ["chair", 610, 728],
    ["armchair", 960, 700], ["lamp", 1110, 632], ["plant", 170, 712],
  ],
};

let n = 0;
export const newItem = (type: SpriteType, x: number, y: number, style: StyleId, more: Partial<DemoItem> = {}): DemoItem => ({
  id: `d${++n}`, type, mount: mountOf(type), x, y, k: 1, style, ...more,
});

export const furnish = (room: RoomId, style: StyleId) =>
  SCENES[room].filter(([type]) => !(style === "industrial" && type === "curtains")).map(([type, x, y, k]) => newItem(type, x, y, style, { k: k ?? 1 }));

/** The room before anything is changed. */
export const startRoom = () => furnish("living", "clasic");

/* ---------- typed requests ---------- */

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[„”"“'’]/g, " ");

// longer names first, because "coffee table" must not be read as "table"
const WORDS: [RegExp, SpriteType][] = [
  [/coffee tables?|masut\w*/, "coffee"],
  [/wall shel\w*|raft\w* de perete|polit\w*/, "wall-shelf"],
  [/wall cabinets?|dulap\w* suspendat\w*/, "wall-cabinet"],
  [/wall (lights?|lamps?)|sconces?|\baplic[ae]\w*/, "sconce"],
  [/kitchen (units?|cabinets?)|corp\w* (de )?bucatarie|mobil\w* de bucatarie/, "kitchen"],
  [/ceiling (lights?|lamps?)|plafonier\w*|rattan|ratan/, "pendant-rattan"],
  [/pendants?( lights?)?|chandeliers?|pendul\w*|lustr\w*/, "pendant-globe"],
  [/spot ?lights?|\bspot(ul|uri|urile)?\b/, "ceiling-spot"],
  [/nightstands?|bedside tables?|noptier\w*/, "nightstand"],
  [/arm ?chairs?|fotoli\w*/, "armchair"],
  [/sofas?|couch\w*|canape\w*/, "sofa"],
  [/chairs?|scaun\w*/, "chair"],
  [/book ?shel\w*|book ?cases?|bibliotec\w*|\bshel(f|ves)\b|\braft\w*/, "bookshelf"],
  [/bath ?tubs?|\btubs?\b|\bcad[ai]\b|\bcazi\w*/, "bathtub"],
  [/\bbeds?\b|\bpat(ul|uri|urile)?\b/, "bed"],
  [/desks?|mas[ae] de birou|birou\w*/, "desk"],
  [/tables?|\bmas[ae]\b|\bmese\w*/, "table"],
  [/lamps?|\blights?\b|lumin\w*|lampadar\w*|lamp[ai]\w*|veioz\w*/, "lamp"],
  [/plants?|plant[ae]\w*|flowers?|flor\w*/, "plant"],
  [/rugs?|carpets?|cov(or|oare)\w*/, "rug"],
  [/vanit\w*|sinks?|wash ?basins?|lavoar\w*|chiuvet\w*/, "vanity"],
  [/toilets?|\bwc\b|toalet\w*/, "toilet"],
  [/towels?|prosoa?p\w*/, "towel"],
  [/fridges?|refrigerators?|frigider\w*/, "fridge"],
  [/wardrobes?|closets?|dulap\w*|sifonier\w*/, "wardrobe"],
  [/curtains?|drapes?|perde\w*|draperi\w*/, "curtains"],
  [/mirrors?|oglin\w*/, "mirror"],
  [/\btvs?\b|televisions?|televizo\w*/, "tv"],
  [/pictures?|paintings?|frames?|posters?|tablou\w*/, "frame"],
];

const COLOURS: [RegExp, string][] = [
  [/dark blue|navy|bleumarin|albastru inchis/, "#2e3c4b"],
  [/light blue|bleu|albastru deschis/, "#a9bccb"],
  [/dark green|verde inchis/, "#3f5a46"],
  [/light green|sage|salvie|verde deschis/, "#a9b795"],
  [/blue|albastr\w*/, "#41657f"],
  [/green|verde|verzi/, "#66795a"],
  [/white|\balb(a|i|e|ul)?\b/, "#f3efe7"],
  [/black|negru|neagra|negri|negre/, "#2b2927"],
  [/gr[ea]y|\bgri\b/, "#8f8d88"],
  [/yellow|galben\w*|mustard|mustar/, "#e2b74f"],
  [/terracotta|teracot\w*|orange|portocali\w*/, "#c0714a"],
  [/\bred\b|\brosu\b|\brosi[ei]?\b/, "#a63d2f"],
  [/pink|\broz\b/, "#e0b3a7"],
  [/beige|\bbej\b|cream|crem/, "#dcccb2"],
  [/brown|maro\w*/, "#7a5a3e"],
  [/purple|\bmov\b|violet/, "#7b6184"],
];

const REMOVE = /remove|delete|take (it |them )?(out|away|off|down)|get rid|without|\bno\b|clear|scoate\w*|scot\b|sterge\w*|fara|elimina\w*|arunca\w*/;
const MOVE = /\bmove|\bmuta\w*/;
const ADD = /\badd|\bput\b|\bplace|adaug\w*|\bpun[ei]?\b|\banother\b|\binca (un|o)\b|\bmai (pune|vreau)\b/;
const ALL = /everything|all (the )?furniture|\ball\b|\btot(ul)?\b|toata mobila|goleste|\bempty\b/;
const KEEP = /except|apart from|but (not|the|leave|keep)|keep|leave|in afara de|cu exceptia|mai putin|pastreaza|lasa/;

function objects(text: string): SpriteType[] {
  const out: SpriteType[] = [];
  let rest = text;
  for (const [re, type] of WORDS) {
    if (!re.test(rest)) continue;
    out.push(type);
    rest = rest.replace(new RegExp(re.source, "g"), " ");
  }
  return out;
}
// "remove the table" also means the coffee table, when that is the only one in the room
const ALSO: Partial<Record<SpriteType, SpriteType[]>> = {
  table: ["coffee", "desk"], chair: ["armchair"], lamp: ["pendant-globe", "pendant-rattan", "sconce", "ceiling-spot"], bookshelf: ["wall-shelf"],
  "pendant-globe": ["pendant-rattan"], "pendant-rattan": ["pendant-globe"], wardrobe: ["wall-cabinet", "kitchen"], "wall-shelf": ["bookshelf"], frame: ["mirror"],
};
const present = (types: SpriteType[], list: DemoItem[]) =>
  types.flatMap((type) => (list.some((i) => i.type === type) ? [type] : [ALSO[type]?.find((a) => list.some((i) => i.type === a)) ?? type]));
const colour = (text: string) => COLOURS.find(([re]) => re.test(text))?.[1];
const factor = (text: string) => (/\b(large|big|bigger|larger)\b|\bmar[ei]\w*/.test(text) ? 1.3 : /\b(small|smaller|little)\b|\bmic(a|i|e|sor\w*)?\b/.test(text) ? 0.75 : 1);

const SPOTS: Partial<Record<SpriteType, [number, number]>> = {
  sofa: [640, 640], armchair: [985, 735], bookshelf: [380, 566], bed: [610, 710], nightstand: [832, 600], table: [690, 745], lamp: [1110, 640], plant: [170, 712],
  rug: [640, 700], bathtub: [920, 640], vanity: [430, 590], kitchen: [490, 582], coffee: [640, 738], desk: [610, 640], chair: [780, 720], wardrobe: [345, 572],
  fridge: [752, 584], toilet: [640, 602], towel: [130, 380], curtains: [930, 322], "wall-cabinet": [490, 262], "pendant-rattan": [640, 70], "pendant-globe": [690, 40],
  "ceiling-spot": [560, 70], frame: [640, 262], mirror: [560, 290], tv: [640, 290], "wall-shelf": [610, 250], sconce: [500, 290],
};

const TALL: SpriteType[] = ["bookshelf", "wardrobe", "fridge", "bed", "lamp"];

export type Change = { items: DemoItem[]; walls?: string; emptied?: boolean } | null;

/** Understands short requests in English or Romanian: remove, add, move, replace, recolour. null = nothing recognised. */
export function request(items: DemoItem[], raw: string, style: StyleId): Change {
  const text = plain(raw);
  let list = items, walls: string | undefined, hit = false, removing = false;
  const has = (types: SpriteType[], i: DemoItem) => types.includes(i.type);

  if (ALL.test(text) && (REMOVE.test(text) || /goleste|\bempty\b/.test(text))) {
    const kept = KEEP.test(text) ? present(objects(text.slice(text.search(KEEP))), items) : [];
    return { items: items.filter((i) => has(kept, i)), emptied: !kept.length };
  }

  const add = (type: SpriteType, at: { x: number; y: number } | null, c?: string, k = 1) => {
    const same = list.filter((i) => i.type === type).length;
    const [x, y] = at ? [at.x, at.y] : SPOTS[type] ?? [600, 700];
    const nx = at ? x : x > 700 ? x - same * 170 : x + same * 170;
    let item = newItem(type, Math.min(1120, Math.max(80, nx)), y, style, { color: c, k });
    if (!at && item.mount === "wall" && type !== "curtains") {
      // first free piece of wall, so a new TV doesn't cover the picture
      const taken = list.filter((i) => i.mount === "wall" || TALL.includes(i.type)).map((i) => boxOf(i, true));
      const free = [[item.x, y], [640, 290], [480, 280], [560, 200], [130, 340], [720, 280], [1130, 290]].find(([a, b]) => {
        const o = boxOf({ ...item, x: a, y: b }, true);
        return !taken.some((q) => o.x < q.x + q.w && q.x < o.x + o.w && o.y < q.y + q.h && q.y < o.y + o.h);
      });
      if (free) item = { ...item, x: free[0], y: free[1] };
    }
    list = [...list, item];
  };

  for (const part of text.split(/[,;.&+]|\bsi\b|\band\b|\bthen\b|\bapoi\b/)) {
    const swap = part.match(/(?:replace|swap|change|turn|inlocui\w*|schimba\w*)\s+(.+?)\s+(?:with|for|to|into|cu|in|pe)\s+(.+)/);
    if (swap) {
      const from = present(objects(swap[1]), list), to = objects(swap[2]), c = colour(swap[2]);
      if (from.length && to.length) {
        const old = list.find((i) => has(from, i));
        list = list.filter((i) => !has(from, i));
        to.forEach((type) => add(type, old && mountOf(type) === old.mount ? old : null, c));
        hit = true; removing = false;
        continue;
      }
    }
    const named = objects(part), c = colour(part), k = factor(part);
    const verb: "remove" | "move" | "add" | "set" = REMOVE.test(part) ? "remove" : MOVE.test(part) ? "move" : ADD.test(part) ? "add" : removing && !c ? "remove" : "set";
    removing = verb === "remove";
    const what = verb === "add" ? named : present(named, list);
    if (!what.length) {
      if (c && /walls?|peret\w*|paint|vopse\w*/.test(part)) { walls = c; hit = true; }
      continue;
    }
    if (verb === "remove") {
      if (list.some((i) => has(what, i))) hit = true;
      list = list.filter((i) => !has(what, i));
    } else if (verb === "move") {
      const dx = /left|stanga/.test(part) ? -150 : /right|dreapta/.test(part) ? 150 : 0;
      if (dx && list.some((i) => has(what, i))) hit = true;
      if (dx) list = list.map((i) => (has(what, i) ? { ...i, x: Math.min(1140, Math.max(60, i.x + dx)) } : i));
    } else {
      for (const type of what) {
        if (verb === "add" || !list.some((i) => i.type === type)) for (let m = 0; m < (/\b(two|2|doua|doi)\b/.test(part) ? 2 : /\b(three|3|trei)\b/.test(part) ? 3 : 1); m++) add(type, null, c, k);
        else list = list.map((i) => (i.type === type ? { ...i, color: c ?? i.color, k: k === 1 ? i.k : clampSize(i, i.k * k, true) } : i));
        hit = true;
      }
    }
  }
  return hit ? { items: list, walls } : null;
}

/** Objects the brush went over. `at` tells whether a point of the picture is marked. */
export function markedItems(items: DemoItem[], at: (x: number, y: number) => boolean, demo: boolean, f = 1): Set<string> {
  const boxes = inOrder(items).reverse().map((i) => ({ id: i.id, b: boxOf(i, demo, f), seen: 0, on: 0 }));
  const step = 8 * f;
  let marks = 0;
  for (let y = step / 2; y < DEMO_H * f * 3; y += step) {
    for (let x = step / 2; x < DEMO_W * f * 3; x += step) {
      const top = boxes.find(({ b }) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      if (!top) continue;
      top.seen++;
      if (at(x, y)) { top.on++; marks++; }
    }
  }
  return new Set(boxes.filter((o) => o.on && (o.on / o.seen > 0.14 || o.on / marks > 0.55)).map((o) => o.id));
}

