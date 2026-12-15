"use client";

import { useCallback, useEffect, useState } from "react";

const KEY = "sr-theme";

/** Runs in <head> before the page paints, so there's no light→dark flash. */
export const themeInitScript = `(function(){try{var t=localStorage.getItem("${KEY}");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;if(d)document.documentElement.classList.add("dark")}catch(e){}})()`;

const isDark = () => typeof document !== "undefined" && document.documentElement.classList.contains("dark");

/** Current theme + toggle. Every component using it re-renders when the theme changes. */
export function useTheme() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(isDark());
    const obs = new MutationObserver(() => setDark(isDark()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  const toggle = useCallback(() => {
    const next = !isDark();
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(KEY, next ? "dark" : "light");
    } catch {}
  }, []);

  return { dark, toggle };
}
