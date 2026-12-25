import Logo, { LogoMark } from "@/components/brand/Logo";

export const metadata = { title: "Ghid de stil — Atelier 90°" };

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

export default function StyleGuide() {
  return (
    <div className="mx-auto max-w-6xl px-5 md:px-8 pt-5 pb-5 space-y-10">
      <header>
        <p className="eyebrow">Ghid de stil</p>
        <h1 className="mt-4 font-display text-5xl md:text-7xl leading-[1.04]">
          Identitatea <em className="text-brick">Atelier 90°</em>
        </h1>
        <p className="mt-5 text-lg text-muted max-w-2xl">
          Logo, culori, fonturi și componente. Versiunea text: <code>STYLE.md</code> în proiect.
        </p>
      </header>

      <section>
        <h2 className="font-display text-3xl">Logo</h2>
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
          O cameră văzută de sus, ca pe un plan: patru pereți, o ușă deschisă și unghiul drept care dă numele atelierului. Arcul ușii, în cărămiziu, e singurul punct de culoare.
        </p>
      </section>

      <section>
        <h2 className="font-display text-3xl">Culori</h2>
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          {colors.map(([t, hex, name, use]) => (
            <div key={t} className="rounded-2xl overflow-hidden bg-surface shadow-sm">
              <div className="h-24 border-b border-line" style={{ background: hex }} />
              <div className="p-4 text-sm">
                <p className="font-medium">{name} <span className="text-muted">· {t}</span></p>
                <p className="text-muted uppercase tabular-nums">{hex}</p>
                <p className="text-muted mt-1">{use}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-3xl">Tipografie</h2>
        <div className="mt-6 grid md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-surface p-8">
            <p className="eyebrow">Fraunces · titluri</p>
            <p className="mt-4 font-display text-6xl leading-none">Aa Ăă Țț</p>
            <p className="mt-4 font-display text-3xl">Vezi camera <em className="text-brick">terminată</em>.</p>
          </div>
          <div className="rounded-2xl bg-surface p-8">
            <p className="eyebrow">Manrope · text & interfață</p>
            <p className="mt-4 text-6xl leading-none font-semibold">Aa Șș 123</p>
            <p className="mt-4 text-lg text-muted">
              Îți spunem costul înainte să ridicăm o pensulă. Un singur om de contact, de la plan la predare.
            </p>
          </div>
        </div>
      </section>

      <section>
        <h2 className="font-display text-3xl">Componente</h2>
        <div className="mt-6 rounded-2xl bg-surface p-8 space-y-6">
          <div className="flex flex-wrap gap-3">
            <button className="btn-primary">Buton principal</button>
            <button className="btn-accent">Buton accent</button>
            <button className="btn-ghost">Buton contur</button>
          </div>
          <label className="block max-w-sm">
            <span className="text-sm font-medium">Câmp formular</span>
            <input className="field" placeholder="Ex: baie 6 m²" />
          </label>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-ochre/20 text-graphite px-3 py-1 text-xs">Badge ocru</span>
            <span className="rounded-full bg-olive text-white px-3 py-1 text-xs">Finalizat</span>
            <span className="rounded-full bg-brick/10 text-brick px-3 py-1 text-xs">În lucru</span>
          </div>
        </div>
      </section>
    </div>
  );
}
