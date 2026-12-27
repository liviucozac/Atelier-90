"use client";

import NextLink from "next/link";
import { createContext, useContext, useMemo } from "react";
import { usePathname } from "next/navigation";
import { LANG_COOKIE, LANGS, translator, type Lang } from "@/lib/i18n";
import { keepRoom } from "@/lib/store";

const LangContext = createContext<Lang>("ro");

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

/** The translator for the language in the address. */
export function useT() {
  const lang = useContext(LangContext);
  return useMemo(() => translator(lang), [lang]);
}

/** A link inside the site. It keeps the language. */
export function Link({ href, ...rest }: React.ComponentProps<typeof NextLink> & { href: string }) {
  return <NextLink href={`/${useContext(LangContext)}${href === "/" ? "" : href}`} {...rest} />;
}

/** EN / RO in the header. The room you built comes along. */
export function LangSwitch({ className = "" }: { className?: string }) {
  const lang = useContext(LangContext);
  const page = usePathname().replace(/^\/(en|ro)(?=\/|$)/, "");
  return (
    <div className={`flex rounded-full bg-stone border border-line p-0.5 text-xs font-semibold ${className}`}>
      {LANGS.map((l) =>
        l === lang ? (
          <span key={l} aria-current="true" className="grid place-items-center min-w-9 h-8 px-2 rounded-full bg-graphite text-lime">{l.toUpperCase()}</span>
        ) : (
          <a
            key={l} href={`/${l}${page}`} hrefLang={l} lang={l} aria-label={l === "en" ? "Read in English" : "Citește în română"}
            className="grid place-items-center min-w-9 h-8 px-2 rounded-full hover:text-brick-ink"
            onClick={(e) => {
              document.cookie = `${LANG_COOKIE}=${l};path=/;max-age=31536000;samesite=lax`;
              e.currentTarget.search = location.search;
              keepRoom();
            }}
          >
            {l.toUpperCase()}
          </a>
        ),
      )}
    </div>
  );
}

/** Turns *stars* into <em> or <b>. */
export function Rich({ text, as: Tag = "em", className }: { text: string; as?: "em" | "b"; className?: string }) {
  return text.split("*").map((part, i) => (i % 2 ? <Tag key={i} className={className}>{part}</Tag> : part));
}
