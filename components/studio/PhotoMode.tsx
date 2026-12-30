"use client";

import { useT } from "@/components/Lang";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ItemDefs, Night, Items, RoomShell, DEMO_H, DEMO_W, demoWalls } from "./DemoRoom";
import { boxOf, clampSize, furnish, inOrder, markedItems, mountOf, nameOf, newItem, request, sizeRange, snapSpot, startRoom, type DemoItem, type RoomId, type StyleId } from "@/lib/demo-room";
import { inpaint } from "@/lib/inpaint";
import { wallSwatches } from "@/lib/materials";
import { useRoom, colorName } from "@/lib/store";
import type { Vars } from "@/lib/i18n";
import { catalog, getProduct, type FurnitureType, type Mount } from "@/lib/catalog";

// The demo room is drawn; a visitor's photo is an image. Both can have objects placed on them.
type Pic = { kind: "demo"; items: DemoItem[] } | { kind: "img"; url: string; w: number; h: number; items: DemoItem[] };
type Region = { id: string; name: string; d: string; color: string | null };
type P = { x: number; z: number };
type Tool = "none" | "brush" | "walls" | "compare" | "place";
type Snapshot = { pic: Pic; regions: Region[] };
type Note = { text: string; vars?: Vars };
type Mode = "empty" | "brush" | "custom" | "furnish" | "place";

const STYLES: { id: StyleId; label: string; en: string }[] = [
  { id: "modern", label: "Modern", en: "modern minimalist, clean lines, neutral palette with warm wood accents" },
  { id: "scandinav", label: "Scandinav", en: "Scandinavian, light oak, white and beige textiles, plants, cozy and airy" },
  { id: "clasic", label: "Clasic", en: "classic elegant, moldings-friendly furniture, rich fabrics, brass details" },
  { id: "industrial", label: "Industrial", en: "industrial loft, dark metal, leather, reclaimed wood, Edison bulbs" },
  { id: "japandi", label: "Japandi", en: "Japandi, low natural-wood furniture, linen, muted earthy tones, calm" },
  { id: "boho", label: "Boho", en: "bohemian, rattan, layered rugs, terracotta and green tones, many plants" },
];
const ROOM_TYPES: { id: RoomId; label: string; en: string }[] = [
  { id: "living", label: "Living", en: "living room" },
  { id: "dormitor", label: "Dormitor", en: "bedroom" },
  { id: "bucatarie", label: "Bucătărie", en: "kitchen with dining area" },
  { id: "baie", label: "Baie", en: "bathroom" },
  { id: "birou", label: "Birou", en: "home office" },
];

const NO_PRODUCT = { url: "", cut: "", ratio: 1, name: "", dims: "" };

const PROMPTS = {
  empty:
    "Remove all furniture, decorations, people, appliances, rugs, curtains, plants, cables and loose objects from this room photo. Keep the architecture exactly as it is: walls, floor, ceiling, windows, doors, radiators, sockets, switches and ceiling lights. Fill the revealed areas realistically, continuing the existing wall paint, floor material, grout lines and lighting. Keep the same camera angle, framing and resolution. Photorealistic.",
  brush:
    "Remove the objects covered by the semi-transparent red marks. Fill those areas realistically so they match the surrounding walls, floor and lighting. Remove the red marks completely. Do not change anything else in the photo; keep the same framing, perspective and resolution. Photorealistic.",
};

const STEPS_BY_MODE: Record<string, string[]> = {
  remove: ["Analizăm fotografia…", "Găsim obiectele…", "Reconstruim pereții și podeaua…", "Aproape gata…"],
  furnish: ["Analizăm camera…", "Alegem mobilierul…", "Aranjăm piesele…", "Potrivim lumina și umbrele…"],
  place: ["Analizăm camera…", "Măsurăm perspectiva…", "Așezăm obiectul…", "Potrivim lumina și umbrele…"],
};

function picSize(p: Pic) {
  return p.kind === "demo" ? { W: DEMO_W, H: DEMO_H } : { W: p.w, H: p.h };
}

const paintOf = (regions: Region[]) =>
  regions.map((r) =>
    r.color ? <path key={r.id} d={r.d} fill={r.color} fillRule="evenodd" opacity={0.9} style={{ mixBlendMode: "multiply", transition: "fill .4s" }} /> : null,
  );

/** Room, then wall paint, then objects: paint never covers the furniture. */
function Picture({ pic, regions = [], night = false }: { pic: Pic; regions?: Region[]; night?: boolean }) {
  return (
    <>
      <ItemDefs />
      {pic.kind === "demo" ? <RoomShell night={night} /> : <image href={pic.url} width={pic.w} height={pic.h} preserveAspectRatio="none" />}
      {paintOf(regions)}
      <Items items={pic.items} demo={pic.kind === "demo"} f={unit(pic)} />
      {night && pic.kind === "demo" && <Night items={pic.items} />}
    </>
  );
}

const freshWalls = (): Region[] => demoWalls.map((w) => ({ ...w, color: null }));
/** Objects are measured for a picture 1200 px wide; this is the factor for any other size. */
const unit = (p: Pic) => (p.kind === "demo" ? 1 : Math.max(p.w, p.h) / DEMO_W);

