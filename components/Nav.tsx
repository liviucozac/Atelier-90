"use client";

import { Link, useT } from "@/components/Lang";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import Logo from "./brand/Logo";
import { LangSwitch } from "./Lang";
import Lever from "./Lever";

const links = [
  { href: "/", label: "Acasă" },
  { href: "/servicii", label: "Servicii" },
  { href: "/proiecte", label: "Proiecte" },
  { href: "/studio", label: "Studio 3D" },
  { href: "/oferta", label: "Ofertă" },
  { href: "/contact", label: "Contact" },
];

export default function Nav() {
  const t = useT();
  const pathname = usePathname().replace(/^\/(en|ro)(?=\/|$)/, "") || "/";
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header
      className={`sticky top-0 z-50 transition-shadow duration-300 ${
        scrolled ? "bg-cream/85 backdrop-blur-md shadow-[0_1px_0_rgba(0,0,0,0.06)]" : "bg-transparent"
      }`}
    >
      <nav className="mx-auto max-w-7xl px-4 sm:px-5 md:px-8 h-16 md:h-20 flex items-center justify-between">
        <Link href="/" aria-label="Atelier 90°" className="nav-logo shrink-0">
          <Logo />
        </Link>

        <ul className="hidden lg:flex items-center gap-1">
          {links.map((l) => {
            const active = pathname === l.href;
            return (
              <li key={l.href} className="relative">
                <Link
                  href={l.href}
                  className={`relative z-10 px-3 xl:px-4 py-2 text-sm font-medium whitespace-nowrap ${
                    active ? "text-cream" : "text-ink/80 hover:text-ink"
                  }`}
                >
                  {t(l.label)}
                </Link>
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-full bg-ink"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </li>
            );
          })}
        </ul>

        <div className="hidden lg:flex items-center gap-2 ml-3">
          <Lever hint />
          <LangSwitch />
        </div>

        <div className="lg:hidden flex items-center gap-1 min-[400px]:gap-1.5">
        <Lever hint />
        <LangSwitch className="[&_[aria-current]]:max-sm:hidden" />
        <button
          aria-label={t("Meniu")}
          onClick={() => setOpen((o) => !o)}
          className="relative w-10 h-10 -mr-2 flex flex-col items-center justify-center gap-1.5"
        >
          <motion.span animate={open ? { rotate: 45, y: 4 } : { rotate: 0, y: 0 }} className="block w-6 h-0.5 bg-ink" />
          <motion.span animate={open ? { rotate: -45, y: -4 } : { rotate: 0, y: 0 }} className="block w-6 h-0.5 bg-ink" />
        </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden overflow-hidden bg-cream border-t border-ink/10 px-5"
          >
            {links.map((l, i) => (
              <motion.li
                key={l.href}
                initial={{ x: -16, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link
                  href={l.href}
                  className={`block py-4 font-display text-2xl border-b border-ink/5 ${
                    pathname === l.href ? "text-brick-ink" : ""
                  }`}
                >
                  {t(l.label)}
                </Link>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </header>
  );
}
