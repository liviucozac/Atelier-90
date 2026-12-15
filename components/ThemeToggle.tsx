"use client";

import { motion } from "framer-motion";
import { useTheme } from "@/lib/theme";

// Sun/moon switch. The choice is remembered; first visit follows the phone/PC setting.
export default function ThemeToggle({ className = "" }: { className?: string }) {
  const { dark, toggle } = useTheme();
  return (
    <button
      onClick={toggle}
      aria-label={dark ? "Mod luminos" : "Mod întunecat"}
      title={dark ? "Mod luminos" : "Mod întunecat"}
      className={`relative w-14 h-8 rounded-full bg-stone border border-line transition-colors ${className}`}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 500, damping: 32 }}
        className={`absolute top-1 w-6 h-6 rounded-full bg-surface shadow flex items-center justify-center text-[13px] ${dark ? "right-1" : "left-1"}`}
      >
        <motion.span key={String(dark)} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}>
          {dark ? "☾" : "☀"}
        </motion.span>
      </motion.span>
    </button>
  );
}
