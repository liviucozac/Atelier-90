"use client";

import { useT } from "@/components/Lang";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Reveal from "@/components/Reveal";
import LeadForm from "@/components/LeadForm";

const SLOTS = ["09:00", "12:00", "16:00"];
// fixed public holidays in Romania
const HOLIDAYS = ["1.1", "2.1", "6.1", "7.1", "24.1", "1.5", "1.6", "15.8", "30.11", "1.12", "25.12", "26.12"];
const DAYS = ["Dum", "Lun", "Mar", "Mie", "Joi", "Vin", "Sâm"];

export default function Contact() {
  const t = useT();
  // the page is built in advance, so the dates are worked out in the visitor's browser
  const [days, setDays] = useState<Date[]>([]);
  useEffect(() => {
    const out: Date[] = [];
    const d = new Date();
    while (out.length < 6) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() !== 0 && !HOLIDAYS.includes(`${d.getDate()}.${d.getMonth() + 1}`)) out.push(new Date(d));
    }
    setDays(out);
  }, []);
  const [day, setDay] = useState(0);
  const [slot, setSlot] = useState<string | null>(null);
  const chosen = slot && days[day] ? t("{day} {date}, ora {hour}", { day: DAYS[days[day].getDay()], date: `${days[day].getDate()}.${days[day].getMonth() + 1}`, hour: slot }) : "";

  return (
    <div className="mx-auto max-w-7xl px-5 md:px-8 pt-5 md:pt-8 grid lg:grid-cols-2 gap-7">
      <Reveal>
        <p className="eyebrow">{t("Contact")}</p>
        <h1 className="mt-4 font-display text-5xl md:text-7xl leading-[1.04]">{t("Hai să vedem camera împreună.")}</h1>
        <p className="mt-6 text-lg text-muted max-w-md">
          {t("Programează o vizită de evaluare sau lasă-ne un mesaj. Dacă ai desenat deja camera în Studio 3D, trimite-o de acolo — pornim de la ea.")}
        </p>
        <div className="mt-5 space-y-2 text-lg">
          <p>{t("București & Ilfov")}</p>
          <p className="text-muted">{t("Luni–Sâmbătă, 08:00–18:00")}</p>
          <p className="text-muted">{t("Răspundem în cel mult o zi lucrătoare.")}</p>
        </div>
      </Reveal>

      <Reveal delay={0.1}>
        <div className="rounded-[2rem] bg-surface p-7 md:p-10 shadow-xl shadow-graphite/5">
          <h2 className="font-display text-2xl">{t("Programează o vizită")}</h2>
          <div className="mt-5 grid grid-cols-6 gap-2">
            {!days.length && Array.from({ length: 6 }, (_, i) => <span key={i} className="h-[4.1rem] rounded-xl bg-lime/60" />)}
            {days.map((d, i) => (
              <button
                key={i}
                onClick={() => { setDay(i); setSlot(null); }}
                className={`relative rounded-xl py-2.5 text-center ${day === i ? "text-lime" : "bg-lime/60 hover:bg-stone"}`}
              >
                {day === i && <motion.span layoutId="day" className="absolute inset-0 rounded-xl bg-graphite" />}
                <span className="relative block text-[11px] uppercase">{t(DAYS[d.getDay()])}</span>
                <span className="relative block font-display text-xl">{d.getDate()}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {SLOTS.map((s) => (
              <button key={s} onClick={() => setSlot(s)} className={`rounded-full py-2 text-sm border-2 transition ${slot === s ? "border-brick text-brick-ink bg-brick/5" : "border-transparent bg-lime/60 hover:bg-stone"}`}>
                {s}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted h-5">{chosen && <>{t("Ai ales")}: <span className="text-graphite font-medium">{chosen}</span></>}</p>
          <div className="mt-4 border-t border-line pt-6">
            <LeadForm source="Programare vizită" extra={chosen ? `Programare: ${chosen}` : "Fără programare aleasă"} cta={chosen ? t("Confirmă programarea") : t("Trimite mesajul")} />
          </div>
        </div>
      </Reveal>
    </div>
  );
}
