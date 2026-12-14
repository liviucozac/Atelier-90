import Link from "next/link";
import Reveal from "@/components/Reveal";
import RoomArt from "@/components/RoomArt";
import { services } from "@/lib/site";

export const metadata = { title: "Servicii — Sorin Radu Amenajări interioare" };

export default function Servicii() {
  return (
    <div className="mx-auto max-w-7xl px-5 md:px-8 pt-10 md:pt-16">
      <Reveal>
        <p className="eyebrow">Servicii</p>
        <h1 className="mt-4 font-display text-5xl md:text-7xl max-w-4xl leading-[1.04]">
          De la un perete proaspăt vopsit la un apartament <em className="text-brick">la cheie</em>.
        </h1>
      </Reveal>

      <div className="mt-20 space-y-24">
        {services.map((s, i) => (
          <section id={s.slug} key={s.slug} className={`scroll-mt-28 grid md:grid-cols-2 gap-10 md:gap-16 items-center ${i % 2 ? "md:[&>*:first-child]:order-2" : ""}`}>
            <Reveal>
              <div className="rounded-[2rem] overflow-hidden aspect-[4/3] shadow-xl shadow-graphite/10">
                <RoomArt palette={s.p} variant={s.v} className="w-full h-full hover:scale-105 transition-transform duration-700" />
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <span className="font-display text-brick text-2xl">0{i + 1}</span>
              <h2 className="mt-3 font-display text-3xl md:text-4xl">{s.t}</h2>
              <p className="mt-5 text-lg text-muted leading-relaxed">{s.d}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/oferta" className="btn-primary !py-3">Cere ofertă</Link>
                <Link href="/studio" className="btn-ghost !py-3">Vezi în Studio 3D</Link>
              </div>
            </Reveal>
          </section>
        ))}
      </div>
    </div>
  );
}
