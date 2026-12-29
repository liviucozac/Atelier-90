import { translator, type Lang } from "@/lib/i18n";
import { Link, Rich } from "@/components/Lang";
import Reveal from "@/components/Reveal";
import RoomArt from "@/components/RoomArt";
import { Photo, RoomAfter, RoomBefore } from "@/components/RoomPhoto";
import BeforeAfter from "@/components/BeforeAfter";
import { processSteps, projects, services } from "@/lib/site";

export default async function Home({ params }: { params: Promise<{ lang: Lang }> }) {
  const t = translator((await params).lang);
  return (
    <>
      {/* HERO */}
      <section className="mx-auto max-w-7xl px-5 md:px-8 pt-4 md:pt-7 pb-10 grid lg:grid-cols-[1fr_1.05fr] gap-6 items-center">
        <div>
          <Reveal>
            <p className="eyebrow">{t("Amenajări interioare · București & Ilfov")}</p>
          </Reveal>
          <Reveal delay={0.1}>
            <h1 className="mt-5 font-display text-5xl md:text-7xl leading-[1.03] tracking-tight">
              <Rich text={t("Interioare proiectate la *milimetru*.")} className="text-brick-ink" />
            </h1>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-6 text-lg text-muted max-w-md leading-relaxed">
              {t("Proiectăm și executăm amenajări complete pentru apartamente și case. În Studio 3D configurezi încăperea la dimensiunile reale și primești necesarul de materiale, cu tot cu cost.")}
            </p>
          </Reveal>
          <Reveal delay={0.3} className="mt-4.5 flex flex-wrap gap-3">
            <Link href="/studio" className="btn-primary group">
              {t("Deschide Studio 3D")} <span className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
            <Link href="/oferta" className="btn-ghost">{t("Cere o ofertă")}</Link>
          </Reveal>
          <Reveal delay={0.4} className="mt-5 flex flex-wrap gap-x-4 gap-y-3 text-sm text-muted">
            <span>✓ {t("Manager de proiect dedicat")}</span>
            <span>✓ {t("Deviz pe categorii de lucrări")}</span>
            <span>✓ {t("Termen fix în contract")}</span>
          </Reveal>
        </div>
        <Reveal delay={0.15}>
          <BeforeAfter
            initial={46}
            sweep
            className="aspect-[4/3] rounded-[2rem] shadow-2xl shadow-graphite/20"
            before={<Photo name="living-before" alt={t("Living înainte de renovare")} first night sizes="(min-width: 1024px) 50vw, 100vw" />}
            after={<Photo name="living-after" alt={t("Același living, după renovare")} first night sizes="(min-width: 1024px) 50vw, 100vw" />}
          />
          <p className="mt-3 text-xs text-muted text-center">{t("Glisează pentru comparație")}</p>
        </Reveal>
      </section>

      {/* STUDIO */}
      <section className="bg-night text-day relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-5 md:px-8 py-12">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">{t("Studio 3D")}</p>
            <h2 className="mt-4 font-display text-4xl md:text-5xl leading-tight">
              {t("Proiectul tău, vizualizat înainte de execuție.")}
            </h2>
            <p className="mt-5 text-day/70 text-lg">
              {t("Configurezi încăperea de la zero sau pornești de la o fotografie a spațiului existent.")}
            </p>
          </Reveal>
          <div className="mt-7 grid md:grid-cols-3 gap-5">
            {[
              { n: "1", t: "Planul încăperii", d: "Orice geometrie, inclusiv pereți curbi și colțuri la 45°. Cotele se introduc în centimetri." },
              { n: "2", t: "Finisaje și mobilier", d: "Plăci ceramice, parchet, vopsitorii și corpuri de iluminat, reprezentate la scară reală." },
              { n: "3", t: "Necesar de materiale", d: "Cantități și costuri calculate automat, cu 10% rezervă pentru pierderi la tăiere." },
            ].map((c, i) => (
              <Reveal key={c.n} delay={i * 0.1}>
                <div className="h-full rounded-2xl bg-day/5 border border-day/10 p-7 hover:bg-day/10 transition-colors">
                  <span className="font-display text-5xl text-brick-ink">{c.n}</span>
                  <h3 className="mt-4 font-display text-2xl">{t(c.t)}</h3>
                  <p className="mt-3 text-day/65 leading-relaxed">{t(c.d)}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-6 flex flex-wrap gap-3">
            <Link href="/studio" className="btn-accent">{t("Deschide Studio 3D")}</Link>
            <Link href="/studio?mod=poza" className="inline-flex items-center rounded-full border border-day/25 px-7 py-4 font-medium hover:bg-day hover:text-night transition-colors">
              {t("Pornește de la o fotografie")}
            </Link>
          </Reveal>
        </div>
      </section>

      {/* SERVICES */}
      <section className="mx-auto max-w-7xl px-5 md:px-8 py-12">
        <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <h2 className="font-display text-4xl md:text-5xl">{t("Servicii")}</h2>
          <Link href="/servicii" className="text-brick-ink font-medium hover:underline">{t("Toate serviciile")} →</Link>
        </Reveal>
        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {services.map((s, i) => (
            <Reveal key={s.slug} delay={(i % 3) * 0.08}>
              <Link href={`/servicii#${s.slug}`} className="group block h-full rounded-2xl bg-stone/60 overflow-hidden hover:bg-surface hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
                <div className="aspect-[16/9] overflow-hidden">
                  <RoomArt palette={s.p} variant={s.v} className="w-full h-full group-hover:scale-105 transition-transform duration-700" />
                </div>
                <div className="p-6">
                  <h3 className="font-display text-2xl">{t(s.t)}</h3>
                  <p className="mt-2 text-muted leading-relaxed">{t(s.short)}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* PROJECTS */}
      <section className="bg-stone/50">
        <div className="mx-auto max-w-7xl px-5 md:px-8 py-12">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="eyebrow">{t("Înainte și după")}</p>
              <h2 className="mt-3 font-display text-4xl md:text-5xl">{t("Proiecte")}</h2>
            </div>
            <Link href="/proiecte" className="text-brick-ink font-medium hover:underline">{t("Toate proiectele")} →</Link>
          </Reveal>
          <div className="mt-6 grid md:grid-cols-3 gap-6">
            {projects.filter((p) => p.photo !== "living").slice(0, 3).map((p, i) => (
              <Reveal key={p.t} delay={i * 0.08}>
                <BeforeAfter
                  className="aspect-[4/3] rounded-2xl"
                  before={<RoomBefore room={p} alt={t("Înainte")} />}
                  after={<RoomAfter room={p} alt={t("După")} />}
                />
                <h3 className="mt-4 font-display text-2xl">{t(p.t)} · {p.area}</h3>
                <p className="text-sm text-muted">{p.size} · {t(p.days)}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* PROCESS */}
      <section className="mx-auto max-w-7xl px-5 md:px-8 py-12">
        <Reveal>
          <h2 className="font-display text-4xl md:text-5xl">{t("Etapele proiectului")}</h2>
        </Reveal>
        <div className="mt-6 grid md:grid-cols-4 gap-4">
          {processSteps.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.08}>
              <div className="border-t border-graphite/15 pt-6">
                <span className="font-display text-6xl text-graphite/15">{s.n}</span>
                <h3 className="mt-2 font-display text-2xl">{t(s.t)}</h3>
                <p className="mt-3 text-muted leading-relaxed">{t(s.d)}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-5 md:px-8">
        <Reveal className="rounded-[2rem] bg-brick text-white p-10 md:p-16 grid md:grid-cols-[1.4fr_1fr] gap-4 items-center">
          <div>
            <h2 className="font-display text-4xl md:text-5xl leading-tight">{t("Discutăm proiectul tău?")}</h2>
            <p className="mt-4 text-white/80 text-lg">{t("Estimarea pentru manoperă este disponibilă online. Devizul final se stabilește după vizita tehnică.")}</p>
          </div>
          <div className="flex flex-wrap md:justify-end gap-3">
            <Link href="/oferta" className="rounded-full bg-night text-day px-7 py-4 font-medium hover:bg-day hover:text-night transition-colors">{t("Estimează costul")}</Link>
            <Link href="/contact" className="rounded-full border border-white/40 px-7 py-4 font-medium hover:bg-surface hover:text-graphite transition-colors">{t("Contact")}</Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
