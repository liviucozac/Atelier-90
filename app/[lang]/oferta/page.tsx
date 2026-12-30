"use client";

import { useMemo, useState } from "react";
import { Link, useT } from "@/components/Lang";
import { motion, AnimatePresence } from "framer-motion";
import Reveal from "@/components/Reveal";
import LeadForm from "@/components/LeadForm";

// Labour-only price ranges (lei). Placeholder values — a real client sets them in the admin panel.
const works = [
  { id: "zugraveli", t: "Zugrăveli (glet + lavabil)", unit: "m² perete", min: 30, max: 45, def: 40 },
  { id: "faianta", t: "Montaj faianță", unit: "m²", min: 95, max: 140, def: 12 },
  { id: "gresie", t: "Montaj gresie", unit: "m²", min: 90, max: 130, def: 10 },
  { id: "parchet", t: "Montaj parchet", unit: "m²", min: 35, max: 60, def: 20 },
  { id: "rigips", t: "Rigips / tavan fals", unit: "m²", min: 110, max: 170, def: 15 },
  { id: "baie", t: "Baie completă la cheie", unit: "m² pardoseală", min: 1800, max: 2800, def: 5 },
];

const fmt = (n: number) => Math.round(n / 10) * 10;
const lei = (n: number) => fmt(n).toLocaleString("ro-RO") + " lei";

export default function Oferta() {
  const t = useT();
  const [sel, setSel] = useState<Record<string, number>>({ zugraveli: 40, parchet: 20 });

  const total = useMemo(() => {
    let a = 0, b = 0;
    for (const w of works) if (sel[w.id] != null) { a += w.min * sel[w.id]; b += w.max * sel[w.id]; }
    return { a, b };
  }, [sel]);

  const toggle = (id: string, def: number) =>
    setSel((s) => {
      const n = { ...s };
      if (n[id] != null) delete n[id];
      else n[id] = def;
      return n;
    });

  const summary = works
    .filter((w) => sel[w.id] != null)
    .map((w) => `${w.t}: ${sel[w.id]} ${w.unit}`)
    .join("\n");

  return (
    <div className="mx-auto max-w-7xl px-5 md:px-8 pt-5 md:pt-8">
      <Reveal>
        <p className="eyebrow">{t("Ofertă")}</p>
        <h1 className="mt-4 font-display text-5xl md:text-7xl leading-[1.04] max-w-3xl">{t("Estimare de cost")}</h1>
        <p className="mt-5 text-lg text-muted max-w-xl">
          {t("Selectează lucrările și suprafețele. Estimarea acoperă manopera; devizul complet se întocmește după vizita tehnică.")}
        </p>
      </Reveal>

      <div className="mt-6 grid lg:grid-cols-[1.3fr_1fr] gap-4 items-start">
        <div id="quote-works" className="space-y-3">
          {works.map((w, i) => {
            const on = sel[w.id] != null;
            return (
              <Reveal key={w.id} delay={i * 0.04}>
                <div className={`rounded-2xl border-2 p-5 transition-all ${on ? "border-brick bg-surface shadow-lg shadow-graphite/5" : "border-transparent bg-stone/60"}`}>
                  <button onClick={() => toggle(w.id, w.def)} className="w-full flex items-center gap-4 text-left">
                    <span className={`w-6 h-6 rounded-md border-2 flex items-center justify-center text-sm ${on ? "bg-brick border-brick text-white" : "border-graphite/25"}`}>
                      {on && "✓"}
                    </span>
                    <span className="flex-1">
                      <span className="block font-medium">{t(w.t)}</span>
                      <span className="block text-xs text-muted">{w.min}–{w.max} lei / {t(w.unit)}</span>
                    </span>
                  </button>
                  <AnimatePresence>
                    {on && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                        <div className="pt-4 flex items-center gap-4">
                          <input
                            type="range"
                            min={1}
                            max={w.id === "baie" ? 15 : 150}
                            value={sel[w.id]}
                            onChange={(e) => setSel((s) => ({ ...s, [w.id]: +e.target.value }))}
                            className="flex-1"
                          />
                          <span className="w-28 text-right tabular-nums text-sm">{sel[w.id]} {t(w.unit)}</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Reveal>
            );
          })}
          <p className="text-sm text-muted pt-2">
            {t("Nu ai suprafețele exacte?")}{" "}
            <Link href="/studio" className="text-brick-ink underline">{t("Introdu planul în Studio 3D")}</Link> {t("și se calculează automat.")}
          </p>
        </div>

        <div className="lg:sticky lg:top-28 space-y-5">
          <div id="quote-total" className="rounded-[2rem] bg-night text-day p-8 ring-1 ring-line">
            <p className="text-xs uppercase tracking-[0.2em] text-day/50">{t("Estimare manoperă")}</p>
            <motion.p key={`${total.a}-${total.b}`} initial={{ opacity: 0.4, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 font-display text-4xl md:text-5xl leading-tight">
              {total.b === 0 ? "—" : `${t(lei(total.a))} – ${t(lei(total.b))}`}
            </motion.p>
            <p className="mt-4 text-sm text-day/60">{t("Valoare orientativă, fără materiale și TVA. Costul final depinde de starea suprafețelor existente.")}</p>
          </div>
          <div className="rounded-[2rem] bg-surface p-8 shadow-xl shadow-graphite/5">
            <h2 className="font-display text-2xl">{t("Solicită devizul complet")}</h2>
            <LeadForm source="Calculator ofertă" extra={summary} cta={t("Trimite cererea")} compact />
          </div>
        </div>
      </div>
    </div>
  );
}
