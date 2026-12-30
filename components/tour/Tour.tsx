"use client";

// The guided tour. This file is the same in Meridian 26, Rampa 9 and Atelier 90°; the steps of each site are in steps.ts.
// It works on the real page: it darkens everything, lights up one part at a time and uses it, like a visitor would.
//
// How it starts: from the window on the first visit, from "Take the tour" in the footer (?demo=full),
// or from the portfolio, which opens the short version (?demo=short).
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { PLAN } from "./steps";
import type { Hands, Lang, Say, Step } from "./types";

type View = { kind: "hello" } | { kind: "travel" } | { kind: "step"; i: number; busy: boolean } | { kind: "end" } | null;
type Box = { x: number; y: number; w: number; h: number };
type Run = { live: boolean; /** Next was pressed while something was still moving: finish it at once */ fast: boolean; done: Promise<void> };

const UI = {
  yes: { en: "Show me around", ro: "Arată-mi" }, no: { en: "I’ll explore myself", ro: "Descopăr singur" },
  next: { en: "Next", ro: "Mai departe" }, last: { en: "Finish", ro: "Gata" }, close: { en: "Leave the tour", ro: "Ieși din tur" },
  over: { en: "Your turn", ro: "E rândul tău" }, stay: { en: "Look around", ro: "Mă uit singur" }, again: { en: "Start again", ro: "De la început" }, want: { en: "I want one like this", ro: "Vreau și eu așa ceva" },
  hint: { en: "You can start the tour later from the bottom of the page.", ro: "Turul te așteaptă și mai târziu, în josul paginii." },
} satisfies Record<string, Say>;

const SEEN = `${PLAN.id}-tour`;
const GAP = 14, EDGE = 10;
class Left extends Error {}

const path = () => location.pathname.replace(/^\/(en|ro)(?=\/|$)/, "") || "/";
const frame = () => new Promise((r) => requestAnimationFrame(r));
const seen = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.getClientRects().length);
/** One column, as on a phone or a tablet: the parts stand one under the other. */
const isPhone = () => innerWidth <= PLAN.oneColumn;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (k: number) => k * k * (3 - 2 * k);

