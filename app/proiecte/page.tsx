"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import RoomArt from "@/components/RoomArt";
import BeforeAfter from "@/components/BeforeAfter";
import Reveal from "@/components/Reveal";
import { projects } from "@/lib/site";

const cats = ["Toate", "Baie", "Bucătărie", "Living", "Dormitor", "La cheie"];

export default function Proiecte() {
  const [cat, setCat] = useState("Toate");
  const list = projects.filter((p) => cat === "Toate" || p.kind === cat);

  return (
    <div className="mx-auto max-w-7xl px-5 md:px-8 pt-10 md:pt-16">
      <Reveal>
        <p className="eyebrow">Proiecte</p>
        <h1 className="mt-4 font-display text-5xl md:text-7xl">Înainte & după.</h1>
        <p className="mt-5 text-lg text-muted max-w-xl">Trage de mâner pe fiecare poză ca să vezi transformarea.</p>
      </Reveal>

      <div className="mt-10 flex flex-wrap gap-2">
        {cats.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`relative px-5 py-2.5 rounded-full text-sm font-medium transition-colors ${cat === c ? "text-lime" : "text-graphite/70 hover:text-graphite border border-graphite/15"}`}
          >
            {cat === c && <motion.span layoutId="cat-pill" className="absolute inset-0 rounded-full bg-graphite" />}
            <span className="relative">{c}</span>
          </button>
        ))}
      </div>

      <motion.div layout className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
        <AnimatePresence mode="popLayout">
          {list.map((p) => (
            <motion.article
              layout
              key={p.t + p.area}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.35 }}
            >
              <BeforeAfter
                className="aspect-[4/3] rounded-2xl"
                before={<RoomArt worn variant={p.v} className="w-full h-full" />}
                after={<RoomArt palette={p.p} variant={p.v} className="w-full h-full" />}
              />
              <div className="mt-4 flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-2xl">{p.t}</h3>
                  <p className="text-sm text-muted">{p.area} · {p.size} · {p.days}</p>
                </div>
                <span className="shrink-0 rounded-full bg-olive text-white px-3 py-1 text-xs">Finalizat</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {p.works.map((w) => (
                  <span key={w} className="rounded-full bg-stone px-2.5 py-1 text-xs">{w}</span>
                ))}
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>

      <p className="mt-14 text-xs text-muted">Ilustrațiile vor fi înlocuite cu fotografii reale din lucrări.</p>
    </div>
  );
}
