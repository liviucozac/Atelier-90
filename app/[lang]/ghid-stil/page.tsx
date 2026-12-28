import { Rich } from "@/components/Lang";
import { translator, type Lang } from "@/lib/i18n";
import Logo, { LogoMark } from "@/components/brand/Logo";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }) {
  return { title: `${translator((await params).lang)("Ghid de stil")} | Atelier 90°` };
}

const colors = [
  ["lime", "#F2EEE6", "Var", "Fundal pagină"],
  ["stone", "#E4DCCF", "Piatră", "Carduri, secțiuni"],
  ["graphite", "#1F1E1C", "Grafit", "Text, secțiuni închise"],
  ["muted", "#6E675D", "Gri cald", "Text secundar"],
  ["brick", "#B4562F", "Cărămidă", "Accent, CTA"],
  ["olive", "#6E7656", "Măslin", "Accent secundar"],
  ["ochre", "#D9A441", "Ocru", "Evidențieri"],
  ["line", "#D6CDBF", "Linie", "Borduri"],
];

export default async function StyleGuide({ params }: { params: Promise<{ lang: Lang }> }) {
  const t = translator((await params).lang);
  return (
    <div className="mx-auto max-w-6xl px-5 md:px-8 pt-5 pb-5 space-y-10">
      <header>
        <p className="eyebrow">{t("Ghid de stil")}</p>
        <h1 className="mt-4 font-display text-5xl md:text-7xl leading-[1.04]">
          <Rich text={t("Identitatea *Atelier 90°*")} className="text-brick-ink" />
        </h1>
        <p className="mt-5 text-lg text-muted max-w-2xl">
          {t("Logo, culori, fonturi și componente. Versiunea text: STYLE.md în proiect.")}
        </p>
      </header>

      <section>
        <h2 className="font-display text-3xl">{t("Logo")}</h2>
        <div className="mt-6 grid md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-surface p-10 flex items-center justify-center"><Logo /></div>
          <div className="rounded-2xl bg-graphite p-10 flex items-center justify-center"><Logo light /></div>
          <div className="rounded-2xl bg-stone p-10 flex items-center justify-center gap-6 text-graphite">
            <LogoMark className="w-20 h-20" />
            <LogoMark className="w-10 h-10" />
            <LogoMark className="w-6 h-6" />
          </div>
        </div>
        <p className="mt-4 text-sm text-muted max-w-2xl">
          {t("O cameră văzută de sus, ca pe un plan: patru pereți, o ușă deschisă și unghiul drept care dă numele atelierului. Arcul ușii, în cărămiziu, e singurul punct de culoare.")}
        </p>
      </section>

      <section>
        <h2 className="font-display text-3xl">{t("Culori")}</h2>
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          {colors.map(([token, hex, name, use]) => (
            <div key={token} className="rounded-2xl overflow-hidden bg-surface shadow-sm">
              <div className="h-24 border-b border-line" style={{ background: hex }} />
              <div className="p-4 text-sm">
                <p className="font-medium">{t(name)} <span className="text-muted">· {token}</span></p>
                <p className="text-muted uppercase tabular-nums">{hex}</p>
                <p className="text-muted mt-1">{t(use)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-3xl">{t("Tipografie")}</h2>
        <div className="mt-6 grid md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-surface p-8">
            <p className="eyebrow">{t("Fraunces · titluri")}</p>
            <p className="mt-4 font-display text-6xl leading-none">{t("Aa Ăă Țț")}</p>
            <p className="mt-4 font-display text-3xl"><Rich text={t("Vezi camera *terminată*.")} className="text-brick-ink" /></p>
          </div>
          <div className="rounded-2xl bg-surface p-8">
            <p className="eyebrow">{t("Manrope · text & interfață")}</p>
            <p className="mt-4 text-6xl leading-none font-semibold">{t("Aa Șș 123")}</p>
            <p className="mt-4 text-lg text-muted">
              {t("Proiectare și execuție de amenajări interioare, cu deviz pe categorii de lucrări și termen fix în contract.")}
            </p>
          </div>
        </div>
      </section>

      <section>
        <h2 className="font-display text-3xl">{t("Componente")}</h2>
        <div className="mt-6 rounded-2xl bg-surface p-8 space-y-6">
          <div className="flex flex-wrap gap-3">
            <button className="btn-primary">{t("Buton principal")}</button>
            <button className="btn-accent">{t("Buton accent")}</button>
            <button className="btn-ghost">{t("Buton contur")}</button>
          </div>
          <label className="block max-w-sm">
            <span className="text-sm font-medium">{t("Câmp formular")}</span>
            <input className="field" placeholder={t("Ex: baie 6 m²")} />
          </label>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-ochre/20 text-graphite px-3 py-1 text-xs">{t("Badge ocru")}</span>
            <span className="rounded-full bg-olive text-white px-3 py-1 text-xs">{t("Finalizat")}</span>
            <span className="rounded-full bg-brick/10 text-brick-ink px-3 py-1 text-xs">{t("În lucru")}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
