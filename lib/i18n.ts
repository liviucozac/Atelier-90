import { EN } from "./en";

export const LANGS = ["en", "ro"] as const;
export type Lang = (typeof LANGS)[number];
export const isLang = (v: unknown): v is Lang => LANGS.includes(v as Lang);

/** Remembers the language a visitor picked, or came with from the portfolio (?lang=en). */
export const LANG_COOKIE = "atelier90-lang";

export type Vars = Record<string, string | number>;
export type T = ((text: string, vars?: Vars) => string) & { lang: Lang };

/** The Romanian text is the key. Anything not in en.ts stays as it is: names, sizes, codes. */
function english(text: string): string {
  if (text in EN) return EN[text];
  const wall = text.match(/^Perete (\d+)( \(curb\))?$/);
  if (wall) return `Wall ${wall[1]}${wall[2] ? " (curved)" : ""}`;
  // 1.450 lei → 1,450 lei and 28,5 m² → 28.5 m²
  if (/^[\d.,]+ (lei|m²|m)$/.test(text)) return text.replace(/[.,]/g, (c) => (c === "." ? "," : "."));
  return text;
}

/** t("Bună, {name}", { name }): values in {} are filled in, and translated too when we know them. */
export function translator(lang: Lang): T {
  const t = (text: string, vars?: Vars) => {
    let out = lang === "en" ? english(text) : text;
    for (const [k, v] of Object.entries(vars ?? {})) out = out.replaceAll(`{${k}}`, typeof v === "string" ? t(v) : String(v));
    return out;
  };
  return Object.assign(t, { lang });
}
