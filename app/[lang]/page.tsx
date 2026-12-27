import { translator, type Lang } from "@/lib/i18n";
import { Link, Rich } from "@/components/Lang";
import Reveal from "@/components/Reveal";
import RoomArt, { palettes } from "@/components/RoomArt";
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
              <Rich text={t("Vezi camera *terminată* înainte să începem.")} className="text-brick-ink" />
            </h1>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-6 text-lg text-muted max-w-md leading-relaxed">
              {t("Desenează-ți camera în 3D, alege faianța, parchetul și culorile — și vezi pe loc cât material îți trebuie și cât costă. Apoi o facem reală.")}
            </p>
          </Reveal>
          <Reveal delay={0.3} className="mt-4.5 flex flex-wrap gap-3">
            <Link href="/studio" className="btn-primary group">
              {t("Deschide Studio 3D")} <span className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
            <Link href="/oferta" className="btn-ghost">{t("Cere o ofertă")}</Link>
          </Reveal>
          <Reveal delay={0.4} className="mt-5 flex flex-wrap gap-x-4 gap-y-3 text-sm text-muted">
            <span>✓ {t("Un singur om de contact")}</span>
            <span>✓ {t("Ofertă detaliată, pe camera ta")}</span>
            <span>✓ {t("Grafic de lucru clar")}</span>
          </Reveal>
        </div>
        <Reveal delay={0.15}>
          <BeforeAfter
            initial={55}
            className="aspect-[4/3] rounded-[2rem] shadow-2xl shadow-graphite/20"
            before={<RoomArt worn variant="living" className="w-full h-full" />}
            after={<RoomArt palette={palettes.warm} variant="living" className="w-full h-full" />}
          />
          <p className="mt-3 text-xs text-muted text-center">{t("Trage de mâner ←")} →</p>
        </Reveal>
      </section>

      {/* STUDIO */}
      <section className="bg-night text-day relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-5 md:px-8 py-12">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">{t("Studio 3D · gratuit")}</p>
            <h2 className="mt-4 font-display text-4xl md:text-5xl leading-tight">
              {t("Ca în The Sims. Doar că mobila chiar ajunge.")}
            </h2>
            <p className="mt-5 text-day/70 text-lg">
              {t("Construiește camera de la zero sau pornește de la o poză. Tu alegi, noi construim.")}
            </p>
          </Reveal>
          <div className="mt-7 grid md:grid-cols-3 gap-5">
            {[
              { n: "1", t: "Desenează camera", d: "Orice formă: colțuri la 45°, pereți curbi, forme în L. Dimensiuni reale, în cm." },
              { n: "2", t: "Alege finisajele", d: "Faianță, gresie, parchet, culori — la scară reală. Lampa pe tavan, tabloul pe perete." },
              { n: "3", t: "Vezi costul", d: "Calculatorul numără plăcile, pachetele de parchet și litrii de vopsea, plus 10% pentru tăieturi." },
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
            <Link href="/studio" className="btn-accent">{t("Încearcă Studio 3D")}</Link>
            <Link href="/studio?mod=poza" className="inline-flex items-center rounded-full border border-day/25 px-7 py-4 font-medium hover:bg-day hover:text-night transition-colors">
              {t("Golește o cameră din poză, cu AI")}
            </Link>
          </Reveal>
        </div>
      </section>

      {/* SERVICES */}
      <section className="mx-auto max-w-7xl px-5 md:px-8 py-12">
        <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <h2 className="font-display text-4xl md:text-5xl">{t("Ce facem")}</h2>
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
              <p className="eyebrow">{t("Înainte & după")}</p>
              <h2 className="mt-3 font-display text-4xl md:text-5xl">{t("Lucrări recente")}</h2>
            </div>
            <Link href="/proiecte" className="text-brick-ink font-medium hover:underline">{t("Toate proiectele")} →</Link>
          </Reveal>
          <div className="mt-6 grid md:grid-cols-3 gap-6">
            {projects.slice(0, 3).map((p, i) => (
              <Reveal key={p.t} delay={i * 0.08}>
                <BeforeAfter
                  className="aspect-[4/3] rounded-2xl"
                  before={<RoomArt worn variant={p.v} className="w-full h-full" />}
                  after={<RoomArt palette={p.p} variant={p.v} className="w-full h-full" />}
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
          <h2 className="font-display text-4xl md:text-5xl">{t("Cum lucrăm")}</h2>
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
            <h2 className="font-display text-4xl md:text-5xl leading-tight">{t("Ai o cameră care cere o schimbare?")}</h2>
            <p className="mt-4 text-white/80 text-lg">{t("Spune-ne ce vrei să faci. Primești un interval de preț pe loc și o ofertă detaliată după.")}</p>
          </div>
          <div className="flex flex-wrap md:justify-end gap-3">
            <Link href="/oferta" className="rounded-full bg-night text-day px-7 py-4 font-medium hover:bg-day hover:text-night transition-colors">{t("Calculează oferta")}</Link>
            <Link href="/contact" className="rounded-full border border-white/40 px-7 py-4 font-medium hover:bg-surface hover:text-graphite transition-colors">{t("Contact")}</Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
