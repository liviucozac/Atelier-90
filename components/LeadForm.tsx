"use client";

import { useT } from "./Lang";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export async function sendLead(payload: Record<string, unknown>) {
  const r = await fetch("/api/lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  if (!r.ok) throw new Error("send failed");
}

export default function LeadForm({
  source,
  extra,
  cta,
  compact = false,
  messageLabel,
  payload,
}: {
  source: string;
  extra?: string;
  cta?: string;
  compact?: boolean;
  messageLabel?: string;
  payload?: () => Record<string, unknown>;
}) {
  const t = useT();
  const [state, setState] = useState<"idle" | "sending" | "ok" | "err">("idle");

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    setState("sending");
    try {
      await sendLead({ ...data, source, extra, ...(payload ? payload() : {}) });
      setState("ok");
    } catch {
      setState("err");
    }
  };

  return (
    <div className="relative">
      <AnimatePresence mode="wait">
        {state === "ok" ? (
          <motion.div key="ok" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="py-10 text-center">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.1 }} className="mx-auto w-14 h-14 rounded-full bg-olive text-white flex items-center justify-center text-2xl">
              ✓
            </motion.div>
            <p className="mt-5 font-display text-2xl">{t("Mulțumim!")}</p>
            <p className="mt-1 text-muted text-sm">{t("Te sunăm în cel mult o zi lucrătoare.")}</p>
            {/* portfolio concept: be honest once someone actually tries to hire the fictional company */}
            <p className="mt-4 mx-auto max-w-xs rounded-xl bg-lime px-4 py-3 text-xs text-muted">
              {t("Atelier 90° este un proiect concept, iar mesajul nu a fost trimis nicăieri. Vrei un site ca acesta?")}{" "}
              <a href="mailto:liviu.dev.cozac@proton.me" className="text-brick-ink underline">{t("Scrie-i lui LCDev")}</a>.
            </p>
            <button onClick={() => setState("idle")} className="mt-4 text-sm underline">{t("Trimite altă cerere")}</button>
          </motion.div>
        ) : (
          <motion.form key="f" exit={{ opacity: 0 }} onSubmit={submit} className={`${compact ? "mt-5 space-y-3" : "space-y-5"}`}>
            <div className={compact ? "grid grid-cols-2 gap-3" : "space-y-5"}>
              <label className="block">
                <span className="text-sm font-medium">{t("Nume")}</span>
                <input required name="nume" className="field" />
              </label>
              <label className="block">
                <span className="text-sm font-medium">{t("Telefon")}</span>
                <input required name="telefon" type="tel" className="field" />
              </label>
            </div>
            {!compact && (
              <label className="block">
                <span className="text-sm font-medium">{t("Email (opțional)")}</span>
                <input name="email" type="email" className="field" />
              </label>
            )}
            <label className="block">
              <span className="text-sm font-medium">{messageLabel ?? t("Detalii despre proiect")}</span>
              <textarea name="mesaj" rows={compact ? 2 : 4} className="field resize-none" placeholder={t("Ex.: baie de 6 m², placări noi, cabină de duș în locul căzii")} />
            </label>
            <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} disabled={state === "sending"} className="btn-primary w-full disabled:opacity-60">
              {state === "sending" ? t("Se trimite…") : (cta ?? t("Trimite"))}
            </motion.button>
            {state === "err" && <p className="text-sm text-brick-ink font-semibold">{t("Nu s-a putut trimite. Sună-ne direct.")}</p>}
            <p className="text-[11px] text-muted">{t("Folosim datele doar ca să te contactăm pentru această cerere.")}</p>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
