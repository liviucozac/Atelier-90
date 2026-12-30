"use client";

import { useT } from "@/components/Lang";
import dynamic from "next/dynamic";
import { Component, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAllMaterials, useRoom, wallFinish } from "@/lib/store";
import { buildRoom, polygonArea, presetOutline, shapeInfo, type ShapeKind } from "@/lib/shapes";
import { catalog, furnitureColors, getProduct } from "@/lib/catalog";
import { groutColors, wallSwatches, type Material } from "@/lib/materials";
import { materialPreview } from "@/lib/textures";
import { computeCost, lei, m2 } from "@/lib/cost";
import PlanEditor from "./PlanEditor";
import LeadForm from "@/components/LeadForm";
import { translator } from "@/lib/i18n";
import { downloadRoomReport, get3dShot } from "@/lib/report";

function Loading() {
  const t = useT();
  return (
    <div className="w-full h-full flex items-center justify-center text-muted">
      <motion.span animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.4 }}>
        {t("Se construiește camera…")}
      </motion.span>
    </div>
  );
}

const Scene = dynamic(() => import("./Scene"), { ssr: false, loading: () => <Loading /> });

/** Shown when the browser cannot draw in 3D (old devices, or 3D graphics turned off). The rest of the Studio still works. */
function NoScene() {
  const t = useT();
  return <p data-no3d className="grid h-full place-content-center px-8 text-center text-muted">{t("Dispozitivul acesta nu poate afișa camera în 3D. Dimensiunile, finisajele și costul funcționează în continuare.")}</p>;
}
class SafeScene extends Component<{ active: boolean }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  render() { return this.state.broken ? <NoScene /> : <Scene active={this.props.active} />; }
}

type Tab = "camera" | "finisaje" | "obiecte" | "cost";
type PresetKind = Exclude<ShapeKind, "custom">;

/* ---------- small UI pieces ---------- */

function ShapeIcon({ kind }: { kind: PresetKind }) {
  const pts = useMemo(() => {
    const { pts } = presetOutline({ shape: kind, width: 400, depth: 320, height: 270, cut: 140 });
    return pts.map((p) => `${(p.x / 10 + 4).toFixed(2)},${(p.z / 10 + 4).toFixed(2)}`).join(" ");
  }, [kind]);
  return (
    <svg viewBox="0 0 48 40" className="w-11 h-9">
      <polygon points={pts} fill="currentColor" fillOpacity={0.15} stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" />
    </svg>
  );
}

function Slider({ label, value, min, max, step = 10, unit = "cm", onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <div className="flex justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-muted">{value} {unit}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="w-full mt-1.5" />
    </label>
  );
}

