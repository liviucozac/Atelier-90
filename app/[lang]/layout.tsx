import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/manrope";
import "../globals.css";
import "../tour.css";
import { LangProvider } from "@/components/Lang";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { Tour } from "@/components/tour/Tour";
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
    title: t("Atelier 90°, amenajări interioare în București"),
    description: t("Proiectare și execuție de amenajări interioare în București și Ilfov. Configurezi încăperea în Studio 3D, cu finisaje la scară reală și necesar de materiale."),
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
          <Tour lang={lang} />
        </LangProvider>
      </body>
    </html>
  );
}
