"use client";

import { useT } from "@/components/Lang";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { DemoRoom, DEMO_H, DEMO_W, demoWalls } from "./DemoRoom";
import { wallSwatches } from "@/lib/materials";
import { useRoom, colorName } from "@/lib/store";
import type { Vars } from "@/lib/i18n";
import { catalog, getProduct, type FurnitureType } from "@/lib/catalog";

type Pic = { kind: "demo"; empty: boolean } | { kind: "img"; url: string; w: number; h: number };
type Region = { id: string; name: string; d: string; color: string | null };
type P = { x: number; z: number };
type Tool = "none" | "brush" | "walls" | "compare" | "place";
type Mode = "empty" | "brush" | "custom" | "furnish" | "place";

const STYLES = [
  { id: "modern", label: "Modern", en: "modern minimalist, clean lines, neutral palette with warm wood accents" },
  { id: "scandinav", label: "Scandinav", en: "Scandinavian, light oak, white and beige textiles, plants, cozy and airy" },
  { id: "clasic", label: "Clasic", en: "classic elegant, moldings-friendly furniture, rich fabrics, brass details" },
  { id: "industrial", label: "Industrial", en: "industrial loft, dark metal, leather, reclaimed wood, Edison bulbs" },
  { id: "japandi", label: "Japandi", en: "Japandi, low natural-wood furniture, linen, muted earthy tones, calm" },
  { id: "boho", label: "Boho", en: "bohemian, rattan, layered rugs, terracotta and green tones, many plants" },
];
const ROOM_TYPES = [
  { id: "living", label: "Living", en: "living room" },
  { id: "dormitor", label: "Dormitor", en: "bedroom" },
  { id: "bucatarie", label: "Bucătărie", en: "kitchen with dining area" },
  { id: "baie", label: "Baie", en: "bathroom" },
  { id: "birou", label: "Birou", en: "home office" },
];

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