function Swatches({ value, onPick }: { value: string; onPick: (c: string) => void }) {
  const t = useT();
  return (
    <div>
      <div className="grid grid-cols-6 gap-2">
        {wallSwatches.map((c) => (
          <motion.button
            key={c.hex}
            whileHover={{ scale: 1.12 }}
            whileTap={{ scale: 0.9 }}
            title={t(c.name)}
            data-paint={c.hex}
            onClick={() => onPick(c.hex)}
            className={`aspect-square rounded-full border-2 shadow-sm ${value.toLowerCase() === c.hex ? "border-graphite ring-2 ring-brick/40" : "border-white"}`}
            style={{ background: c.hex }}
          />
        ))}
      </div>
      <label className="mt-2.5 flex items-center gap-3 rounded-xl border border-graphite/10 bg-surface px-3 py-2 cursor-pointer">
        <span className="relative w-7 h-7 rounded-full overflow-hidden border border-graphite/10" style={{ background: value }}>
          <input type="color" value={value} onChange={(e) => onPick(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" />
        </span>
        <span className="text-sm">{t("Orice culoare")}</span>
        <span className="ml-auto text-xs uppercase tabular-nums text-muted">{value}</span>
      </label>
    </div>
  );
}

function MaterialGrid({ list, value, onPick, grout }: { list: Material[]; value?: string; onPick: (id: string) => void; grout: string }) {
  const t = useT();
  return (
    <div className="grid grid-cols-2 gap-2">
      {list.map((m) => (
        <button
          key={m.id}
          data-finish={m.id}
          onClick={() => onPick(m.id)}
          className={`flex items-center gap-2 rounded-xl border-2 p-1.5 text-left transition ${value === m.id ? "border-brick bg-brick/5" : "border-transparent bg-lime hover:bg-stone"}`}
        >
          <span className="w-10 h-10 rounded-lg shrink-0 bg-cover bg-center border border-graphite/10" style={{ backgroundImage: `url(${materialPreview(m, grout)})` }} />
          <span className="min-w-0">
            <span className="block text-xs font-medium leading-tight truncate">{t(m.name)}</span>
            <span className="block text-[11px] text-muted">{m.w}×{m.h} · {m.price} lei/m²</span>
          </span>
        </button>
      ))}
    </div>
  );
}

const Label = ({ children }: { children: React.ReactNode }) => <p className="text-xs uppercase tracking-[0.15em] text-muted">{children}</p>;

/* ---------- custom tile from a photo ---------- */

function CustomTile({ onDone }: { onDone: (m: Material) => void }) {
  const t = useT();
  const [img, setImg] = useState<string | null>(null);
  const [kind, setKind] = useState<Material["kind"]>("wall-tile");
  return (
    <div className="rounded-2xl bg-lime p-3">
      {!img ? (
        <label className="flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-graphite/20 py-5 text-sm cursor-pointer hover:border-brick">
          <span className="text-2xl">📷</span>
          {t("Fotografiază o plăcuță")}
          <span className="text-xs text-muted">{t("drept, de sus, cât mai aproape")}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              // square-crop the centre and shrink to 512 px
              const url = URL.createObjectURL(f);
              const im = new Image();
              im.onload = () => {
                const s = Math.min(im.width, im.height);
                const c = document.createElement("canvas");
                c.width = c.height = 512;
                c.getContext("2d")!.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 512, 512);
                setImg(c.toDataURL("image/jpeg", 0.85));
              };
              im.src = url;
            }}
          />
        </label>
      ) : (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const w = +(f.get("w") as string), h = +(f.get("h") as string);
            onDone({
              id: `custom-${Date.now()}`,
              kind,
              name: (f.get("name") as string) || "Plăcuța mea",
              w, h,
              price: +(f.get("price") as string) || 0,
              pack: +(f.get("pack") as string) || 1,
              pattern: "image",
              base: "#cccccc",
              accent: "#bbbbbb",
              stagger: kind === "parquet",
              image: img,
            });
            setImg(null);
          }}
        >
          <div className="flex gap-3 items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img} alt="" className="w-16 h-16 rounded-lg object-cover" />
            <input name="name" placeholder={t("Nume (ex: Faianță Arabesque)")} className="field !mt-0 !py-2 text-sm" />
          </div>
          <div className="flex rounded-full bg-surface p-1 text-xs">
            {([["wall-tile", "Perete"], ["floor-tile", "Pardoseală"], ["parquet", "Parchet"]] as const).map(([k, l]) => (
              <button type="button" key={k} onClick={() => setKind(k)} className={`flex-1 rounded-full py-1.5 ${kind === k ? "bg-graphite text-lime" : ""}`}>{t(l)}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label>{t("Lățime (cm)")}<input required name="w" type="number" defaultValue={30} min={2} className="field !mt-1 !py-2" /></label>
            <label>{t("Înălțime (cm)")}<input required name="h" type="number" defaultValue={60} min={2} className="field !mt-1 !py-2" /></label>
            <label>{t("Preț (lei/m²)")}<input name="price" type="number" defaultValue={80} className="field !mt-1 !py-2" /></label>
            <label>{t("m² / cutie")}<input name="pack" type="number" step="0.01" defaultValue={1.44} className="field !mt-1 !py-2" /></label>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setImg(null)} className="rounded-full border border-graphite/15 px-4 py-2 text-sm">{t("Renunță")}</button>
            <button className="flex-1 rounded-full bg-brick text-white py-2 text-sm font-medium">{t("Adaugă finisajul")}</button>
          </div>
        </form>
      )}
    </div>
  );
}

