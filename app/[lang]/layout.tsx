import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/manrope";
import "../globals.css";
import { LangProvider } from "@/components/Lang";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { isLang, LANGS, translator } from "@/lib/i18n";
import { LIGHT_SCRIPT } from "@/lib/light";

type Props = { params: Promise<{ lang: string }>; children: React.ReactNode };

export const dynamicParams = false;
export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));

export async function generateMetadata({ params }: Omit<Props, "children">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = translator(lang);
  return {
    title: t("Atelier 90° — Amenajări interioare în București"),
    description: t("Amenajări interioare complete în București: zugrăveli, gresie și faianță, parchet, rigips, băi și bucătării. Proiectează-ți camera în Studio 3D și vezi costul înainte să începem."),
  };
}

export default async function RootLayout({ params, children }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LIGHT_SCRIPT }} />
      </head>
      <body className="min-h-screen flex flex-col">
        <LangProvider lang={lang}>
          <Nav />
          <main className="flex-1">{children}</main>
          <Footer />
        </LangProvider>
      </body>
    </html>
  );
}
