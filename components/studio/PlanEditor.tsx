"use client";

// 2D floor-plan editor. Draw any room: click the corners, close the shape, then drag corners,
// add corners on a wall (＋), or type an exact wall length. Units: cm.

import { useT, Rich } from "@/components/Lang";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useRoom } from "@/lib/store";
import { m2 } from "@/lib/cost";
import { bbox, polygonArea, presetOutline, type Pt } from "@/lib/shapes";

const GRID = 10; // snap, cm
const snap = (v: number) => Math.round(v / GRID) * GRID;
const fmtM = (cm: number) => (cm / 100).toFixed(2).replace(".", ",") + " m";

function snapAngle(prev: Pt, p: Pt): Pt {
  const dx = p.x - prev.x, dz = p.z - prev.z;
  const len = Math.hypot(dx, dz);
  if (len < 1) return p;
  const a = Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) * (Math.PI / 4);
  const L = snap(len);
  return { x: Math.round(prev.x + Math.cos(a) * L), z: Math.round(prev.z + Math.sin(a) * L) };
}

export default function PlanEditor() {
  const t = useT();
  const dims = useRoom((s) => s.dims);
  const setDims = useRoom((s) => s.setDims);
  const setPlanOpen = useRoom((s) => s.setPlanOpen);

  const start = useMemo<Pt[]>(() => {
    if (dims.shape === "custom" && dims.points) return dims.points;
    if (dims.shape === "rounded") return presetOutline({ ...dims, shape: "rect" }).pts;
    return presetOutline(dims).pts;
  }, [dims]);

  const [pts, setPts] = useState<Pt[]>(start);
  const [closed, setClosed] = useState(true);
  const [hover, setHover] = useState<Pt | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [editWall, setEditWall] = useState<number | null>(null);
  const [freeAngle, setFreeAngle] = useState(false);
  const svg = useRef<SVGSVGElement>(null);

  // on a phone the button that opens this is further down the page, so bring the plan into view
  useEffect(() => {
    const el = document.getElementById("studio-3d");
    if (el && el.getBoundingClientRect().top < 60) window.scrollTo({ top: scrollY + el.getBoundingClientRect().top - 76, behavior: "smooth" });
  }, []);

  // viewport: 12 × 9 m work area (grows for bigger rooms). Recomputed only on purpose, so it never jumps while drawing.
  const calcView = (list: Pt[]) => {
    const b = list.length ? bbox(list) : { minX: 0, maxX: 600, minZ: 0, maxZ: 500, w: 600, d: 500 };
    const W = Math.max(1200, b.w + 300);
    const D = Math.max(900, b.d + 300);
    return { x: snap((b.minX + b.maxX) / 2 - W / 2), z: snap((b.minZ + b.maxZ) / 2 - D / 2), w: W, d: D };
  };
  const [view, setView] = useState(() => calcView(start));

  const toPlan = (e: React.PointerEvent): Pt | null => {
    const m = svg.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: snap(p.x), z: snap(p.y) };
  };

  const area = Math.abs(polygonArea(pts)) / 10000;
  const scale = view.w / 1200; // keep strokes readable when zoomed out

  const onMove = (e: React.PointerEvent) => {
    const p = toPlan(e);
    if (!p) return;
    if (dragIdx !== null) {
      setPts((s) => s.map((q, i) => (i === dragIdx ? p : q)));
      return;
    }
    if (!closed && pts.length) setHover(freeAngle ? p : snapAngle(pts[pts.length - 1], p));
    else setHover(p);
  };

  const onClick = (e: React.PointerEvent) => {
    if (closed || dragIdx !== null) return;
    const raw = toPlan(e);
    if (!raw) return;
    const p = pts.length && !freeAngle ? snapAngle(pts[pts.length - 1], raw) : raw;
    if (pts.length >= 3 && Math.hypot(p.x - pts[0].x, p.z - pts[0].z) < 25 * scale) {
      setClosed(true);
      return;
    }
    if (pts.length && p.x === pts[pts.length - 1].x && p.z === pts[pts.length - 1].z) return;
    setPts((s) => [...s, p]);
  };

  const setLength = (i: number, cm: number) => {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const L = Math.hypot(b.x - a.x, b.z - a.z);
    if (!L || !cm) return;
    const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
    const delta = cm - L;
    // push every corner on the far side of this wall's end, so right angles survive
    setPts((s) =>
      s.map((q, k) => {
        if (k === i) return q;
        const proj = (q.x - b.x) * ux + (q.z - b.z) * uz;
        return proj >= -0.5 ? { x: Math.round(q.x + ux * delta), z: Math.round(q.z + uz * delta) } : q;
      }),
    );
  };

  const loadPreset = (shape: "rect" | "L" | "chamfer") => {
    const p = presetOutline({ shape, width: 400, depth: 300, height: dims.height, cut: 120 }).pts;
    setPts(p);
    setClosed(true);
    setView(calcView(p));
  };

  const finish = () => {
    if (!closed || pts.length < 3 || area < 1) return;
    const b = bbox(pts);
    setDims({ shape: "custom", points: pts, width: Math.round(b.w), depth: Math.round(b.d) });
    setPlanOpen(false);
  };

  const gridLines = [];
  for (let x = view.x; x <= view.x + view.w; x += 50)
    gridLines.push(<line key={`x${x}`} x1={x} y1={view.z} x2={x} y2={view.z + view.d} stroke="currentColor" strokeOpacity={x % 100 === 0 ? 0.12 : 0.05} strokeWidth={scale} />);
  for (let z = view.z; z <= view.z + view.d; z += 50)
    gridLines.push(<line key={`z${z}`} x1={view.x} y1={z} x2={view.x + view.w} y2={z} stroke="currentColor" strokeOpacity={z % 100 === 0 ? 0.12 : 0.05} strokeWidth={scale} />);

  const poly = pts.map((p) => `${p.x},${p.z}`).join(" ");

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 z-30 bg-lime flex flex-col">
      <div className="flex flex-wrap items-center gap-2 p-3 border-b border-line bg-surface/70 backdrop-blur">
        <p className="font-display text-lg mr-2">{t("Planul camerei")}</p>
        <button onClick={() => { setPts([]); setClosed(false); setView(calcView([])); }} className="rounded-full bg-graphite text-lime px-4 py-1.5 text-sm">✎ {t("Desenează de la zero")}</button>
        <span className="text-xs text-muted ml-1">{t("sau pornește de la")}:</span>
        <button onClick={() => loadPreset("rect")} className="rounded-full border border-graphite/15 px-3 py-1.5 text-sm hover:border-graphite">{t("Dreptunghi")}</button>
        <button onClick={() => loadPreset("L")} className="rounded-full border border-graphite/15 px-3 py-1.5 text-sm hover:border-graphite">L</button>
        <button onClick={() => loadPreset("chamfer")} className="rounded-full border border-graphite/15 px-3 py-1.5 text-sm hover:border-graphite">{t("Colț 45°")}</button>
        <label className="ml-auto flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" checked={freeAngle} onChange={(e) => setFreeAngle(e.target.checked)} /> {t("unghi liber")}
        </label>
      </div>

      <div className="relative flex-1 min-h-0">
        <svg
          ref={svg}
          viewBox={`${view.x} ${view.z} ${view.w} ${view.d}`}
          className={`w-full h-full touch-none text-graphite ${closed ? "" : "cursor-crosshair"}`}
          onPointerMove={onMove}
          onPointerUp={() => setDragIdx(null)}
          onPointerLeave={() => setDragIdx(null)}
          onClick={onClick as unknown as React.MouseEventHandler}
        >
          {gridLines}
          {pts.length > 0 && (
            closed ? (
              <polygon points={poly} fill="#b4562f" fillOpacity={0.08} stroke="currentColor" strokeWidth={6 * scale} strokeLinejoin="round" />
            ) : (
              <polyline points={poly} fill="none" stroke="currentColor" strokeWidth={6 * scale} strokeLinejoin="round" />
            )
          )}
          {!closed && hover && pts.length > 0 && (
            <g>
              <line x1={pts[pts.length - 1].x} y1={pts[pts.length - 1].z} x2={hover.x} y2={hover.z} stroke="#b4562f" strokeWidth={4 * scale} strokeDasharray={`${12 * scale} ${8 * scale}`} />
              <text x={(pts[pts.length - 1].x + hover.x) / 2} y={(pts[pts.length - 1].z + hover.z) / 2 - 14 * scale} textAnchor="middle" fontSize={22 * scale} fill="#b4562f" fontWeight={600}>
                {t(fmtM(Math.hypot(hover.x - pts[pts.length - 1].x, hover.z - pts[pts.length - 1].z)))}
              </text>
            </g>
          )}

          {/* wall lengths + insert handles */}
          {pts.map((a, i) => {
            if (!closed && i === pts.length - 1) return null;
            const b = pts[(i + 1) % pts.length];
            const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
            const L = Math.hypot(b.x - a.x, b.z - a.z);
            return (
              <g key={`w${i}`}>
                <g onClick={(e) => { e.stopPropagation(); if (closed) setEditWall(i); }} className={closed ? "cursor-pointer" : ""}>
                  <rect x={mx - 52 * scale} y={mz - 36 * scale} width={104 * scale} height={30 * scale} rx={15 * scale} className="fill-surface stroke-line" strokeWidth={scale} />
                  <text x={mx} y={mz - 15 * scale} textAnchor="middle" fontSize={18 * scale} fill="currentColor" fontWeight={600}>{t(fmtM(L))}</text>
                </g>
                {closed && (
                  <g
                    className="cursor-copy"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPts((s) => [...s.slice(0, i + 1), { x: snap(mx), z: snap(mz) }, ...s.slice(i + 1)]);
                    }}
                  >
                    <circle cx={mx} cy={mz + 18 * scale} r={11 * scale} fill="#b4562f" />
                    <text x={mx} y={mz + 24 * scale} textAnchor="middle" fontSize={18 * scale} fill="#fff" fontWeight={700}>+</text>
                  </g>
                )}
              </g>
            );
          })}

          {/* corners */}
          {pts.map((p, i) => (
            <circle
              key={`p${i}`}
              cx={p.x}
              cy={p.z}
              r={(i === 0 && !closed ? 16 : 12) * scale}
              fill={i === 0 && !closed ? "#b4562f" : "var(--color-surface)"}
              stroke="#b4562f"
              strokeWidth={4 * scale}
              className={closed ? "cursor-move" : "cursor-pointer"}
              onPointerDown={(e) => {
                if (!closed) return;
                e.stopPropagation();
                (e.target as Element).setPointerCapture(e.pointerId);
                setDragIdx(i);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                if (closed && pts.length > 3) setPts((s) => s.filter((_, k) => k !== i));
              }}
            />
          ))}
        </svg>

        {/* hints */}
        <div className="absolute left-3 bottom-3 right-3 sm:right-auto rounded-2xl bg-surface/90 backdrop-blur px-4 py-3 text-sm shadow-lg max-w-md">
          {closed ? (
            <p className="text-muted">
              <Rich as="b" className="text-graphite" text={t("*Trage* de colțuri · *click pe o lungime* ca s-o scrii exact · *＋* adaugă un colț · *dublu-click* pe colț îl șterge")} />
            </p>
          ) : (
            <p className="text-muted">
              <Rich as="b" className="text-brick-ink" text={t("Click pe fiecare colț al camerei. Închide forma dând click pe *primul punct*. Liniile se aliniază la 45° și 90°.")} />
            </p>
          )}
        </div>

        {editWall !== null && (
          <div className="absolute inset-0 bg-graphite/30 flex items-center justify-center" onClick={() => setEditWall(null)}>
            <form
              onClick={(e) => e.stopPropagation()}
              onSubmit={(e) => {
                e.preventDefault();
                const v = +(new FormData(e.currentTarget).get("len") as string);
                if (v > 20) setLength(editWall, v);
                setEditWall(null);
              }}
              className="rounded-2xl bg-surface p-5 shadow-2xl w-72"
            >
              <p className="font-display text-xl">{t(`Perete ${editWall + 1}`)}</p>
              <label className="block mt-3 text-sm">
                {t("Lungime exactă (cm)")}
                <input
                  autoFocus
                  name="len"
                  type="number"
                  min={20}
                  defaultValue={Math.round(Math.hypot(pts[(editWall + 1) % pts.length].x - pts[editWall].x, pts[(editWall + 1) % pts.length].z - pts[editWall].z))}
                  className="field"
                />
              </label>
              <button className="btn-primary w-full mt-4 !py-3">{t("Aplică")}</button>
            </form>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 p-3 border-t border-line bg-surface/70 backdrop-blur">
        <p className="text-sm">
          {t("{n} colțuri", { n: pts.length })} · <b>{t(m2(area))}</b>
        </p>
        {!closed && pts.length >= 3 && (
          <button onClick={() => setClosed(true)} className="rounded-full border border-graphite/20 px-4 py-2 text-sm">{t("Închide forma")}</button>
        )}
        {!closed && pts.length > 0 && (
          <button onClick={() => setPts((s) => s.slice(0, -1))} className="rounded-full border border-graphite/20 px-4 py-2 text-sm">↶ {t("Anulează punct")}</button>
        )}
        <div className="ml-auto flex gap-2">
          <button onClick={() => setPlanOpen(false)} className="rounded-full border border-graphite/20 px-5 py-2 text-sm">{t("Renunță")}</button>
          <button onClick={finish} disabled={!closed || pts.length < 3 || area < 1} className="rounded-full bg-brick text-white px-5 py-2 text-sm font-medium disabled:opacity-40">
            {t("Construiește în 3D")} →
          </button>
        </div>
      </div>
    </motion.div>
  );
}
