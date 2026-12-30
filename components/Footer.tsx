"use client";

import { Link, useT } from "@/components/Lang";
import { TourLink } from "@/components/tour/Tour";
import Logo from "./brand/Logo";

export default function Footer() {
  const t = useT();
  return (
    <footer className="bg-night text-day/75 mt-12">
      <div className="mx-auto max-w-7xl px-5 md:px-8 py-7 grid gap-5 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-5 text-sm leading-relaxed max-w-sm">
            {t("Proiectare și execuție de amenajări interioare, în București și Ilfov.")}
          </p>
        </div>
        <div className="text-sm space-y-2">
          <p className="uppercase tracking-[0.2em] text-xs text-day/45 mb-3">{t("Navigare")}</p>
          <Link href="/servicii" className="block hover:text-brick-ink transition-colors">{t("Servicii")}</Link>
          <Link href="/proiecte" className="block hover:text-brick-ink transition-colors">{t("Proiecte")}</Link>
          <Link href="/studio" className="block hover:text-brick-ink transition-colors">{t("Studio 3D")}</Link>
          <Link href="/oferta" className="block hover:text-brick-ink transition-colors">{t("Cere ofertă")}</Link>
          <Link href="/contact" className="block hover:text-brick-ink transition-colors">{t("Contact")}</Link>
        </div>
        <div className="text-sm space-y-2">
          <p className="uppercase tracking-[0.2em] text-xs text-day/45 mb-3">{t("Contact")}</p>
          <p>{t("București & Ilfov")}</p>
          <p className="text-day/50">{t("Luni–Sâmbătă, 08:00–18:00")}</p>
        </div>
      </div>
      <div className="border-t border-day/10">
        <div className="mx-auto max-w-7xl px-5 md:px-8 py-5 flex flex-col md:flex-row gap-2 justify-between text-xs text-day/45">
          <p>© {new Date().getFullYear()} {t("Atelier 90° · Amenajări interioare")}</p>
          <p>
            {t("Atelier 90° este un concept. Firma și proiectele sunt fictive.")} {t("Realizat de")} <span className="text-day/80">LCDev</span>
            {" · "}<TourLink lang={t.lang} className="text-day/80 underline underline-offset-4 hover:text-day" />
          </p>
        </div>
      </div>
    </footer>
  );
}