/** Fills in a field so that React notices, as if it was typed. */
function write(el: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

/** What a step can do on the page. The pointer shows every move. */
function handsFor(run: Run, getPointer: () => HTMLElement | null): Hands {
  const alive = () => { if (!run.live) throw new Left(); };
  const until = async (ok: () => unknown, ms: number) => {
    for (const end = performance.now() + ms; performance.now() < end; await frame()) { alive(); if (ok()) return true; }
    alive();
    return !!ok();
  };
  const wait = async (ms: number) => { await until(() => run.fast, ms); };
  /** turns a part of its look on or off */
  const mark = (name: "on" | "press" | "drag", is: boolean) => getPointer()?.toggleAttribute(`data-${name}`, is);
  const move = (x: number, y: number) => { const p = getPointer(); if (p) p.style.transform = `translate(${x}px, ${y}px)`; mark("on", true); };
  const goTo = async (el: HTMLElement) => {
    let b = el.getBoundingClientRect();
    const x = b.left + b.width / 2, y = b.top + b.height / 2;
    // On a phone the card or a picture that stays at the top may cover it.
    const over = document.elementsFromPoint(x, y), page = over.find((e) => !e.closest(".tour")), covered = over.some((e) => e.closest(".tour-card")) || !page || !(el.contains(page) || page.contains(el));
    if (!el.closest("header, .side") && (b.top < 60 || b.bottom > innerHeight - 10 || (isPhone() && covered))) { el.scrollIntoView({ block: "center", behavior: "smooth" }); await wait(500); b = el.getBoundingClientRect(); }
    move(b.left + Math.min(b.width * 0.6, b.width - 12), b.top + b.height * 0.6);
    await wait(650);
  };
  const find = async (sel: string, ms = 6000) => { await until(() => seen(sel), ms); return seen(sel); };
  return {
    wait, find, phone: isPhone,
    async press(sel, ms) {
      const el = await find(sel, ms);
      if (!el) return;
      await goTo(el);
      mark("press", true);
      await wait(120);
      mark("press", false);
      seen(sel)?.click();
      await wait(280);
    },
    async type(sel, text) {
      const el = (await find(sel)) as HTMLInputElement | undefined;
      if (!el) return;
      await goTo(el);
      for (let n = run.fast ? text.length : 1; n <= text.length; n++) { write(el, text.slice(0, n)); await wait(55); if (run.fast) n = Math.max(n, text.length - 1); }
      await wait(350);
    },
    async slide(sel, to, ms = 1300) {
      const el = (await find(sel)) as HTMLInputElement | undefined;
      if (!el) return;
      await goTo(el);
      const from = Number(el.value), min = Number(el.min), max = Number(el.max);
      for (const t0 = performance.now(); ;) {
        const k = run.fast || calm() ? 1 : Math.min(1, (performance.now() - t0) / ms), v = from + (to - from) * ease(k), b = el.getBoundingClientRect();
        write(el, String(Math.round(v)));
        mark("drag", true);
        move(b.left + ((v - min) / (max - min)) * b.width, b.top + b.height / 2);
        if (k === 1) break;
        await frame();
        alive();
      }
      mark("drag", false);
      await wait(300);
    },
    async light(to, ms = 1700) {
      const lamp = (window as unknown as { __light: { get: () => number; set: (v: number) => void } }).__light, from = lamp.get();
      for (const t0 = performance.now(); ;) {
        const k = run.fast || calm() ? 1 : Math.min(1, (performance.now() - t0) / ms);
        lamp.set(from + (to - from) * ease(k));
        if (k === 1) break;
        await frame();
        alive();
      }
      await wait(300);
    },
  };
}

/** The dark sheet with rounded holes in it. */
const sheet = (W: number, H: number, holes: Box[], r: number) =>
  `M0 0H${W}V${H}H0Z${holes.map(({ x, y, w, h }) => { const c = Math.min(r, w / 2, h / 2); return `M${x + c} ${y}h${w - 2 * c}a${c} ${c} 0 0 1 ${c} ${c}v${h - 2 * c}a${c} ${c} 0 0 1 ${-c} ${c}h${2 * c - w}a${c} ${c} 0 0 1 ${-c} ${-c}v${2 * c - h}a${c} ${c} 0 0 1 ${c} ${-c}z`; }).join("")}`;

const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** Two lit parts that overlap: the first one is on top, so the other gives way. */
function apart(boxes: Box[]) {
  const out: Box[] = [];
  for (let b of boxes) {
    for (const a of out) {
      if (!overlap(a, b)) continue;
      const down = Math.max(b.y, a.y + a.h + 4), right = Math.max(b.x, a.x + a.w + 4);
      const cuts = [{ ...b, y: down, h: b.y + b.h - down }, { ...b, h: a.y - 4 - b.y }, { ...b, x: right, w: b.x + b.w - right }, { ...b, w: a.x - 4 - b.x }];
      b = cuts.reduce((m, c) => (Math.max(0, c.w) * Math.max(0, c.h) > Math.max(0, m.w) * Math.max(0, m.h) ? c : m));
    }
    if (b.w > 8 && b.h > 8) out.push(b);
  }
  return out;
}

/** The spot for the text card: next to a lit part, covering as little of it as possible. */
function spot(holes: Box[], w: number, h: number, step?: Step | null): Box {
  const W = document.documentElement.clientWidth, H = innerHeight;
  const inside = (x: number, y: number): Box => ({ x: Math.max(EDGE, Math.min(W - w - EDGE, x)), y: Math.max(EDGE, Math.min(H - h - EDGE, y)), w, h });
  if (!holes.length) return inside((W - w) / 2, (H - h) / 2);
  if (isPhone()) return inside((W - w) / 2, step?.high ? 0 : H);
  if (step?.corner) return inside(step.corner[1] === "l" ? 0 : W, step.corner[0] === "t" ? 0 : H);
  const tries = [
    ...holes.flatMap((b) => [inside(b.x + b.w + GAP, b.y), inside(b.x - w - GAP, b.y), inside(b.x, b.y + b.h + GAP), inside(b.x, b.y - h - GAP), inside(b.x + b.w + GAP, b.y + b.h - h), inside(b.x - w - GAP, b.y + b.h - h)]),
    inside(W, H), inside(0, H), inside(W, 0), inside(0, 0),
  ];
  const cost = (c: Box) => holes.reduce((s, b) => s + overlap(c, b), 0) + Math.min(...holes.map((b) => Math.hypot(c.x + w / 2 - b.x - b.w / 2, c.y + h / 2 - b.y - b.h / 2))) * 2;
  return tries.reduce((best, c) => (cost(c) < cost(best) - 1 ? c : best));
}

export function Tour({ lang }: { lang: Lang }) {
  const router = useRouter();
  const [view, setView] = useState<View>(null);
  const [short, setShort] = useState(false);
  const steps = short ? PLAN.steps.filter((s) => s.short) : PLAN.steps;
  const run = useRef<Run>({ live: false, fast: false, done: Promise.resolve() });
  const before = useRef<number | null>(null), turning = useRef(false);
  const dark = useRef<SVGPathElement>(null), ring = useRef<SVGPathElement>(null), card = useRef<HTMLDivElement>(null), pointer = useRef<HTMLDivElement>(null), next = useRef<HTMLButtonElement>(null);
  const say = (s: Say) => s[lang];

  const lamp = () => (window as unknown as { __light: { get: () => number; set: (v: number, save?: boolean) => void } }).__light;
  const remember = () => { try { localStorage.setItem(SEEN, "1"); } catch { /* the browser does not allow it */ } };

  /** Goes to step i: travels to its page, lights up its parts, then shows how they work. */
  const show = useCallback((i: number, list = steps) => {
    const s = list[i], me: Run = { live: true, fast: false, done: Promise.resolve() };
    run.current.live = false;
    run.current = me;
    const go = async () => {
      const h = handsFor(me, () => pointer.current), hide = () => pointer.current?.removeAttribute("data-on");
      if (path() !== s.at || s.setup) {
        setView({ kind: "travel" });
        await h.wait(250);
        if (path() !== s.at) {
          await (typeof s.via === "string" ? h.press(s.via, 1500) : s.via?.(h));
          for (let n = 0; n < 240 && path() !== s.at; n++) { if (n === (s.via ? 90 : 0)) router.push(`/${lang}${s.at === "/" ? "" : s.at}`); await h.wait(16); await frame(); }
        }
        await s.setup?.(h);
      }
      const top = () => (isPhone() && s.under ? seen(s.under)?.offsetHeight ?? 0 : 72);
      const parts = (isPhone() && s.phone) || s.show, main = await h.find(parts[parts.length - 1]);
      hide();
      if (main) await bring(main, top());
      if (!me.live) return;
      setView({ kind: "step", i, busy: !!s.play });
      if (!s.play) return;
      await h.wait(1300);
      await s.play(h);
      // The pointer may have scrolled away to press something: come back to the result.
      const result = seen(parts[parts.length - 1]);
      if (result) await bring(result, top());
      hide();
      setView({ kind: "step", i, busy: false });
    };
    me.done = go().catch((e) => { if (!(e instanceof Left)) throw e; });
  }, [steps, router, lang]);

  const start = useCallback((isShort: boolean) => {
    before.current = lamp().get();
    setShort(isShort);
    show(0, isShort ? PLAN.steps.filter((s) => s.short) : PLAN.steps);
  }, [show]);

  const stop = useCallback((then: View = null) => {
    run.current.live = false;
    pointer.current?.removeAttribute("data-on");
    if (before.current !== null) { lamp().set(before.current); before.current = null; }
    remember();
    setView(then);
  }, []);

  const forward = async () => {
    if (view?.kind !== "step" || turning.current) return;
    turning.current = true;
    run.current.fast = true;
    await run.current.done;
    turning.current = false;
    if (!run.current.live) return;
    if (view.i + 1 < steps.length) show(view.i + 1); else stop({ kind: "end" });
  };

  // Once, when the page opens: start right away if the address asks for it, or greet a first visitor on the home page.
  const first = useRef({ start });
  first.current.start = start;
  useEffect(() => {
    const url = new URL(location.href), demo = url.searchParams.get("demo");
    let known = window.self !== window.top;
    try { known ||= !!localStorage.getItem(SEEN); } catch { known = true; }
    if (!demo && (known || path() !== "/")) return;
    const t = setTimeout(() => {
      if (!demo) return setView({ kind: "hello" });
      ["demo", "light"].forEach((k) => url.searchParams.delete(k));
      history.replaceState(history.state, "", url);
      first.current.start(demo === "short");
    }, demo ? 600 : 1100);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => () => { run.current.live = false; }, []);

  const open = view !== null, on = view?.kind === "step" ? view.i : -1;
  useEffect(() => {
    if (!open) return;
    document.documentElement.dataset.tour = "";
    const keys = (e: KeyboardEvent) => { if (e.key === "Escape") stop(); };
    addEventListener("keydown", keys);
    return () => { delete document.documentElement.dataset.tour; removeEventListener("keydown", keys); };
  }, [open, stop]);
  useEffect(() => { next.current?.focus({ preventScroll: true }); }, [on, view?.kind]);

  // Follows the lit parts on every frame, so they stay lit while the page scrolls or changes size.
  const last = useRef<Box[]>([]);
  useLayoutEffect(() => {
    if (!view) { last.current = []; return; }
    const s = view.kind === "step" ? steps[view.i] : null, parts = s ? (isPhone() && s.phone) || s.show : [];
    const from = last.current, t0 = performance.now(), radius = parseFloat(getComputedStyle(card.current ?? document.body).getPropertyValue("--tour-r")) || 8;
    let id = 0, placed = "";
    const draw = () => {
      const W = document.documentElement.clientWidth, H = innerHeight, k = calm() ? 1 : ease(Math.min(1, (performance.now() - t0) / 480));
      const goal = apart(parts.flatMap((sel) => {
        const b = seen(sel)?.getBoundingClientRect();
        if (!b) return [];
        const x = Math.max(4, b.left - 6), y = Math.max(4, b.top - 6), w = Math.min(W - 4, b.right + 6) - x, h = Math.min(H - 4, b.bottom + 6) - y;
        return w > 8 && h > 8 ? [{ x, y, w, h }] : [];
      }));
      const holes = goal.map((b, i) => { const a = from[i] ?? { x: b.x + b.w / 2, y: b.y + b.h / 2, w: 0, h: 0 }; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, w: a.w + (b.w - a.w) * k, h: a.h + (b.h - a.h) * k }; });
      last.current = holes;
      const d = sheet(W, H, holes, radius);
      dark.current?.setAttribute("d", d);
      ring.current?.setAttribute("d", d.slice(d.indexOf("Z") + 1));
      const c = card.current;
      if (c) {
        // The card moves only when something really changed, not on every pixel.
        const now = [W, H, c.offsetWidth, c.offsetHeight, ...goal.flatMap((b) => [b.x, b.y, b.w, b.h])].map((n) => Math.round(n / 24)).join();
        if (now !== placed) { placed = now; const p = spot(goal, c.offsetWidth, c.offsetHeight, s); c.style.transform = `translate(${p.x}px, ${p.y}px)`; }
      }
      id = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(id);
  }, [view?.kind, on, steps]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!view) return null;
  const s = view.kind === "step" ? steps[view.i] : null;
  const close = <button type="button" className="tour-x" aria-label={say(UI.close)} onClick={() => stop()}><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" /></svg></button>;
  return (
    <div className="tour" data-kind={view.kind}>
      <svg className="tour-dark" aria-hidden="true"><path ref={dark} fillRule="evenodd" /><path ref={ring} className="tour-ring" /></svg>
      {/* While the tour uses the page by itself, clicks do not go through. After that, the lit part works for the visitor too. */}
      {(view.kind === "travel" || (view.kind === "step" && view.busy)) && <div className="tour-block" />}
      <div className="tour-pointer" ref={pointer} aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30"><path d="M4 2.5l15.5 9-6.8 1.7-3.4 6.3z" fill="#fff" stroke="#111" strokeWidth="1.6" strokeLinejoin="round" /></svg></div>

      {view.kind !== "travel" && (
        <div className="tour-card" ref={card} key={view.kind === "step" ? "step" : view.kind} role="dialog" aria-labelledby="tour-title" aria-describedby="tour-text">
          {s && view.kind === "step" && (
            <>
              <div className="tour-top"><span>{view.i + 1} / {steps.length}</span><i style={{ transform: `scaleX(${(view.i + 1) / steps.length})` }} />{close}</div>
              <div className="tour-body" key={view.i} aria-live="polite"><h2 id="tour-title">{say(s.title)}</h2><p id="tour-text">{say(s.text)}</p></div>
              <div className="tour-act"><button type="button" ref={next} className="tour-go" onClick={forward}>{say(view.i + 1 < steps.length ? UI.next : UI.last)}</button></div>
            </>
          )}
          {view.kind === "hello" && (
            <>
              <h2 id="tour-title">{say(PLAN.hello.title)}</h2><p id="tour-text">{say(PLAN.hello.text)}</p>
              <div className="tour-act"><button type="button" ref={next} className="tour-go" onClick={() => start(false)}>{say(UI.yes)}</button><button type="button" className="tour-alt" onClick={() => stop()}>{say(UI.no)}</button></div>
              <p className="tour-note">{say(UI.hint)}</p>
            </>
          )}
          {view.kind === "end" && (
            <>
              <h2 id="tour-title">{say(UI.over)}</h2><p id="tour-text">{say(PLAN.bye)}</p>
              <div className="tour-act"><button type="button" ref={next} className="tour-go" onClick={() => stop()}>{say(UI.stay)}</button><a className="tour-alt" href={PLAN.contact[lang]} target="_blank" rel="noreferrer">{say(UI.want)}</a></div>
              <a className="tour-again" href={`/${lang}?demo=${short ? "short" : "full"}`}>{say(UI.again)}</a>
            </>
          )}
        </div>
      )}
      {view.kind === "travel" && <button type="button" className="tour-out" onClick={() => stop()}>{say(UI.close)}</button>}
    </div>
  );
}

/** Scrolls a part into view and waits until the page stands still. */
async function bring(el: HTMLElement, top: number) {
  const b = el.getBoundingClientRect(), room = innerHeight - (isPhone() ? 230 : 16);
  if (b.top < top || b.bottom > room) {
    el.style.scrollMarginTop = `${top + 12}px`;
    el.scrollIntoView({ block: isPhone() || b.height > innerHeight * 0.8 ? "start" : "center", behavior: calm() ? "instant" : "smooth" });
  }
  let still = 0, y = NaN;
  for (let n = 0; n < 110 && still < 8; n++) { await frame(); const now = el.getBoundingClientRect().top; still = Math.abs(now - y) < 0.5 ? still + 1 : 0; y = now; }
  el.style.scrollMarginTop = "";
}

/** The link in the footer. It opens the home page fresh and starts the full tour. */
export const TourLink = ({ lang, className }: { lang: Lang; className?: string }) => <a className={className} href={`/${lang}?demo=full`}>{{ en: "Take the tour", ro: "Fă turul site-ului" }[lang]}</a>;
