"use client";

import { useEffect, useRef, useState } from "react";
import { light } from "@/lib/light";
import { useT } from "./Lang";

const NAMES: [number, string][] = [[0.85, "zi"], [0.6, "după-amiază"], [0.36, "apus"], [0.12, "seară"], [-1, "noapte"]];
const SEEN = "atelier90-lever-hint";

/** The light lever. Left is night, right is day, and the 3D room follows it. */
export default function Lever({ hint = false, className = "" }: { hint?: boolean; className?: string }) {
  const t = useT();
  const track = useRef<HTMLDivElement>(null);
  const anim = useRef(0);
  const drag = useRef<null | "waiting" | "moving">(null);
  const [level, setLevel] = useState(1);
  const [tip, setTip] = useState(false);

  useEffect(() => {
    const read = () => setLevel(light().get());
    read();
    addEventListener("light", read);
    return () => {
      removeEventListener("light", read);
      cancelAnimationFrame(anim.current);
    };
  }, []);

  // on the first visit a small note says what the lever is for, then leaves by itself
  useEffect(() => {
    if (!hint || !track.current?.offsetParent) return;
    try {
      if (localStorage.getItem(SEEN)) return;
    } catch {
      return;
    }
    const done = () => {
      clearTimeout(show);
      clearTimeout(hide);
      removeEventListener("light", done);
      setTip(false);
      try {
        localStorage.setItem(SEEN, "1");
      } catch {}
    };
    const show = setTimeout(() => setTip(true), 1200);
    const hide = setTimeout(done, 9000);
    addEventListener("light", done);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
      removeEventListener("light", done);
    };
  }, [hint]);

  const set = (to: number, save = true) => {
    cancelAnimationFrame(anim.current);
    light().set(to, save);
  };
  const glide = (to: number) => {
    cancelAnimationFrame(anim.current);
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return set(to);
    const from = light().get(), start = performance.now(), ms = 220 + Math.abs(to - from) * 900;
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      light().set(from + (to - from) * k * k * (3 - 2 * k), k === 1);
      if (k < 1) anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
  };
  const at = (x: number) => {
    const r = track.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (x - r.left) / r.width));
  };

  return (
    <div className={`lever ${className}`}>
      <button type="button" aria-label={t("Lumină de noapte")} onClick={() => glide(0)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" /></svg>
      </button>
      <div
        className="lever-hit" role="slider" tabIndex={0} aria-label={t("Lumina")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level * 100)}
        aria-valuetext={t(NAMES.find(([from]) => level >= from)![1])}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const to = at(e.clientX);
          drag.current = Math.abs(to - light().get()) < 0.14 ? "moving" : "waiting";
          if (drag.current === "waiting") glide(to);
        }}
        onPointerMove={(e) => {
          if (!drag.current || (drag.current === "waiting" && Math.abs(e.movementX) < 1)) return;
          drag.current = "moving";
          set(at(e.clientX), false);
        }}
        onPointerUp={() => {
          if (drag.current === "moving") set(light().get());
          drag.current = null;
        }}
        onPointerCancel={() => { drag.current = null; }}
        onKeyDown={(e) => {
          const by = { ArrowRight: 0.05, ArrowUp: 0.05, PageUp: 0.2, ArrowLeft: -0.05, ArrowDown: -0.05, PageDown: -0.2 }[e.key];
          if (by) set(level + by);
          else if (e.key === "Home") glide(0);
          else if (e.key === "End") glide(1);
          else return;
          e.preventDefault();
        }}
      >
        <div className="lever-track" ref={track}><i /></div>
      </div>
      <button type="button" aria-label={t("Lumină de zi")} onClick={() => glide(1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" /></svg>
      </button>
      {tip && <p className="lever-tip" role="status">{t("Trage maneta și alegi tu lumina")}</p>}
    </div>
  );
}