function Picture({ pic }: { pic: Pic }) {
  return pic.kind === "demo" ? <DemoRoom furnished={!pic.empty} /> : <image href={pic.url} width={pic.w} height={pic.h} preserveAspectRatio="none" />;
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
  const [pic, setPic] = useState<Pic>({ kind: "demo", empty: false });
  const [original, setOriginal] = useState<Pic>({ kind: "demo", empty: false });
  const [history, setHistory] = useState<Pic[]>([]);
  const [tool, setTool] = useState<Tool>("none");
  const [busy, setBusy] = useState(-1);
  const [STEPS, setSteps] = useState(STEPS_BY_MODE.remove);
  const [note, setNote] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  const [regions, setRegions] = useState<Region[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [drawing, setDrawing] = useState<P[] | null>(null);
  const [brushCount, setBrushCount] = useState(0);
  const [style, setStyle] = useState(STYLES[1].id);
  const [roomType, setRoomType] = useState(ROOM_TYPES[0].id);
  const [furnishExtra, setFurnishExtra] = useState("");
  const [marker, setMarker] = useState<{ x: number; y: number } | null>(null);
  const [placeWhat, setPlaceWhat] = useState<FurnitureType | "photo">("sofa");
  const [product, setProduct] = useState<{ url: string; name: string; dims: string } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const rawRef = useRef<SVGSVGElement>(null);
  const brushRef = useRef<HTMLCanvasElement>(null);
  const painting = useRef(false);
  const paintAll = useRoom((s) => s.paintAll);
  const pushLog = useRoom((s) => s.pushLog);
  const setPhotoReport = useRoom((s) => s.setPhotoReport);
  const rawBeforeRef = useRef<SVGSVGElement>(null);

  const { W, H } = picSize(pic);
  const activeRegion = regions.find((r) => r.id === active);
  const stroke = Math.max(W, H) / 400;

  useEffect(() => {
    const c = brushRef.current;
    if (c) { c.width = W; c.height = H; }
    setBrushCount(0);
  }, [W, H, pic]);

  const commit = (next: Pic) => {
    setHistory((h) => [...h, pic]);
    setPic(next);
    setRegions([]);
    setActive(null);
    setDrawing(null);
  };

  const undo = () => {
    const prev = history[history.length - 1];
    if (!prev) return;
    setHistory((h) => h.slice(0, -1));
    setPic(prev);
    setRegions([]);
    pushLog(`photoundo:${Date.now()}`, "Poză – ai anulat ultima modificare");
  };

  const loadDemo = () => {
    const d: Pic = { kind: "demo", empty: false };
    setPic(d); setOriginal(d); setHistory([]); setRegions([]); setTool("none"); setNote(null);
  };

  const onUpload = async (f: File) => {
    // downscale to max 1600 px so uploads stay small
    const img = await loadImage(URL.createObjectURL(f));
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const p: Pic = { kind: "img", url: c.toDataURL("image/jpeg", 0.9), w: c.width, h: c.height };
    setPic(p); setOriginal(p); setHistory([]); setRegions([]); setTool("none"); setNote(null);
    pushLog(`photoupload:${Date.now()}`, "Ai încărcat o fotografie a camerei");
  };

  /** Current picture → JPEG data URL, optionally with brush marks, painted walls and a placement marker. */
  const rasterize = async (withBrush: boolean, withPaint = false, mark: { x: number; y: number } | null = null) => {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d")!;
    if (pic.kind === "demo") {
      const xml = new XMLSerializer().serializeToString(rawRef.current!);
      const img = await loadImage("data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml));
      ctx.drawImage(img, 0, 0, W, H);
    } else {
      ctx.drawImage(await loadImage(pic.url), 0, 0, W, H);
    }
    if (withPaint) {
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ctx.globalAlpha = 0.9;
      for (const r of regions) if (r.color) { ctx.fillStyle = r.color; ctx.fill(new Path2D(r.d), "evenodd"); }
      ctx.restore();
    }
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

  /** Any picture (+ optional painted walls) → JPEG, for the PDF. */
  const rasterizePic = async (p: Pic, svgEl: SVGSVGElement | null, regs: Region[]) => {
    const { W: w, H: h } = picSize(p);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d")!;
    if (p.kind === "demo") {
      if (!svgEl) return null;
      const xml = new XMLSerializer().serializeToString(svgEl);
      ctx.drawImage(await loadImage("data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml)), 0, 0, w, h);
    } else ctx.drawImage(await loadImage(p.url), 0, 0, w, h);
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = 0.9;
    for (const r of regs) {
      if (!r.color) continue;
      ctx.fillStyle = r.color;
      ctx.fill(new Path2D(r.d), "evenodd");
    }
    // keep the PDF light
    const k = Math.min(1, 1000 / w);
    const o = document.createElement("canvas");
    o.width = Math.round(w * k); o.height = Math.round(h * k);
    o.getContext("2d")!.drawImage(c, 0, 0, o.width, o.height);
    return o.toDataURL("image/jpeg", 0.82);
  };

  useEffect(() => {
    const touched = history.length > 0 || regions.some((r) => r.color) || original.kind === "img";
    setPhotoReport(
      touched
        ? async () => {
            const before = await rasterizePic(original, rawBeforeRef.current, []);
            const after = await rasterizePic(pic, rawRef.current, regions);
            return before && after ? { before, after } : null;
          }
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

  const runAI = async (mode: Mode) => {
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
      if (r.status === 501) {
        // no API key configured → demo behaviour
        if (pic.kind === "demo" && mode === "empty") {
          await new Promise((res) => setTimeout(res, 1800));
          commit({ kind: "demo", empty: true });
          pushLog(`ai:${Date.now()}`, "Poză – ai golit camera: mobila și obiectele au fost scoase (AI)");
          setRegions(demoWalls.map((w) => ({ ...w, color: null })));
          setActive("back");
          setTool("compare");
          setNote("Mod demo: rezultat pregătit dinainte. Cu cheia Gemini activă, AI-ul lucrează pe orice poză.");
        } else if (pic.kind === "demo" && mode === "furnish") {
          await new Promise((res) => setTimeout(res, 1800));
          commit({ kind: "demo", empty: false });
          pushLog(`ai:${Date.now()}`, "Poză – ai mobilat camera cu AI ({style})", { style: STYLES.find((x) => x.id === style)!.label });
          setTool("compare");
          setNote("Mod demo: camera demo mobilată. Cu cheia Gemini activă, AI-ul mobilează orice poză în stilul ales.");
        } else {
          setNote("AI-ul nu e activat încă (lipsește cheia Gemini pe server). În demo funcționează „Golește tot” pe camera demo.");
        }
        return;
      }
      if (r.status === 429) return setNote("Prea multe cereri într-o oră. Încearcă puțin mai târziu.");
      if (!r.ok || !j.image) return setNote("AI-ul n-a reușit de data asta. Mai încearcă o dată.");
      const out = await loadImage(j.image);
      commit({ kind: "img", url: j.image, w: out.width, h: out.height });
      const logText: Record<Mode, [string, Vars?]> = {
        empty: ["Poză – ai golit camera: mobila și obiectele au fost scoase (AI)"],
        brush: ["Poză – ai scos obiectele marcate (AI)"],
        custom: ["Poză – modificare AI: „{what}”", { what: custom }],
        furnish: ["Poză – ai mobilat camera cu AI: {room}, stil {style}{extra}", { room: ROOM_TYPES.find((x) => x.id === roomType)!.label, style: STYLES.find((x) => x.id === style)!.label, extra: furnishExtra.trim() ? ` („${furnishExtra.trim()}”)` : "" }],
        place: ["Poză – ai adăugat: {name} (AI)", { name: placeLabel() }],
      };
      pushLog(`ai:${Date.now()}`, ...logText[mode]);
      if (mode === "place") setMarker(null);
      setTool("compare");
      if (brushRef.current) brushRef.current.getContext("2d")!.clearRect(0, 0, W, H);
    } catch {
      setNote("Ceva n-a mers. Verifică conexiunea și încearcă din nou.");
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
  const toSvg = (e: React.MouseEvent): P | null => {
    const m = svgRef.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, z: p.y };
  };
  const closeShape = (pts: P[]) => {
    const id = `r${Date.now()}`;
    const d = "M" + pts.map((p) => `${p.x.toFixed(1)} ${p.z.toFixed(1)}`).join(" L") + " Z";
    setRegions((r) => [...r, { id, name: `Perete ${r.length + 1}`, d, color: wallSwatches[2].hex }]);
    pushLog(`photoregion:${id}`, "Poză – ai marcat un perete nou ({color})", { color: colorName(wallSwatches[2].hex) });
    setActive(id);
    setDrawing(null);
  };
  const onSvgClick = (e: React.MouseEvent) => {
    if (tool === "place") {
      const p = toSvg(e);
      if (p) setMarker({ x: p.x, y: p.z });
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
    setRegions((rs) => rs.map((r) => (r.id === active ? { ...r, color: c } : r)));
    const r = regions.find((x) => x.id === active);
    if (r) pushLog(`photopaint:${r.id}`, "Poză – {wall} vopsit: {color}", { wall: r.name, color: colorName(c) });
  };

  const painted = regions.map((r) =>
    r.color ? <path key={r.id} d={r.d} fill={r.color} fillRule="evenodd" opacity={0.9} style={{ mixBlendMode: "multiply", transition: "fill .4s" }} /> : null,
  );

  const canCompare = history.length > 0;

  return (
    <div className="grid lg:grid-cols-[1fr_390px] gap-5">
      {/* picture */}
      <div className="self-start">
        <div className="relative rounded-[1.75rem] overflow-hidden bg-stone shadow-xl shadow-graphite/10">
          <div className="relative" style={{ aspectRatio: `${W} / ${H}` }}>
            {tool === "compare" && canCompare ? (
              <CompareView before={original} after={pic} painted={painted} />
            ) : (
              <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className={`absolute inset-0 w-full h-full ${(tool === "walls" && drawing) || tool === "place" ? "cursor-crosshair" : ""}`} onClick={onSvgClick}>
                <Picture pic={pic} />
                {painted}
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

        {/* hidden clean copy of the demo picture, used to rasterize it for the AI */}
        {original.kind === "demo" && (
          <svg ref={rawBeforeRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${DEMO_W} ${DEMO_H}`} width={DEMO_W} height={DEMO_H} className="hidden">
            <Picture pic={original} />
          </svg>
        )}
        {pic.kind === "demo" && (
          <svg ref={rawRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="hidden">
            <Picture pic={pic} />
          </svg>
        )}

        <AnimatePresence>
          {note && (
            <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 rounded-xl bg-ochre/15 px-4 py-3 text-sm">
              {t(note)}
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
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])} />
            </label>
          </div>
        </div>

        <div>
          <p className="text-xs uppercase tracking-[0.15em] text-muted">{t("2 · Golește camera cu AI")}</p>
          <motion.button whileTap={{ scale: 0.98 }} disabled={busy >= 0} onClick={() => runAI("empty")} className="btn-primary w-full mt-3 !py-3 disabled:opacity-50">
            ✦ {t("Golește tot")}
          </motion.button>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button onClick={() => setTool(tool === "brush" ? "none" : "brush")} className={`rounded-full py-2.5 text-sm border-2 ${tool === "brush" ? "border-brick text-brick-ink bg-brick/5" : "border-graphite/10 hover:border-graphite/30"}`}>
              🖌 {t("Doar ce marchez")}
            </button>
            <button disabled={!history.length} onClick={undo} className="rounded-full py-2.5 text-sm border-2 border-graphite/10 hover:border-graphite/30 disabled:opacity-40">↶ {t("Anulează")}</button>
          </div>
          <AnimatePresence>
            {tool === "brush" && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="mt-2 rounded-xl bg-lime p-3 text-sm">
                  <p className="text-muted">{t("Pictează cu degetul / mouse-ul peste obiectele pe care vrei să le scoți.")}</p>
                  <div className="mt-2 flex gap-2">
                    <button onClick={() => { brushRef.current?.getContext("2d")!.clearRect(0, 0, W, H); setBrushCount(0); }} className="rounded-full border border-graphite/15 px-4 py-2">{t("Șterge marcajul")}</button>
                    <button disabled={!brushCount || busy >= 0} onClick={() => runAI("brush")} className="flex-1 rounded-full bg-brick text-white py-2 font-medium disabled:opacity-40">✦ {t("Scoate-le")}</button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="mt-2 flex gap-2">
            <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={t("Sau scrie: „scoate covorul și canapeaua”")} className="field !mt-0 !py-2.5 text-sm" />
            <button disabled={custom.trim().length < 4 || busy >= 0} onClick={() => runAI("custom")} className="rounded-full bg-graphite text-lime px-4 text-sm disabled:opacity-40">✦</button>
          </div>
          {canCompare && (
            <button onClick={() => setTool(tool === "compare" ? "none" : "compare")} className={`mt-2 w-full rounded-full py-2.5 text-sm border-2 ${tool === "compare" ? "border-brick text-brick-ink" : "border-graphite/10"}`}>
              ⇆ {t("Compară înainte / după")}
            </button>
          )}
        </div>

        <div>
          <p className="text-xs uppercase tracking-[0.15em] text-muted">{t("3 · Mobilează cu AI")}</p>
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
                        {product ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={product.url} alt="" className="w-12 h-12 rounded-lg object-contain bg-lime" />
                        ) : (
                          <span className="w-12 h-12 rounded-lg bg-lime flex items-center justify-center text-xl">📷</span>
                        )}
                        <span className="text-xs text-muted">{product ? t("Altă poză") : t("Poza produsului (ex: de pe site-ul magazinului)")}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const img = await loadImage(URL.createObjectURL(f));
                            const k = Math.min(1, 900 / Math.max(img.width, img.height));
                            const c = document.createElement("canvas");
                            c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
                            const ctx = c.getContext("2d")!;
                            ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
                            ctx.drawImage(img, 0, 0, c.width, c.height);
                            setProduct({ url: c.toDataURL("image/jpeg", 0.88), name: product?.name ?? "", dims: product?.dims ?? "" });
                          }}
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input value={product?.name ?? ""} onChange={(e) => setProduct((p) => ({ url: p?.url ?? "", dims: p?.dims ?? "", name: e.target.value }))} placeholder={t("Nume (ex: plafonieră)")} className="field !mt-0 !py-2 text-xs" />
                        <input value={product?.dims ?? ""} onChange={(e) => setProduct((p) => ({ url: p?.url ?? "", name: p?.name ?? "", dims: e.target.value }))} placeholder={t("Mărime, ex: 45×45×15")} className="field !mt-0 !py-2 text-xs" />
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
          <p className="mt-2 text-xs text-muted">{t("Rezultatele AI sunt orientative: mărimile sunt aproximative. Pentru dimensiuni exacte, folosește camera 3D.")}</p>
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

function CompareView({ before, after, painted }: { before: Pic; after: Pic; painted: React.ReactNode }) {
  const t = useT();
  const [v, setV] = useState(50);
  const { W, H } = picSize(after);
  const b = picSize(before);
  return (
    <div className="absolute inset-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full">
        <Picture pic={after} />
        {painted}
      </svg>
      <svg viewBox={`0 0 ${b.W} ${b.H}`} preserveAspectRatio="none" className="absolute inset-0 w-full h-full" style={{ clipPath: `inset(0 ${100 - v}% 0 0)` }}>
        <Picture pic={before} />
      </svg>
      <div className="absolute inset-y-0 w-0.5 bg-white shadow pointer-events-none" style={{ left: `${v}%` }}>
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-white shadow-lg flex items-center justify-center text-sm text-night">⇆</div>
      </div>
      <span className="absolute top-4 left-4 rounded-full bg-graphite/80 text-lime text-xs px-3 py-1">{t("Înainte")}</span>
      <span className="absolute top-4 right-4 rounded-full bg-surface/90 text-xs px-3 py-1">{t("După")}</span>
      <input type="range" min={0} max={100} value={v} onChange={(e) => setV(+e.target.value)} className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize" aria-label={t("Compară")} />
    </div>
  );
}
