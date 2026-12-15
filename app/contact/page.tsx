"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import Reveal from "@/components/Reveal";
import LeadForm from "@/components/LeadForm";

const SLOTS = ["09:00", "12:00", "16:00"];
const DAYS = ["Dum", "Lun", "Mar", "Mie", "Joi", "Vin", "Sâm"];

export default function Contact() {
  const days = useMemo(() => {
    const out: Date[] = [];
    const d = new Date();
    while (out.length < 6) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() !== 0) out.push(new Date(d));
    }
    return out;
  }, []);
  const [day, setDay] = useState(0);
  const [slot, setSlot] = useState<string | null>(null);
  const chosen = slot ? `${DAYS[days[day].getDay()]} ${days[day].getDate()}.${days[day].getMonth() + 1}, ora ${slot}` : "";

  return (
    <div className="mx-auto max-w-7xl px-5 md:px-8 pt-10 md:pt-16 grid lg:grid-cols-2 gap-14">
      <Reveal>
        <p className="eyebrow">Contact</p>
        <h1 className="mt-4 font-display text-5xl md:text-7xl leading-[1.04]">Hai să vedem camera împreună.</h1>
        <p className="mt-6 text-lg text-muted max-w-md">
          Programează o vizită de evaluare sau lasă-ne un mesaj. Dacă ai desenat deja camera în Studio 3D, trimite-o de acolo — pornim de la ea.
        </p>
        <div className="mt-10 space-y-2 text-lg">
          <p>contact@sorinradu.ro</p>
          <p>+40 7XX XXX XXX</p>
          <p className="text-muted">București & Ilfov · Luni–Sâmbătă, 08:00–18:00</p>
        </div>
        <a href="https://wa.me/40700000000" className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#25D366] text-white px-6 py-3 font-medium hover:brightness-95">
          Scrie-ne pe WhatsApp
        </a>
      </Reveal>

      <Reveal delay={0.1}>
        <div className="rounded-[2rem] bg-surface p-7 md:p-10 shadow-xl shadow-graphite/5">
          <h2 className="font-display text-2xl">Programează o vizită</h2>
          <div className="mt-5 grid grid-cols-6 gap-2">
            {days.map((d, i) => (
              <button
                key={i}
                onClick={() => { setDay(i); setSlot(null); }}
                className={`relative rounded-xl py-2.5 text-center ${day === i ? "text-lime" : "bg-lime/60 hover:bg-stone"}`}
              >
                {day === i && <motion.span layoutId="day" className="absolute inset-0 rounded-xl bg-graphite" />}
                <span className="relative block text-[11px] uppercase">{DAYS[d.getDay()]}</span>
                <span className="relative block font-display text-xl">{d.getDate()}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {SLOTS.map((s) => (
              <button key={s} onClick={() => setSlot(s)} className={`rounded-full py-2 text-sm border-2 transition ${slot === s ? "border-brick text-brick bg-brick/5" : "border-transparent bg-lime/60 hover:bg-stone"}`}>
                {s}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted h-5">{chosen && <>Ai ales: <span className="text-graphite font-medium">{chosen}</span></>}</p>
          <div className="mt-4 border-t border-line pt-6">
            <LeadForm source="Programare vizită" extra={chosen ? `Programare: ${chosen}` : "Fără programare aleasă"} cta={chosen ? "Confirmă programarea" : "Trimite mesajul"} />
          </div>
        </div>
      </Reveal>
    </div>
  );
}