/* ---------- main ---------- */

export default function RoomBuilder({ active = true }: { active?: boolean }) {
  const t = useT();
  const [tab, setTab] = useState<Tab>("camera");
  const [sendOpen, setSendOpen] = useState(false);
  const [lastShot, setLastShot] = useState<string | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const pdf = async () => {
    setPdfBusy(true);
    s.select(null);
    await new Promise((r) => setTimeout(r, 120)); // let the selection highlight disappear from the 3D view
    try {
      await downloadRoomReport(get3dShot(), t.lang);
    } finally {
      setPdfBusy(false);
    }
  };
  const s = useRoom();
  const mats = useAllMaterials();
  const wrap = useRef<HTMLDivElement>(null);

  const { outline, walls } = useMemo(() => buildRoom(s.dims), [s.dims]);
  const area = Math.abs(polygonArea(outline)) / 10000;
  const selItem = s.selection?.kind === "item" ? s.items.find((i) => i.id === s.selection!.id) : undefined;
  const selWall = s.selection?.kind === "wall" ? walls.find((w) => w.id === s.selection!.id) : undefined;
  const isCustom = s.dims.shape === "custom";
  const info = isCustom ? { label: "Formă proprie" } : shapeInfo[s.dims.shape as PresetKind];

  const wallMats = mats.filter((m) => m.kind === "wall-tile");
  const floorMats = mats.filter((m) => m.kind !== "wall-tile");
  const cost = useMemo(() => computeCost(s.dims, (id) => wallFinish(s, id), s.floor, mats, t), [s, mats, t]);
  const money = (n: number) => t(lei(n));
  const sq = (n: number) => t(m2(n));

  const shot = (w = 0) => {
    const canvas = wrap.current?.querySelector("canvas");
    if (!canvas) return null;
    if (!w) return canvas.toDataURL("image/png");
    const c = document.createElement("canvas");
    c.width = w;
    c.height = Math.round((canvas.height / canvas.width) * w);
    c.getContext("2d")!.drawImage(canvas, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.8);
  };

  const download = () => {
    const url = shot();
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = t.lang === "ro" ? "camera-mea-atelier-90.png" : "my-room-atelier-90.png";
    a.click();
  };

  // the request goes to the company, so it is always in Romanian
  const summary = () => {
    const ro = translator("ro");
    const cost = computeCost(s.dims, (id) => wallFinish(s, id), s.floor, mats, ro);
    const lines = [
      `Cameră: ${info.label}, ${m2(cost.floorArea)}, înălțime ${s.dims.height} cm, perimetru ${cost.perimeter.toFixed(2).replace(".", ",")} m`,
      `Pereți: ${walls.map((w) => { const f = wallFinish(s, w.id); const t = f.tile ? mats.find((m) => m.id === f.tile!.id)?.name + ` până la ${f.tile.height} cm` : ""; return `${w.name}: ${f.paint}${t ? " + " + t : ""}`; }).join("; ")}`,
      `Pardoseală: ${mats.find((m) => m.id === s.floor)?.name}`,
      `Obiecte: ${s.sample ? "— (mobilierul de exemplu, nemodificat)" : s.items.map((i) => getProduct(i.type).name).join(", ") || "—"}`,
      ...cost.lines.map((l) => `${l.label}: ${m2(l.area)} → ${l.qty} ≈ ${lei(l.cost)}`),
      `Materiale ≈ ${lei(cost.materials)} · Manoperă ≈ ${lei(cost.labour.min)}–${lei(cost.labour.max)}`,
      `Istoric modificări:`,
      ...s.log.map((e) => `- ${ro(e.text, e.vars)}`),
    ];
    return lines.join("\n");
  };

  const tabs: [Tab, string][] = [["camera", "Camera"], ["finisaje", "Finisaje"], ["obiecte", "Obiecte"], ["cost", "Cost"]];

  return (
    <div className="grid lg:grid-cols-[1fr_390px] gap-5">
      {/* 3D viewport */}
      <div ref={wrap} id="studio-3d" className="relative rounded-[1.75rem] overflow-hidden bg-stone h-[62vh] lg:h-[76vh] min-h-[420px] shadow-xl shadow-graphite/10">
        <SafeScene active={active} />

        <div className="absolute top-4 left-4 right-4 flex flex-wrap gap-2 pointer-events-none">
          <span className="rounded-full bg-surface/90 backdrop-blur px-3 py-1.5 text-xs font-medium">
            {t(info.label)} · {sq(area)}
          </span>
          <motion.span key={Math.round(cost.materials)} initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="rounded-full bg-graphite text-lime px-3 py-1.5 text-xs font-medium">
            {t("Materiale ≈")} {money(cost.materials)}
          </motion.span>
          <button
            onClick={s.items.length ? s.emptyRoom : s.refill}
            className="pointer-events-auto rounded-full bg-surface/90 backdrop-blur px-3 py-1.5 text-xs font-medium hover:bg-brick hover:text-white transition-colors"
          >
            {s.items.length ? t("Golește camera") : s.stash ? t("Adu mobilierul înapoi") : t("Mobilează camera")}
          </button>
          <span className="rounded-full bg-surface/80 backdrop-blur px-3 py-1.5 text-xs text-muted hidden 2xl:inline">
            {t("Trage = rotește · scroll = zoom · click pe perete = finisaj · trage obiectele unde vrei")}
          </span>
        </div>

        {/* on a phone these make room for the options of whatever is selected */}
        <div className={`absolute bottom-4 right-4 flex-wrap justify-end gap-2 ${selItem || selWall ? "hidden sm:flex" : "flex"}`}>
          <button onClick={() => s.setPlanOpen(true)} className="rounded-full bg-surface/90 backdrop-blur px-4 py-2 text-sm hover:bg-surface">✎ {t("Plan")}</button>
          <button onClick={download} className="rounded-full bg-surface/90 backdrop-blur px-4 py-2 text-sm hover:bg-surface">{t("Imagine")}</button>
          <button onClick={pdf} disabled={pdfBusy} className="rounded-full bg-graphite text-lime px-4 py-2 text-sm hover:opacity-85 disabled:opacity-60">{pdfBusy ? t("Se creează…") : t("⬇ PDF")}</button>
          <button
            onClick={() => { setLastShot(shot(900)); setSendOpen(true); }}
            className="rounded-full bg-brick text-white px-4 py-2 text-sm font-medium hover:bg-brick-dark transition-colors"
          >
            {t("Trimite proiectul")} →
          </button>
        </div>

        {/* contextual editor */}
        <AnimatePresence>
          {(selItem || selWall) && !s.planOpen && (
            <motion.div
              key={selItem?.id ?? selWall?.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="absolute z-10 bottom-3 left-3 right-3 max-h-[46%] p-3 sm:bottom-16 sm:left-4 sm:right-auto sm:w-[22rem] sm:max-h-[70%] sm:p-4 overflow-y-auto rounded-2xl bg-surface/95 backdrop-blur shadow-2xl"
            >
              {selWall && (() => {
                const f = wallFinish(s, selWall.id);
                return (
                  <>
                    <div className="flex items-center justify-between">
                      <p className="font-display text-lg">{t(selWall.name)}</p>
                      <button onClick={() => s.select(null)} aria-label={t("Închide")} className="grid place-items-center w-9 h-9 -my-1 -mr-1 text-muted hover:text-graphite text-xl leading-none">×</button>
                    </div>
                    <div className="mt-3"><Label>{t("Vopsea")}</Label></div>
                    <div className="mt-2"><Swatches value={f.paint} onPick={(c) => s.paintWall(selWall.id, c)} /></div>
                    <div className="mt-4 flex items-center justify-between">
                      <Label>{t("Faianță")}</Label>
                      {f.tile && <button onClick={() => s.tileWall(selWall.id, undefined)} className="text-xs text-brick-ink">{t("Fără faianță")}</button>}
                    </div>
                    <div className="mt-2">
                      <MaterialGrid list={wallMats} value={f.tile?.id} grout={s.grout} onPick={(id) => s.tileWall(selWall.id, { id, height: f.tile?.height ?? 120 })} />
                    </div>
                    {f.tile && (
                      <div className="mt-3">
                        <Slider label={t("Faianță până la")} value={f.tile.height} min={30} max={s.dims.height} onChange={(v) => s.tileWall(selWall.id, { ...f.tile!, height: v })} />
                      </div>
                    )}
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => s.paintAll(f.paint)} className="flex-1 rounded-full border border-graphite/15 py-2 text-xs hover:border-graphite">{t("Vopseaua pe toți")}</button>
                      <button onClick={() => s.tileAll(f.tile)} className="flex-1 rounded-full border border-graphite/15 py-2 text-xs hover:border-graphite">{t("Faianța pe toți")}</button>
                    </div>
                  </>
                );
              })()}
              {selItem && (() => {
                const p = getProduct(selItem.type);
                return (
                  <>
                    <div className="flex items-center justify-between">
                      <p className="font-display text-lg">{t(p.name)}</p>
                      <button onClick={() => s.select(null)} aria-label={t("Închide")} className="grid place-items-center w-9 h-9 -my-1 -mr-1 text-muted hover:text-graphite text-xl leading-none">×</button>
                    </div>
                    <p className="hidden sm:block text-xs text-muted">{p.w}×{p.d}×{p.h} cm{p.price ? ` · ${t(p.price)}` : ""} · {p.mount === "wall" ? t("pe perete") : p.mount === "ceiling" ? t("pe tavan") : t("pe podea")}</p>
                    <div className="mt-3 flex gap-2">
                      {selItem.mount === "wall" ? (
                        <>
                          <button onClick={() => s.updateItem(selItem.id, { y: Math.min(selItem.y + 10, s.dims.height - p.h / 2) })} className="flex-1 rounded-full border border-graphite/15 py-2 text-sm hover:border-graphite">{t("↑ 10 cm")}</button>
                          <button onClick={() => s.updateItem(selItem.id, { y: Math.max(selItem.y - 10, p.h / 2) })} className="flex-1 rounded-full border border-graphite/15 py-2 text-sm hover:border-graphite">{t("↓ 10 cm")}</button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => s.updateItem(selItem.id, { rot: selItem.rot - 45 })} className="flex-1 rounded-full border border-graphite/15 py-2 text-sm hover:border-graphite">↺ 45°</button>
                          <button onClick={() => s.updateItem(selItem.id, { rot: selItem.rot + 90 })} className="flex-1 rounded-full border border-graphite/15 py-2 text-sm hover:border-graphite">↻ 90°</button>
                        </>
                      )}
                      <button onClick={() => s.removeItem(selItem.id)} className="flex-1 rounded-full border border-brick-ink py-2 text-sm hover:bg-brick hover:text-white">{t("Șterge")}</button>
                    </div>
                    <div className="mt-3 hidden sm:block"><Label>{t("Finisaj")}</Label></div>
                    <div className="mt-3 sm:mt-2 flex justify-between sm:justify-start sm:flex-wrap sm:gap-2">
                      {furnitureColors.map((c) => (
                        <button key={c} onClick={() => s.updateItem(selItem.id, { color: c })} className={`w-7 h-7 shrink-0 rounded-full border-2 ${selItem.color === c ? "border-graphite" : "border-white"} shadow-sm`} style={{ background: c }} />
                      ))}
                    </div>
                    <p className="mt-3 hidden sm:block text-xs text-muted">
                      {selItem.mount === "wall" ? t("Trage-l pe orice perete, sus sau jos.") : selItem.mount === "ceiling" ? t("Trage-l oriunde pe tavan.") : t("Trage-l oriunde în cameră.")}
                    </p>
                  </>
                );
              })()}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>{s.planOpen && <PlanEditor />}</AnimatePresence>
      </div>

      {/* side panel */}
      <div id="studio-panel" className="rounded-[1.75rem] bg-surface p-5 shadow-xl shadow-graphite/5 lg:h-[76vh] lg:overflow-y-auto">
        <div className="flex rounded-full bg-lime p-1">
          {tabs.map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`relative flex-1 rounded-full py-2 text-sm font-medium ${tab === k ? "text-lime" : "text-graphite/70"}`}>
              {tab === k && <motion.span layoutId="studio-tab" className="absolute inset-0 rounded-full bg-graphite" />}
              <span className="relative">{t(l)}</span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }} className="mt-5">
            {tab === "camera" && (
              <div className="space-y-6">
                <button onClick={() => s.setPlanOpen(true)} className="w-full rounded-2xl bg-graphite text-lime p-4 text-left hover:bg-brick transition-colors group">
                  <span className="block font-display text-xl">✎ {t("Desenează camera de la zero")}</span>
                  <span className="block text-sm text-lime/70 mt-1">{t("Orice formă, colț cu colț, cu lungimile exacte.")}</span>
                </button>
                <div>
                  <Label>{t("Sau alege o formă")}</Label>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {(Object.keys(shapeInfo) as PresetKind[]).map((k) => (
                      <button
                        key={k}
                        onClick={() => s.setDims({ shape: k })}
                        className={`flex flex-col items-center gap-1 rounded-2xl border-2 py-3 text-sm transition-all ${s.dims.shape === k ? "border-brick text-brick-ink bg-brick/5" : "border-transparent bg-lime text-graphite/70 hover:text-graphite"}`}
                      >
                        <ShapeIcon kind={k} />
                        {t(shapeInfo[k].label)}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-4">
                  <Label>{t("Dimensiuni")}</Label>
                  {isCustom ? (
                    <p className="text-sm text-muted rounded-xl bg-lime p-3">
                      {t("Formă proprie: {n} pereți, {area}.", { n: walls.length, area: sq(area) })}{" "}
                      <button onClick={() => s.setPlanOpen(true)} className="text-brick-ink underline">{t("Editează planul")}</button>
                    </p>
                  ) : (
                    <>
                      <Slider label={t("Lățime")} value={s.dims.width} min={150} max={900} onChange={(v) => s.setDims({ width: v })} />
                      <Slider label={t("Lungime")} value={s.dims.depth} min={150} max={900} onChange={(v) => s.setDims({ depth: v })} />
                      {"cutLabel" in info && info.cutLabel && (
                        <Slider label={t(info.cutLabel)} value={s.dims.cut} min={40} max={Math.max(50, Math.min(s.dims.width, s.dims.depth) - 60)} onChange={(v) => s.setDims({ cut: v })} />
                      )}
                    </>
                  )}
                  <Slider label={t("Înălțime")} value={s.dims.height} min={220} max={400} onChange={(v) => s.setDims({ height: v })} />
                </div>
              </div>
            )}

            {tab === "finisaje" && (
              <div className="space-y-6">
                <div>
                  <Label>{t("Vopsea — toți pereții")}</Label>
                  <div className="mt-3"><Swatches value={s.defaultPaint} onPick={s.paintAll} /></div>
                  <p className="mt-2 text-xs text-muted">{t("Pentru un singur perete, dă click pe el în cameră.")}</p>
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <Label>{t("Faianță — toți pereții")}</Label>
                    <button onClick={() => s.tileAll(undefined)} className="text-xs text-brick-ink">{t("Fără")}</button>
                  </div>
                  <div className="mt-3">
                    <MaterialGrid list={wallMats} grout={s.grout} onPick={(id) => s.tileAll({ id, height: 120 })} />
                  </div>
                </div>
                <div>
                  <Label>{t("Pardoseală")}</Label>
                  <div className="mt-3"><MaterialGrid list={floorMats} value={s.floor} grout={s.grout} onPick={s.setFloor} /></div>
                </div>
                <div>
                  <Label>{t("Culoare rost")}</Label>
                  <div className="mt-2 flex gap-2">
                    {groutColors.map((g) => (
                      <button key={g.hex} onClick={() => s.setGrout(g.hex)} className={`flex items-center gap-2 rounded-full border-2 px-3 py-1.5 text-xs ${s.grout === g.hex ? "border-brick" : "border-transparent bg-lime"}`}>
                        <span className="w-4 h-4 rounded-full border border-graphite/10" style={{ background: g.hex }} />
                        {t(g.name)}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label>{t("Plăcuța ta, din poză")}</Label>
                  <div className="mt-3">
                    <CustomTile
                      onDone={(m) => {
                        s.addMaterial(m);
                        if (m.kind === "wall-tile") s.tileAll({ id: m.id, height: 120 });
                        else s.setFloor(m.id);
                      }}
                    />
                  </div>
                </div>
                <p className="text-xs text-muted">{t("Culorile și texturile de pe ecran sunt orientative.")}</p>
              </div>
            )}

            {tab === "obiecte" && (
              <div className="space-y-5">
                {(["Mobilier", "Baie & bucătărie", "Tavan", "Perete"] as const).map((g) => (
                  <div key={g}>
                    <Label>{t(g)}</Label>
                    <div className="mt-2 space-y-1.5">
                      {catalog.filter((c) => c.group === g).map((c) => (
                        <motion.button
                          key={c.type}
                          data-add={c.type}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => s.addItem(c.type)}
                          className="group w-full flex items-center gap-3 rounded-2xl bg-lime hover:bg-stone px-3 py-2.5 text-left transition-colors"
                        >
                          <span className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center text-[10px] text-white/90" style={{ background: c.color }}>
                            {c.mount === "ceiling" ? "▼" : c.mount === "wall" ? "▮" : ""}
                          </span>
                          <span className="flex-1">
                            <span className="block text-sm font-medium">{t(c.name)}</span>
                            <span className="block text-xs text-muted">{c.w}×{c.d}×{c.h} cm{c.price ? ` · ${t(c.price)}` : ""}</span>
                          </span>
                          <span className="text-xl text-brick-ink opacity-0 group-hover:opacity-100 transition-opacity">+</span>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "cost" && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[["Podea", sq(cost.floorArea)], ["Pereți", sq(cost.wallArea)], ["Perimetru", t(`${cost.perimeter.toFixed(1).replace(".", ",")} m`)]].map(([a, b]) => (
                    <div key={a} className="rounded-xl bg-lime py-3">
                      <p className="text-[11px] uppercase tracking-wider text-muted">{t(a)}</p>
                      <p className="font-display text-lg">{b}</p>
                    </div>
                  ))}
                </div>
                <div className="divide-y divide-line">
                  {cost.lines.map((l) => (
                    <div key={l.label} className="py-3 flex gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{l.label}</p>
                        <p className="text-xs text-muted">{l.detail}</p>
                        <p className="text-xs text-muted">{sq(l.area)}{l.waste ? " + 10%" : ""} → <span className="text-graphite">{l.qty}</span></p>
                      </div>
                      <p className="text-sm font-medium tabular-nums whitespace-nowrap">{money(l.cost)}</p>
                    </div>
                  ))}
                </div>
                <div className="rounded-2xl bg-night text-day p-5 ring-1 ring-line">
                  <div className="flex justify-between"><span className="text-day/70 text-sm">{t("Materiale")}</span><span className="font-display text-2xl">{money(cost.materials)}</span></div>
                  <div className="flex justify-between mt-1"><span className="text-day/70 text-sm">{t("Manoperă (estimare)")}</span><span className="text-sm">{money(cost.labour.min)} – {money(cost.labour.max)}</span></div>
                </div>
                <p className="text-xs text-muted">{t("Calcul orientativ, fără deducerea ușilor și a ferestrelor. Prețurile finale se stabilesc în deviz.")}</p>
                <div className="rounded-2xl border border-line">
                  <button onClick={() => setShowLog((v) => !v)} className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium">
                    {t("Ce ai schimbat")} ({s.log.length})
                    <span className={`transition-transform ${showLog ? "rotate-180" : ""}`}>⌄</span>
                  </button>
                  <AnimatePresence>
                    {showLog && (
                      <motion.ol initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden px-4 text-sm">
                        {s.log.length === 0 && <li className="pb-3 text-muted">{t("Nicio modificare încă.")}</li>}
                        {s.log.map((e, i) => (
                          <li key={i} className="flex gap-3 pb-2">
                            <span className="text-xs text-muted tabular-nums pt-0.5">{new Date(e.t).toLocaleTimeString(t.lang === "ro" ? t("ro-RO") : t("en-GB"), { hour: "2-digit", minute: "2-digit" })}</span>
                            <span className={e.text.startsWith("Ai scos") ? "text-brick-ink" : ""}>{t(e.text, e.vars)}</span>
                          </li>
                        ))}
                      </motion.ol>
                    )}
                  </AnimatePresence>
                </div>
                <button onClick={pdf} disabled={pdfBusy} className="btn-primary w-full disabled:opacity-60">{pdfBusy ? t("Se creează PDF-ul…") : t("⬇ Descarcă PDF cu camera ta")}</button>
                <button onClick={() => { setLastShot(shot(900)); setSendOpen(true); }} className="btn-accent w-full">{t("Trimite proiectul pentru deviz")}</button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* send modal */}
      <AnimatePresence>
        {sendOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] bg-graphite/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-3" onClick={() => setSendOpen(false)}>
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-[1.75rem] bg-surface p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="eyebrow">{t("Trimite proiectul")}</p>
                  <h3 className="mt-2 font-display text-2xl">{t("Trimite proiectul")}</h3>
                </div>
                <button onClick={() => setSendOpen(false)} className="text-2xl text-muted leading-none">×</button>
              </div>
              {lastShot && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={lastShot} alt={t("Camera ta")} className="mt-4 w-full rounded-xl" />
              )}
              <div className="mt-3 rounded-xl bg-lime p-3 text-xs text-muted space-y-0.5">
                <p>{t(info.label)} · {sq(cost.floorArea)} · {t("{n} obiecte", { n: s.items.length })}</p>
                <p>{t("Materiale ≈")} <b className="text-graphite">{money(cost.materials)}</b> · {t("Manoperă ≈")} {money(cost.labour.min)}–{money(cost.labour.max)}</p>
                <button onClick={pdf} className="pt-1 text-brick-ink underline">⬇ {t("Păstrează și tu o copie (PDF)")}</button>
              </div>
              <div className="mt-4">
                <LeadForm source="Studio 3D" extra={summary()} payload={() => ({ snapshot: lastShot, room: { dims: s.dims, walls: s.walls, defaultPaint: s.defaultPaint, floor: s.floor, items: s.items } })} cta={t("Trimite camera")} messageLabel={t("Observații")} compact />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