/** A product photo on a white background → the product alone, on transparent. */
async function cutOut(file: File) {
  const img = await loadImage(URL.createObjectURL(file));
  const k = Math.min(1, 700 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  const w = (c.width = Math.max(1, Math.round(img.width * k))), h = (c.height = Math.max(1, Math.round(img.height * k)));
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const url = c.toDataURL("image/jpeg", 0.88); // for the AI, which wants the whole photo
  const d = ctx.getImageData(0, 0, w, h), px = d.data;
  const white = (p: number) => Math.min(px[p * 4], px[p * 4 + 1], px[p * 4 + 2]) > 232;
  const seen = new Uint8Array(w * h), queue: number[] = [];
  const visit = (p: number) => { if (!seen[p] && white(p)) { seen[p] = 1; queue.push(p); } };
  for (let x = 0; x < w; x++) { visit(x); visit((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { visit(y * w); visit(y * w + w - 1); }
  while (queue.length) {
    const p = queue.pop()!, x = p % w;
    px[p * 4 + 3] = 0;
    if (x) visit(p - 1);
    if (x < w - 1) visit(p + 1);
    if (p >= w) visit(p - w);
    if (p < w * (h - 1)) visit(p + w);
  }
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!seen[y * w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 - x0 < 8 || y1 - y0 < 8) return { url, cut: url, ratio: h / w }; // an all-white picture: use it as it is
  ctx.putImageData(d, 0, 0);
  const o = document.createElement("canvas");
  o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
  o.getContext("2d")!.drawImage(c, -x0, -y0);
  return { url, cut: o.toDataURL("image/png"), ratio: o.height / o.width };
}

async function loadImage(url: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = url;
  });
}

export default function PhotoMode({ onOpen3D }: { onOpen3D: () => void }) {
  const t = useT();
  const [pic, setPic] = useState<Pic>(() => ({ kind: "demo", items: startRoom() }));
  const [original, setOriginal] = useState<Pic>(pic);
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [ai, setAi] = useState(false); // is there a Gemini key on the server?
  const [sel, setSel] = useState<string | null>(null); // the object being moved or resized
  const [tool, setTool] = useState<Tool>("none");
  const [busy, setBusy] = useState(-1);
  const [STEPS, setSteps] = useState(STEPS_BY_MODE.remove);
  const [note, setNote] = useState<Note | null>(null);
  const [custom, setCustom] = useState("");
  const [regions, setRegions] = useState<Region[]>(freshWalls);
  const [active, setActive] = useState<string | null>("back");
  const [drawing, setDrawing] = useState<P[] | null>(null);
  const [brushCount, setBrushCount] = useState(0);
  const [style, setStyle] = useState(STYLES[1].id);
  const [roomType, setRoomType] = useState(ROOM_TYPES[0].id);
  const [furnishExtra, setFurnishExtra] = useState("");
  const [marker, setMarker] = useState<{ x: number; y: number } | null>(null);
  const [placeWhat, setPlaceWhat] = useState<FurnitureType | "photo">("sofa");
  const [product, setProduct] = useState<{ url: string; cut: string; ratio: number; name: string; dims: string } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const rawRef = useRef<SVGSVGElement>(null);
  const brushRef = useRef<HTMLCanvasElement>(null);
  const painting = useRef(false);
  const paintAll = useRoom((s) => s.paintAll);
  const pushLog = useRoom((s) => s.pushLog);
  const setPhotoReport = useRoom((s) => s.setPhotoReport);
  const rawBeforeRef = useRef<SVGSVGElement>(null);

  const { W, H } = picSize(pic);
  const demo = pic.kind === "demo";
  const local = !ai; // without a key everything below runs in the browser
  const f = unit(pic);
  const selected = pic.items.find((i) => i.id === sel) ?? null;
  const sizes = selected ? sizeRange(selected, demo, f, W, H) : [1, 1];
  const activeRegion = regions.find((r) => r.id === active);
  const stroke = Math.max(W, H) / 400;

  useEffect(() => {
    fetch("/api/ai").then((r) => r.json()).then((j) => setAi(!!j.on)).catch(() => {});
  }, []);

  const clearBrush = () => {
    const c = brushRef.current;
    if (c) { c.width = W; c.height = H; }
    setBrushCount(0);
  };
  useEffect(clearBrush, [W, H, pic.kind]); // eslint-disable-line react-hooks/exhaustive-deps

  const remember = () => setHistory((h) => [...h, { pic, regions }]);

  /** A new picture. Walls stay marked and painted unless the AI redrew everything. */
  const commit = (next: Pic, walls: Region[] = regions) => {
    remember();
    setPic(next);
    setRegions(walls);
    setSel(null);
    setDrawing(null);
    clearBrush();
  };
  const withItems = (items: DemoItem[]): Pic => ({ ...pic, items });

  const undo = () => {
    const prev = history[history.length - 1];
    if (!prev) return;
    setHistory((h) => h.slice(0, -1));
    setPic(prev.pic);
    setRegions(prev.regions);
    setSel(null);
    setNote(null);
    if (history.length === 1 && tool === "compare") setTool("none");
    pushLog(`photoundo:${Date.now()}`, "Poză – ai anulat ultima modificare");
  };

  const begin = (p: Pic, walls: Region[]) => {
    setPic(p); setOriginal(p); setHistory([]); setRegions(walls); setActive(walls[0]?.id ?? null); setTool("none"); setNote(null); setSel(null); setMarker(null); setDrawing(null);
    clearBrush();
  };
  const loadDemo = () => begin({ kind: "demo", items: startRoom() }, freshWalls());

  const cantOpen = () => setNote({ text: "Nu putem deschide fișierul. Încearcă o poză JPG sau PNG." });

  const onUpload = async (file: File) => {
    let img: HTMLImageElement;
    try { img = await loadImage(URL.createObjectURL(file)); } catch { return cantOpen(); }
    // downscale to max 1600 px so uploads stay small
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    begin({ kind: "img", url: c.toDataURL("image/jpeg", 0.9), w: c.width, h: c.height, items: [] }, []);
    pushLog(`photoupload:${Date.now()}`, "Ai încărcat o fotografie a camerei");
  };

  /** A picture with its painted walls and objects → canvas. The hidden svg holds everything that is drawn. */
  const toCanvas = async (p: Pic, svgEl: SVGSVGElement | null, regs: Region[]) => {
    const { W: w, H: h } = picSize(p);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d")!;
    if (p.kind === "img") {
      ctx.drawImage(await loadImage(p.url), 0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ctx.globalAlpha = 0.9;
      for (const r of regs) if (r.color) { ctx.fillStyle = r.color; ctx.fill(new Path2D(r.d), "evenodd"); }
      ctx.restore();
    }
    if (svgEl && (p.kind === "demo" || p.items.length)) {
      const xml = new XMLSerializer().serializeToString(svgEl);
      ctx.drawImage(await loadImage("data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml)), 0, 0, w, h);
    }
    return c;
  };

  /** Current picture → JPEG for the AI, optionally with the brush marks and a placement marker. */
  const rasterize = async (withBrush: boolean, withPaint = false, mark: { x: number; y: number } | null = null) => {
    const c = await toCanvas(pic, rawRef.current, withPaint ? regions : []);
    const ctx = c.getContext("2d")!;
    if (withBrush && brushRef.current) ctx.drawImage(brushRef.current, 0, 0);
    if (mark) {
      const R = Math.max(W, H) * 0.03;
      ctx.strokeStyle = "rgb(255,0,40)";
      ctx.lineWidth = R * 0.28;
      ctx.beginPath(); ctx.arc(mark.x, mark.y, R, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mark.x - R * 0.5, mark.y); ctx.lineTo(mark.x + R * 0.5, mark.y);
      ctx.moveTo(mark.x, mark.y - R * 0.5); ctx.lineTo(mark.x, mark.y + R * 0.5); ctx.stroke();
    }
    return c.toDataURL("image/jpeg", 0.88);
  };

  /** Any picture → a light JPEG, for the PDF. */
  const rasterizePic = async (p: Pic, svgEl: SVGSVGElement | null, regs: Region[]) => {
    const c = await toCanvas(p, svgEl, regs);
    const k = Math.min(1, 1000 / c.width);
    const o = document.createElement("canvas");
    o.width = Math.round(c.width * k); o.height = Math.round(c.height * k);
    o.getContext("2d")!.drawImage(c, 0, 0, o.width, o.height);
    return o.toDataURL("image/jpeg", 0.82);
  };

  useEffect(() => {
    const touched = history.length > 0 || regions.some((r) => r.color) || original.kind === "img";
    setPhotoReport(
      touched
        ? async () => ({
            before: await rasterizePic(original, rawBeforeRef.current, []),
            after: await rasterizePic(pic, rawRef.current, regions),
          })
        : null,
    );
  }, [pic, original, regions, history.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const placeLabel = () => (placeWhat === "photo" ? product?.name || "obiectul din poză" : getProduct(placeWhat).name);

  const buildPrompt = (mode: Mode) => {
    if (mode === "custom") return `${custom}. Keep everything else in the photo unchanged, same framing and perspective. Photorealistic.`;
    if (mode === "furnish") {
      const st = STYLES.find((x) => x.id === style)!;
      const rt = ROOM_TYPES.find((x) => x.id === roomType)!;
      return `Furnish and decorate this room as a ${rt.en} in ${st.en} style.${furnishExtra.trim() ? ` The client also wants: ${furnishExtra.trim()}.` : ""} Use furniture of realistic size for the room's real proportions. Keep the architecture exactly as it is: walls and their paint colours, floor, ceiling, windows, doors, radiators and sockets. Same camera angle, framing and resolution. Natural lighting consistent with the photo, soft realistic shadows. Photorealistic interior photograph.`;
    }
    if (mode === "place") {
      const size =
        placeWhat === "photo"
          ? product?.dims ? ` Its real size is about ${product.dims} cm.` : ""
          : (() => { const p = getProduct(placeWhat); return ` Its real size is ${p.w} cm wide, ${p.d} cm deep, ${p.h} cm high; colour ${p.color}.`; })();
      const what = placeWhat === "photo" ? "the product shown in the second image (keep its exact design, materials and colours)" : `a ${getProduct(placeWhat).name} (${getProduct(placeWhat).mount === "ceiling" ? "mounted on the ceiling" : getProduct(placeWhat).mount === "wall" ? "mounted on the wall" : "standing on the floor"})`;
      return `Add ${what} to this room photo, positioned at the spot marked by the red circle.${size} Match the room's perspective, scale, lighting and shadows so it looks naturally photographed there. Remove the red circle completely. Do not change anything else in the photo; same framing and resolution. Photorealistic.`;
    }
    return PROMPTS[mode];
  };

  /** Without a key: the demo room is made of real objects, so every button still does what it says. */
  const runLocal = async (mode: Mode) => {
    setNote(null);
    const wait = (ms: number) => new Promise((res) => setTimeout(res, ms));
    const show = async (steps: string[], ms: number) => { setSteps(steps); setBusy(0); await wait(ms); };
    try {
      if (mode === "empty") {
        await show(["Golim camera…"], 1100);
        commit(withItems([]));
        pushLog(`ai:${Date.now()}`, "Poză – ai golit camera");
        setTool("compare");
      } else if (mode === "furnish") {
        await show(["Aranjăm piesele…"], 1100);
        const room = furnish(roomType, style);
        const wish = furnishExtra.trim() ? request(room, furnishExtra, style) : null;
        commit(withItems(wish?.items ?? room), wish?.walls ? regions.map((r) => ({ ...r, color: wish.walls! })) : regions);
        pushLog(`ai:${Date.now()}`, "Poză – ai mobilat camera: {room}, stil {style}{extra}", { room: ROOM_TYPES.find((x) => x.id === roomType)!.label, style: STYLES.find((x) => x.id === style)!.label, extra: furnishExtra.trim() ? ` (${furnishExtra.trim()})` : "" });
        setTool("compare");
        if (furnishExtra.trim() && !wish) setNote({ text: "Am mobilat camera, dar demo-ul n-a înțeles dorința scrisă. Încearcă de exemplu „canapea gri, covor mare”." });
      } else if (mode === "custom") {
        const change = request(pic.items, custom, style);
        if (!change) {
          const names = [...new Set(pic.items.map((i) => t(nameOf(i))))].join(", ");
          return setNote({ text: names ? "Demo-ul înțelege cereri simple: scoate, adaugă, mută, înlocuiește sau schimbă culoarea. În cameră sunt acum: {list}." : "Demo-ul înțelege cereri simple. Camera e goală acum: încearcă „adaugă o canapea albastră”.", vars: { list: names } });
        }
        await show(["Aproape gata…"], 700);
        commit(withItems(change.items), change.walls ? regions.map((r) => ({ ...r, color: change.walls! })) : regions);
        pushLog(`ai:${Date.now()}`, "Poză – modificare: „{what}”", { what: custom });
        setCustom("");
        setTool("none");
      } else if (mode === "brush") {
        const px = brushRef.current!.getContext("2d")!.getImageData(0, 0, W, H).data;
        const at = (x: number, y: number) => x < W && y < H && px[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 0;
        const gone = markedItems(pic.items, at, demo, f);
        if (gone.size) commit(withItems(pic.items.filter((i) => !gone.has(i.id))));
        else if (pic.kind === "demo") return setNote({ text: "Niciun obiect marcat. Pictează peste obiectul pe care vrei să îl elimini." });
        else {
          await show(["Reconstruim pereții și podeaua…"], 60);
          const c = document.createElement("canvas");
          c.width = W; c.height = H;
          const ctx = c.getContext("2d", { willReadFrequently: true })!;
          ctx.drawImage(await loadImage(pic.url), 0, 0, W, H);
          const data = ctx.getImageData(0, 0, W, H), mask = new Uint8Array(W * H);
          for (let i = 0; i < mask.length; i++) mask[i] = px[i * 4 + 3] > 0 ? 1 : 0;
          if (!(await inpaint(data, mask))) return setNote({ text: "Ai marcat prea mult din poză. Marchează doar obiectul și încearcă din nou." });
          ctx.putImageData(data, 0, 0);
          commit({ ...pic, url: c.toDataURL("image/jpeg", 0.92) });
        }
        pushLog(`ai:${Date.now()}`, "Poză – ai scos obiectele marcate");
        setTool("none");
      } else if (marker) {
        const [w, , h] = (product?.dims ?? "").split(/[^\d.,]+/).filter(Boolean).map((v) => parseFloat(v.replace(",", ".")));
        const photo = placeWhat === "photo" && product;
        const mount: Mount = photo ? spotKind(marker) : mountOf(placeWhat);
        const p = demo ? snapSpot(mount, marker.x, marker.y) : marker;
        const width = w > 0 ? w : 70;
        const item = newItem(placeWhat, p.x, p.y, style, photo ? { mount, url: product.cut, name: product.name, size: { w: width, h: h > 0 ? h : width * product.ratio } } : { mount });
        item.k = clampSize(item, 1, demo, f, W, H); // a typed width of 5000 cm still has to fit in the room
        commit(withItems([...pic.items, item]));
        setSel(item.id);
        setMarker(null);
        pushLog(`ai:${Date.now()}`, "Poză – ai adăugat: {name}", { name: placeLabel() });
      }
    } catch {
      setNote({ text: "Ceva n-a mers. Mai încearcă o dată." });
    } finally {
      setBusy(-1);
    }
  };

  /** Where a product photo goes: on the ceiling, a wall or the floor, depending on the spot marked. */
  const spotKind = (m: { x: number; y: number }): Mount => {
    const y = m.y / H;
    if (!demo) return y < 0.15 ? "ceiling" : y < 0.55 ? "wall" : "floor";
    if (m.y < (m.x < 260 ? 0.423 * m.x : 110)) return "ceiling";
    return m.y < (m.x < 260 ? 800 - 0.923 * m.x : 560) ? "wall" : "floor";
  };

  /* objects already in the picture: drag, resize, remove */
  const grab = useRef<{ id: string; dx: number; dy: number; moved: boolean } | null>(null);
  const change = (id: string, p: Partial<DemoItem>) => setPic((c) => ({ ...c, items: c.items.map((i) => (i.id === id ? { ...i, ...p } : i)) }));
  const itemDown = (e: React.PointerEvent, i: DemoItem) => {
    const p = toSvg(e);
    if (!p) return;
    e.stopPropagation();
    // on a phone the first tap selects, so scrolling the page never moves the sofa
    if (e.pointerType === "mouse" || sel === i.id) {
      grab.current = { id: i.id, dx: i.x - p.x, dy: i.y - p.z, moved: false };
      svgRef.current?.setPointerCapture(e.pointerId);
    }
    setSel(i.id);
  };
  const itemMove = (e: React.PointerEvent) => {
    const g = grab.current, p = g && toSvg(e), it = g && pic.items.find((i) => i.id === g.id);
    if (!g || !p || !it) return;
    const x = Math.min(W, Math.max(0, p.x + g.dx)), y = Math.min(H, Math.max(0, p.z + g.dy));
    if (!g.moved && Math.hypot(x - it.x, y - it.y) < 4 * f) return;
    if (!g.moved) { remember(); g.moved = true; }
    change(g.id, demo ? snapSpot(it.mount, x, y) : { x, y });
  };
  const itemUp = () => {
    const it = grab.current?.moved && pic.items.find((i) => i.id === grab.current!.id);
    if (it) pushLog(`photomove:${it.id}`, "Poză – ai mutat: {name}", { name: nameOf(it) });
    grab.current = null;
  };
  const resize = (by: number) => {
    if (!selected) return;
    const k = clampSize(selected, selected.k * by, demo, f, W, H);
    if (k === selected.k) return;
    remember();
    change(selected.id, { k });
  };
  const removeSelected = () => {
    if (!selected) return;
    pushLog(`photodel:${selected.id}`, "Poză – ai scos: {name}", { name: nameOf(selected) });
    commit(withItems(pic.items.filter((i) => i.id !== selected.id)));
  };

  const runAI = async (mode: Mode) => {
    if (local) return runLocal(mode);
    setNote(null);
    setSteps(STEPS_BY_MODE[mode === "furnish" || mode === "place" ? mode : "remove"]);
    setBusy(0);
    const timer = setInterval(() => setBusy((b) => (b >= 0 ? Math.min(b + 1, 3) : b)), 1600);
    try {
      const keepPaint = mode === "furnish" || mode === "place";
      const image = await rasterize(mode === "brush", keepPaint, mode === "place" ? marker : null);
      const prompt = buildPrompt(mode);
      const extra = mode === "place" && placeWhat === "photo" && product ? [product.url] : undefined;
      const r = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image, prompt, extra }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 429) return setNote({ text: "Prea multe cereri într-o oră. Încearcă puțin mai târziu." });
      if (!r.ok || !j.image) return setNote({ text: "AI-ul n-a reușit de data asta. Mai încearcă o dată." });
      const out = await loadImage(j.image);
      commit({ kind: "img", url: j.image, w: out.width, h: out.height, items: [] }, []);
      const logText: Record<Mode, [string, Vars?]> = {
        empty: ["Poză – ai golit camera: mobila și obiectele au fost scoase (AI)"],
        brush: ["Poză – ai scos obiectele marcate (AI)"],
        custom: ["Poză – modificare AI: „{what}”", { what: custom }],
        furnish: ["Poză – ai mobilat camera cu AI: {room}, stil {style}{extra}", { room: ROOM_TYPES.find((x) => x.id === roomType)!.label, style: STYLES.find((x) => x.id === style)!.label, extra: furnishExtra.trim() ? ` (${furnishExtra.trim()})` : "" }],
        place: ["Poză – ai adăugat: {name} (AI)", { name: placeLabel() }],
      };
      pushLog(`ai:${Date.now()}`, ...logText[mode]);
      if (mode === "place") setMarker(null);
      setTool("compare");
    } catch {
      setNote({ text: "Ceva n-a mers. Verifică conexiunea și încearcă din nou." });
    } finally {
      clearInterval(timer);
      setBusy(-1);
    }
  };

  /* brush */
  const brushPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const brushDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    painting.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const ctx = e.currentTarget.getContext("2d")!;
    const p = brushPos(e);
    ctx.strokeStyle = "rgba(255,0,40,0.55)";
    ctx.lineWidth = Math.max(W, H) * 0.035;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.globalCompositeOperation = "copy";
    ctx.globalCompositeOperation = "source-over";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + 0.1, p.y);
    ctx.stroke();
  };
  const brushMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!painting.current) return;
    const ctx = e.currentTarget.getContext("2d")!;
    const p = brushPos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };
  const brushUp = () => {
    if (painting.current) setBrushCount((n) => n + 1);
    painting.current = false;
  };

  /* wall regions */
  const toSvg = (e: { clientX: number; clientY: number }): P | null => {
    const m = svgRef.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, z: p.y };
  };
  const closeShape = (pts: P[]) => {
    remember();
    const id = `r${Date.now()}`;
    const d = "M" + pts.map((p) => `${p.x.toFixed(1)} ${p.z.toFixed(1)}`).join(" L") + " Z";
    setRegions((r) => [...r, { id, name: `Perete ${r.length + 1}`, d, color: wallSwatches[2].hex }]);
    pushLog(`photoregion:${id}`, "Poză – ai marcat un perete nou ({color})", { color: colorName(wallSwatches[2].hex) });
    setActive(id);
    setDrawing(null);
  };
  const onSvgClick = (e: React.MouseEvent) => {
    if (tool === "place") {
      if (grab.current) return;
      const p = toSvg(e);
      if (p) { setMarker({ x: p.x, y: p.z }); setSel(null); }
      return;
    }
    if (tool !== "walls" || !drawing) return;
    const p = toSvg(e);
    if (!p) return;
    if (drawing.length >= 3 && Math.hypot(p.x - drawing[0].x, p.z - drawing[0].z) < Math.max(W, H) * 0.02) closeShape(drawing);
    else setDrawing([...drawing, p]);
  };
  const setColor = (c: string) => {
    if (!active) return;
    remember();
    setRegions((rs) => rs.map((r) => (r.id === active ? { ...r, color: c } : r)));
    const r = regions.find((x) => x.id === active);
    if (r) pushLog(`photopaint:${r.id}`, "Poză – {wall} vopsit: {color}", { wall: r.name, color: colorName(c) });
  };

  const canCompare = history.length > 0;
  const whole = ai || demo; // emptying and furnishing a visitor's own photo needs the real AI

  // these tools need clicks on the picture, so make sure none of it is hidden under the menu
  const frame = useRef<HTMLDivElement>(null);
  const aiming = tool === "brush" || tool === "place" || !!drawing;
  useEffect(() => {
    if (!aiming) return;
    const id = setTimeout(() => {
      const top = frame.current?.getBoundingClientRect().top ?? 100;
      if (top < 68) window.scrollBy({ top: top - 84, behavior: "smooth" });
    }, 320); // after the panel has opened or closed
    return () => clearTimeout(id);
  }, [aiming, tool]);

  const canGrab = tool === "none" || tool === "place";
  const box = selected && boxOf(selected, demo, f);

  return (
    <div id="studio-photo" className="grid lg:grid-cols-[1fr_390px] gap-5">
      {/* picture: stays in sight while you go through the panel (upright photos would cover a phone) */}
      <div className={`self-start z-10 lg:sticky lg:top-24 ${W > H ? "sticky top-[4.5rem]" : ""}`}>
        <div ref={frame} className="relative rounded-[1.75rem] overflow-hidden bg-stone shadow-xl shadow-graphite/10">
          <div className="relative" style={{ aspectRatio: `${W} / ${H}` }}>
            {tool === "compare" && canCompare ? (
              <CompareView before={original} after={pic} regions={regions} />
            ) : (
              <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className={`absolute inset-0 w-full h-full ${(tool === "walls" && drawing) || tool === "place" ? "cursor-crosshair" : ""}`} onClick={onSvgClick} onPointerDown={() => tool === "none" && setSel(null)} onPointerMove={itemMove} onPointerUp={itemUp} onPointerCancel={itemUp}>
                <Picture pic={pic} regions={regions} night />
                {canGrab &&
                  inOrder(pic.items).map((i) => {
                    // while placing, a click must reach the picture, so only the selected object can be held
                    if (tool === "place" && i.id !== sel) return null;
                    const b = boxOf(i, demo, f);
                    return <rect key={i.id} data-item={i.type} x={b.x} y={b.y} width={b.w} height={b.h} fill="transparent" className="cursor-grab active:cursor-grabbing" style={{ touchAction: sel === i.id ? "none" : "auto" }} onPointerDown={(e) => itemDown(e, i)} onClick={(e) => e.stopPropagation()} />;
                  })}
                {canGrab && box && <rect x={box.x - 6 * f} y={box.y - 6 * f} width={box.w + 12 * f} height={box.h + 12 * f} rx={8 * f} fill="none" stroke="#b4562f" strokeWidth={stroke * 1.1} strokeDasharray={`${stroke * 4} ${stroke * 3}`} pointerEvents="none" />}
                {tool === "walls" &&
                  regions.map((r) =>
                    r.id === active ? <path key={`o-${r.id}`} d={r.d} fill="none" fillRule="evenodd" stroke="#b4562f" strokeWidth={stroke * 1.4} strokeDasharray={`${stroke * 5} ${stroke * 3}`} /> : null,
                  )}
                {tool === "place" && marker && (
                  <g>
                    <circle cx={marker.x} cy={marker.y} r={Math.max(W, H) * 0.03} fill="rgba(180,86,47,0.18)" stroke="#b4562f" strokeWidth={stroke * 1.6}>
                      <animate attributeName="r" values={`${Math.max(W, H) * 0.026};${Math.max(W, H) * 0.034};${Math.max(W, H) * 0.026}`} dur="1.6s" repeatCount="indefinite" />
                    </circle>
                    <circle cx={marker.x} cy={marker.y} r={stroke * 2.5} fill="#b4562f" />
                  </g>
                )}
                {drawing && drawing.length > 0 && (
                  <g>
                    <polyline points={drawing.map((p) => `${p.x},${p.z}`).join(" ")} fill="rgba(180,86,47,0.15)" stroke="#b4562f" strokeWidth={stroke * 1.4} />
                    {drawing.map((p, i) => (
                      <circle key={i} cx={p.x} cy={p.z} r={stroke * (i === 0 ? 5 : 3)} fill={i === 0 ? "#b4562f" : "#fff"} stroke="#b4562f" strokeWidth={stroke} />
                    ))}
                  </g>
                )}
              </svg>
            )}

            <canvas
              ref={brushRef}
              className={`absolute inset-0 w-full h-full touch-none ${tool === "brush" ? "cursor-crosshair" : "pointer-events-none"} ${tool === "brush" || brushCount ? "" : "opacity-0"}`}
              onPointerDown={tool === "brush" ? brushDown : undefined}
              onPointerMove={tool === "brush" ? brushMove : undefined}
              onPointerUp={brushUp}
              onPointerLeave={brushUp}
            />

            <AnimatePresence>
              {busy >= 0 && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-graphite/45 backdrop-blur-[2px] flex items-center justify-center">
                  <motion.div className="absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-white/40 to-transparent" animate={{ top: ["-10%", "100%"] }} transition={{ repeat: Infinity, duration: 1.4, ease: "linear" }} />
                  <motion.p key={busy} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="relative rounded-full bg-surface px-5 py-2.5 text-sm font-medium shadow-xl">
                    ✦ {t(STEPS[busy])}
                  </motion.p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* under the picture, so it never covers the object */}
        {canGrab && selected && busy < 0 && (
          <div className="mt-2 mx-auto w-fit max-w-full flex items-center gap-1 rounded-full bg-surface p-1 pl-4 shadow-lg text-sm whitespace-nowrap">
            <span className="truncate">{t(nameOf(selected))}</span>
            <button onClick={() => resize(1 / 1.12)} disabled={selected.k <= sizes[0]} aria-label={t("Mai mic")} className="w-9 h-9 rounded-full hover:bg-lime text-lg shrink-0 disabled:opacity-30 disabled:hover:bg-transparent">−</button>
            <button onClick={() => resize(1.12)} disabled={selected.k >= sizes[1]} aria-label={t("Mai mare")} className="w-9 h-9 rounded-full hover:bg-lime text-lg shrink-0 disabled:opacity-30 disabled:hover:bg-transparent">+</button>
            <button onClick={removeSelected} className="h-9 rounded-full bg-brick text-white px-4 shrink-0">{t("Scoate")}</button>
          </div>
        )}

        {/* hidden clean copies, turned into images for the AI and the PDF */}
        {[{ ref: rawBeforeRef, p: original, regs: [] as Region[] }, { ref: rawRef, p: pic, regs: regions }].map(({ ref, p, regs }, n) => {
          const { W: w, H: h } = picSize(p);
          return (
            <svg key={n} ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} className="hidden">
              {p.kind === "demo" ? <Picture pic={p} regions={regs} /> : <><ItemDefs /><Items items={p.items} demo={false} f={unit(p)} /></>}
            </svg>
          );
        })}

        <AnimatePresence>
          {note && (
            <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} onClick={() => setNote(null)} className="cursor-pointer mt-3 rounded-xl px-4 py-3 text-sm bg-[color-mix(in_srgb,var(--color-ochre)_20%,var(--color-surface))]" data-note>
              {t(note.text, note.vars)}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* panel */}
      <div className="rounded-[1.75rem] bg-surface p-5 shadow-xl shadow-graphite/5 space-y-6 self-start">
        <div>
          <p className="text-xs uppercase tracking-[0.15em] text-muted">{t("1 · Fotografia")}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={loadDemo} className={`rounded-xl py-3 text-sm border-2 ${original.kind === "demo" ? "border-brick text-brick-ink" : "border-transparent bg-lime"}`}>{t("Cameră demo")}</button>
            <label className={`rounded-xl py-3 text-sm text-center cursor-pointer border-2 ${original.kind === "img" ? "border-brick text-brick-ink" : "border-transparent bg-lime"}`}>
              📷 {t("Poza ta")}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) onUpload(file); }} />
            </label>
          </div>
          {local && (
            <p className="mt-2 text-xs text-muted">
              {demo
                ? t("În acest demo, camera exemplu e desenată din obiecte pe care le poți scoate, trage și schimba. Pe site-ul unui client, AI-ul face asta pe orice poză.")
                : t("Poza rămâne pe dispozitivul tău, nu o trimitem nicăieri. Poți scoate obiecte mici, pune altele și vopsi pereții. Golirea completă și mobilarea cu AI merg în demo doar pe camera exemplu.")}
            </p>
          )}
        </div>

        <div>
          <p className="text-xs uppercase tracking-[0.15em] text-muted">{t(whole ? "2 · Golește camera cu AI" : "2 · Elimină obiecte")}</p>
          {whole && <motion.button whileTap={{ scale: 0.98 }} disabled={busy >= 0} data-empty onClick={() => runAI("empty")} className="btn-primary w-full mt-3 !py-3 disabled:opacity-50">
            ✦ {t("Golește tot")}
          </motion.button>}
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button onClick={() => { setTool(tool === "brush" ? "none" : "brush"); setSel(null); }} className={`rounded-full py-2.5 text-sm border-2 ${tool === "brush" ? "border-brick text-brick-ink bg-brick/5" : "border-graphite/10 hover:border-graphite/30"}`}>
              🖌 {t("Doar ce marchez")}
            </button>
            <button disabled={!history.length} onClick={undo} className="rounded-full py-2.5 text-sm border-2 border-graphite/10 hover:border-graphite/30 disabled:opacity-40">↶ {t("Anulează")}</button>
          </div>
          <AnimatePresence>
            {tool === "brush" && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="mt-2 rounded-xl bg-lime p-3 text-sm">
                  <p className="text-muted">{t("Marchează cu mouse-ul sau cu degetul obiectele de eliminat.")}{!whole && <> {t("Merge cel mai bine la lucruri mici, pe perete sau pe podea.")}</>}</p>
                  <div className="mt-2 flex gap-2">
                    <button onClick={clearBrush} className="rounded-full border border-graphite/15 px-4 py-2">{t("Șterge marcajul")}</button>
                    <button disabled={!brushCount || busy >= 0} onClick={() => runAI("brush")} className="flex-1 rounded-full bg-brick text-white py-2 font-medium disabled:opacity-40">✦ {t("Scoate-le")}</button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {whole && <form onSubmit={(e) => { e.preventDefault(); if (custom.trim().length >= 4 && busy < 0) runAI("custom"); }} className="mt-2 flex gap-2">
            <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={t("Sau scrie: „scoate covorul și canapeaua”")} className="field !mt-0 !py-2.5 text-sm" />
            <button disabled={custom.trim().length < 4 || busy >= 0} aria-label={t("Trimite")} className="rounded-full bg-graphite text-lime px-4 text-sm disabled:opacity-40">✦</button>
          </form>}
          {canCompare && (
            <button onClick={() => setTool(tool === "compare" ? "none" : "compare")} className={`mt-2 w-full rounded-full py-2.5 text-sm border-2 ${tool === "compare" ? "border-brick text-brick-ink" : "border-graphite/10"}`}>
              ⇆ {t("Compară înainte / după")}
            </button>
          )}
        </div>

        <div>
          <p className="text-xs uppercase tracking-[0.15em] text-muted">{t(whole ? "3 · Mobilează cu AI" : "3 · Adaugă obiecte")}</p>
          {whole && <>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {ROOM_TYPES.map((r) => (
              <button key={r.id} onClick={() => setRoomType(r.id)} className={`rounded-full px-3 py-1.5 text-xs border ${roomType === r.id ? "bg-graphite text-lime border-graphite" : "border-graphite/15 hover:border-graphite/40"}`}>
                {t(r.label)}
              </button>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {STYLES.map((st) => (
              <button key={st.id} onClick={() => setStyle(st.id)} className={`rounded-xl py-2 text-xs border-2 ${style === st.id ? "border-brick text-brick-ink bg-brick/5" : "border-transparent bg-lime hover:bg-stone"}`}>
                {t(st.label)}
              </button>
            ))}
          </div>
          <input value={furnishExtra} onChange={(e) => setFurnishExtra(e.target.value)} placeholder={t("Opțional: „canapea gri, covor mare, plante”")} className="field !py-2.5 text-sm" />
          <motion.button whileTap={{ scale: 0.98 }} disabled={busy >= 0} onClick={() => runAI("furnish")} className="btn-accent w-full mt-2 !py-3 disabled:opacity-50">
            ✦ {t("Mobilează camera")}
          </motion.button>
          </>}

          <button
            onClick={() => { setTool(tool === "place" ? "none" : "place"); setMarker(null); }}
            className={`mt-2 w-full rounded-full py-2.5 text-sm border-2 ${tool === "place" ? "border-brick text-brick-ink bg-brick/5" : "border-graphite/10 hover:border-graphite/30"}`}
          >
            📍 {t("Pune un obiect anume")}
          </button>
          <AnimatePresence>
            {tool === "place" && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="mt-2 rounded-xl bg-lime p-3 text-sm space-y-2">
                  <p className={marker ? "text-olive" : "text-muted"}>{marker ? t("✓ Locul e marcat. Poți da click în altă parte ca să-l muți.") : t("1. Dă click în poză unde vrei obiectul.")}</p>
                  <p className="text-muted">{t("2. Alege obiectul")}:</p>
                  <select value={placeWhat} onChange={(e) => setPlaceWhat(e.target.value as FurnitureType | "photo")} className="field !mt-0 !py-2 text-sm">
                    <option value="photo">📷 {t("Din poza unui produs…")}</option>
                    {(["Mobilier", "Baie & bucătărie", "Tavan", "Perete"] as const).map((g) => (
                      <optgroup key={g} label={t(g)}>
                        {catalog.filter((c) => c.group === g).map((c) => (
                          <option key={c.type} value={c.type}>{t(c.name)} · {c.w}×{c.d}×{c.h} cm</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  {placeWhat === "photo" && (
                    <div className="space-y-2">
                      <label className="flex items-center gap-3 rounded-xl border-2 border-dashed border-graphite/20 bg-surface px-3 py-2 cursor-pointer hover:border-brick">
                        {product?.url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={product.url} alt="" className="w-12 h-12 rounded-lg object-contain bg-lime" />
                        ) : (
                          <span className="w-12 h-12 rounded-lg bg-lime flex items-center justify-center text-xl">📷</span>
                        )}
                        <span className="text-xs text-muted">{product?.url ? t("Altă poză") : t("Poza produsului (ex: de pe site-ul magazinului)")}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (!file) return;
                            try {
                              const p = await cutOut(file);
                              setProduct({ ...p, name: product?.name ?? "", dims: product?.dims ?? "" });
                            } catch { cantOpen(); }
                          }}
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input value={product?.name ?? ""} onChange={(e) => setProduct((p) => ({ ...(p ?? NO_PRODUCT), name: e.target.value }))} placeholder={t("Nume (ex: plafonieră)")} className="field !mt-0 !py-2 text-xs" />
                        <input value={product?.dims ?? ""} onChange={(e) => setProduct((p) => ({ ...(p ?? NO_PRODUCT), dims: e.target.value }))} placeholder={t("Mărime, ex: 45×45×15")} className="field !mt-0 !py-2 text-xs" />
                      </div>
                    </div>
                  )}
                  <button
                    disabled={!marker || busy >= 0 || (placeWhat === "photo" && !product?.url)}
                    onClick={() => runAI("place")}
                    className="w-full rounded-full bg-brick text-white py-2.5 font-medium disabled:opacity-40"
                  >
                    ✦ {t("Pune-l aici")}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <p className="mt-2 text-xs text-muted">{t(ai ? "Rezultatele AI sunt orientative: mărimile sunt aproximative. Pentru dimensiuni exacte, folosește camera 3D." : "Trage un obiect ca să-l muți. În poză mărimile sunt aproximative; pentru dimensiuni exacte, folosește camera 3D.")}</p>
        </div>

        <div>
          <p className="text-xs uppercase tracking-[0.15em] text-muted">{t("4 · Vopsește pereții")}</p>
          {regions.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {regions.map((r) => (
                <button key={r.id} onClick={() => { setActive(r.id); setTool("walls"); }} className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm border ${active === r.id ? "border-brick bg-brick/5" : "border-graphite/10"}`}>
                  <span className="w-4 h-4 rounded-full border border-graphite/10" style={{ background: r.color ?? "#fff" }} />
                  {t(r.name)}
                </button>
              ))}
            </div>
          )}
          {activeRegion && (
            <div className="mt-3 grid grid-cols-6 gap-2">
              {wallSwatches.map((c) => (
                <motion.button
                  key={c.hex}
                  whileHover={{ scale: 1.12 }}
                  whileTap={{ scale: 0.9 }}
                  title={t(c.name)}
                  onClick={() => { setColor(c.hex); if (tool === "compare" || tool === "none") setTool("walls"); }}
                  className={`aspect-square rounded-full border-2 shadow-sm ${activeRegion.color === c.hex ? "border-graphite" : "border-white"}`}
                  style={{ background: c.hex }}
                />
              ))}
            </div>
          )}
          <div className="mt-3">
            {drawing ? (
              <div className="rounded-xl bg-lime p-3 text-sm">
                <p>{t("Click pe colțurile peretelui în poză. Închide conturul pe primul punct.")}</p>
                <div className="mt-2 flex gap-2">
                  <button disabled={drawing.length < 3} onClick={() => closeShape(drawing)} className="flex-1 rounded-full bg-graphite text-lime py-2 disabled:opacity-40">{t("Gata")} ({drawing.length})</button>
                  <button onClick={() => setDrawing(drawing.length ? drawing.slice(0, -1) : null)} className="rounded-full border border-graphite/15 px-4">{drawing.length ? "↶" : t("Renunță")}</button>
                </div>
              </div>
            ) : (
              <button onClick={() => { setDrawing([]); setTool("walls"); }} className="w-full rounded-full border border-graphite/15 py-2.5 text-sm hover:border-graphite">
                + {t("Marchează un perete")}
              </button>
            )}
          </div>
        </div>

        <div>
          <p className="text-xs uppercase tracking-[0.15em] text-muted">{t("5 · Continuă în 3D")}</p>
          <button
            onClick={() => { const c = regions.find((r) => r.color)?.color; if (c) paintAll(c); onOpen3D(); }}
            className="btn-accent w-full mt-3 !py-3"
          >
            {t("Construiește camera în 3D")} →
          </button>
          <button
            onClick={async () => {
              const { downloadRoomReport, get3dShot } = await import("@/lib/report");
              await downloadRoomReport(get3dShot(), t.lang);
            }}
            className="btn-ghost w-full mt-2 !py-3"
          >
            ⬇ {t("Descarcă PDF")}
          </button>
        </div>
      </div>
    </div>
  );
}

function CompareView({ before, after, regions }: { before: Pic; after: Pic; regions: Region[] }) {
  const t = useT();
  const [v, setV] = useState(50);
  const { W, H } = picSize(after);
  const b = picSize(before);
  return (
    <div className="absolute inset-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full">
        <Picture pic={after} regions={regions} night />
      </svg>
      <svg viewBox={`0 0 ${b.W} ${b.H}`} preserveAspectRatio="none" className="absolute inset-0 w-full h-full" style={{ clipPath: `inset(0 ${100 - v}% 0 0)` }}>
        <Picture pic={before} night />
      </svg>
      <div className="absolute inset-y-0 w-0.5 bg-white shadow pointer-events-none" style={{ left: `${v}%` }}>
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-white shadow-lg flex items-center justify-center text-sm text-night">⇆</div>
      </div>
      <span className="absolute top-4 left-4 rounded-full bg-graphite/80 text-lime text-xs px-3 py-1">{t("Înainte")}</span>
      <span className="absolute top-4 right-4 rounded-full bg-surface/90 text-xs px-3 py-1">{t("După")}</span>
      <input data-compare type="range" min={0} max={100} value={v} onChange={(e) => setV(+e.target.value)} className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize" aria-label={t("Compară")} />
    </div>
  );
}
