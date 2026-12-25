import type { Metadata } from "next";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/manrope";
import "./globals.css";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { themeInitScript } from "@/lib/theme";

export const metadata: Metadata = {
  title: "Atelier 90° — Amenajări interioare în București",
  description:
    "Amenajări interioare complete în București: zugrăveli, gresie și faianță, parchet, rigips, băi și bucătării. Proiectează-ți camera în Studio 3D și vezi costul înainte să începem.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen flex flex-col">
        <Nav />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
