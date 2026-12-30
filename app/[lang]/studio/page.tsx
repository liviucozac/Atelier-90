"use client";

import { useT } from "@/components/Lang";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import RoomBuilder from "@/components/studio/RoomBuilder";
import PhotoMode from "@/components/studio/PhotoMode";
import { restoreRoom } from "@/lib/store";

type Mode = "build" | "photo";

export default function Studio() {
  const t = useT();
  const [mode, setMode] = useState<Mode>("build");
  useEffect(() => {
    restoreRoom();
    if (new URLSearchParams(window.location.search).get("mod") === "poza") setMode("photo");
  }, []);

  return (
    <div className="mx-auto max-w-[1400px] px-4 md:px-8 pt-6 md:pt-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <p className="eyebrow">{t("Studio 3D")}</p>
          <h1 className="mt-3 font-display text-4xl md:text-6xl leading-tight">{t("Configurator de interior")}</h1>
        </motion.div>

        <div id="studio-modes" className="flex rounded-full bg-surface p-1.5 shadow-lg shadow-ink/5 self-start md:self-auto">
          {([
            ["build", "Construiește camera", "Construiește"],
            ["photo", "Pornește de la o poză ✦ AI", "Din poză ✦ AI"],
          ] as [Mode, string, string][]).map(([k, l, short]) => (
            <button key={k} onClick={() => setMode(k)} className={`relative rounded-full px-5 py-2.5 text-sm font-medium ${mode === k ? "text-cream" : "text-ink/70"}`}>
              {mode === k && <motion.span layoutId="mode-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
              <span className="relative whitespace-nowrap"><span className="hidden sm:inline">{t(l)}</span><span className="sm:hidden">{t(short)}</span></span>
            </button>
          ))}
        </div>
      </div>

      {/* both modes stay mounted, so switching never loses the room or the photo */}
      <div className="mt-4">
        <motion.div animate={mode === "build" ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }} transition={{ duration: 0.35 }} className={mode === "build" ? "" : "hidden"}>
          <RoomBuilder active={mode === "build"} />
        </motion.div>
        <motion.div animate={mode === "photo" ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }} transition={{ duration: 0.35 }} className={mode === "photo" ? "" : "hidden"}>
          <PhotoMode onOpen3D={() => setMode("build")} />
        </motion.div>
      </div>
    </div>
  );
}
