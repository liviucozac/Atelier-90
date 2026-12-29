import { translator, type Lang } from "@/lib/i18n";
import { Link, Rich } from "@/components/Lang";
import Reveal from "@/components/Reveal";
import { ServicePhoto } from "@/components/RoomPhoto";
import { services } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }) {
  return { title: `${translator((await params).lang)("Servicii")} | Atelier 90°` };
}

export default async function Servicii({ params }: { params: Promise<{ lang: Lang }> }) {
  const t = translator((await params).lang);
  return (
    <div className="mx-auto max-w-7xl px-5 md:px-8 pt-5 md:pt-8">
      <Reveal>
        <p className="eyebrow">{t("Servicii")}</p>
        <h1 className="mt-4 font-display text-5xl md:text-7xl max-w-4xl leading-[1.04]">
          <Rich text={t("Servicii de amenajare, de la finisaje la proiecte *la cheie*.")} className="text-brick-ink" />
        </h1>
      </Reveal>

      <div className="mt-10 space-y-12">
        {services.map((s, i) => (
          <section id={s.slug} key={s.slug} className={`scroll-mt-28 grid md:grid-cols-2 gap-5 md:gap-8 items-center ${i % 2 ? "md:[&>*:first-child]:order-2" : ""}`}>
            <Reveal>
              <div className="rounded-[2rem] overflow-hidden aspect-[4/3] shadow-xl shadow-graphite/10">
                <ServicePhoto slug={s.slug} sizes="(min-width: 1024px) 50vw, 100vw" className="hover:scale-105 transition-transform duration-700" />
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <span className="font-display text-brick-ink text-2xl">0{i + 1}</span>
              <h2 className="mt-3 font-display text-3xl md:text-4xl">{t(s.t)}</h2>
              <p className="mt-5 text-lg text-muted leading-relaxed">{t(s.d)}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/oferta" className="btn-primary !py-3">{t("Cere ofertă")}</Link>
                <Link href="/studio" className="btn-ghost !py-3">{t("Vezi în Studio 3D")}</Link>
              </div>
            </Reveal>
          </section>
        ))}
      </div>
    </div>
  );
}
