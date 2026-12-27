import { NextResponse, type NextRequest } from "next/server";
import { isLang, LANG_COOKIE, type Lang } from "@/lib/i18n";

/** The first language on the visitor's device that we speak. */
function fromDevice(header: string | null): Lang {
  const wanted = (header ?? "").split(",").map((part) => {
    const [tag, q] = part.trim().split(";q=");
    return { lang: tag.slice(0, 2).toLowerCase(), q: q ? Number(q) : 1 };
  });
  return wanted.sort((a, b) => b.q - a.q).map((w) => w.lang).find(isLang) ?? "en";
}

/** Sends every address without a language to /en/… or /ro/…: ?lang= from the portfolio first, then the picked one, then the device. */
export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const asked = url.searchParams.get("lang");
  const [, first, ...rest] = url.pathname.split("/");
  if (isLang(first) && !asked) return NextResponse.next();

  const picked = request.cookies.get(LANG_COOKIE)?.value;
  const lang = isLang(asked) ? asked : isLang(first) ? first : isLang(picked) ? picked : fromDevice(request.headers.get("accept-language"));
  url.searchParams.delete("lang");
  url.pathname = `/${[lang, ...(isLang(first) ? rest : [first, ...rest])].filter(Boolean).join("/")}`;
  const response = NextResponse.redirect(url);
  if (isLang(asked)) response.cookies.set(LANG_COOKIE, asked, { maxAge: 31536000, path: "/", sameSite: "lax" });
  return response;
}

export const config = { matcher: ["/((?!api|_next|brand|.*\\..*).*)"] };
