"use client";

// "Descarcă PDF": a one-file summary of the customer's room — picture, dimensions, finishes,
// objects, cost estimate and the full history of what they changed. Built in the browser with
// pdfmake (Roboto, so Romanian diacritics work). Loaded only when the button is pressed.

import { useRoom, wallFinish, colorName, type LogEntry } from "./store";
import { buildRoom, wallLength } from "./shapes";
import { getProduct } from "./catalog";
import { materials as baseMaterials, groutColors } from "./materials";
import { computeCost, lei as leiRo, m2 as m2Ro } from "./cost";
import { translator, type Lang } from "./i18n";

const BRICK = "#b4562f";
const GRAPHITE = "#1f1e1c";
const MUTED = "#6e675d";
const LIME = "#f2eee6";

const LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<path d="M29 55 H9 V9 H55 V55 H52" fill="none" stroke="${GRAPHITE}" stroke-width="3.4" stroke-linecap="square"/>
<line x1="52" y1="55" x2="52" y2="32" stroke="${GRAPHITE}" stroke-width="2.4" stroke-linecap="round"/>
<path d="M52 32 A23 23 0 0 0 29 55" fill="none" stroke="${BRICK}" stroke-width="2.2" stroke-linecap="round"/>
<text x="28" y="32" text-anchor="middle" font-size="15" font-weight="bold" fill="${GRAPHITE}">90°</text></svg>`;

const SHAPES: Record<string, string> = { rect: "Dreptunghi", L: "Formă L", chamfer: "Colț la 45°", rounded: "Colț rotunjit", custom: "Formă proprie" };

const time = (at: number, locale: string) => new Date(at).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });

/** JPEG of the 3D view (null if the 3D canvas isn't rendered yet). */
export function get3dShot(width = 1200): string | null {
  const canvas = document.querySelector<HTMLCanvasElement>("#studio-3d canvas");
  if (!canvas || canvas.width < 10) return null;
  const c = document.createElement("canvas");
  c.width = width;
  c.height = Math.round((canvas.height / canvas.width) * width);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#e9e2d6";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(canvas, 0, 0, c.width, c.height);
  // the 3D room was never opened: one flat colour, so leave the picture out
  const px = ctx.getImageData(0, 0, c.width, c.height).data;
  let flat = true;
  for (let i = 0; flat && i < px.length; i += 4 * 997) flat = Math.abs(px[i] - px[0]) + Math.abs(px[i + 1] - px[1]) + Math.abs(px[i + 2] - px[2]) < 6;
  if (flat) return null;
  return c.toDataURL("image/jpeg", 0.85);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function downloadRoomReport(shot3d: string | null, lang: Lang) {
  const t = translator(lang);
  const locale = lang === "ro" ? "ro-RO" : "en-GB";
  const lei = (n: number) => t(leiRo(n));
  const m2 = (n: number) => t(m2Ro(n));
  const metres = (n: number) => t(`${n.toFixed(2).replace(".", ",")} m`);
  const s = useRoom.getState();
  const mats = [...baseMaterials, ...s.customMaterials];
  const { walls } = buildRoom(s.dims);
  const finishOf = (id: string) => wallFinish(s, id);
  const cost = computeCost(s.dims, finishOf, s.floor, mats, t);
  const photo = s.photoReport ? await s.photoReport().catch(() => null) : null;
  const matName = (id: string) => t(mats.find((m) => m.id === id)?.name ?? id);
  const today = new Date().toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });

  const h2 = (text: string) => ({ text: t(text), style: "h2", margin: [0, 18, 0, 8], headlineLevel: 1 });
  const layout = {
    hLineWidth: (i: number) => (i === 0 ? 0 : 0.5),
    vLineWidth: () => 0,
    hLineColor: () => "#d6cdbf",
    paddingTop: () => 5,
    paddingBottom: () => 5,
  };
  const head = (cols: string[]) => cols.map((c) => ({ text: t(c), style: "th" }));

  const content: any[] = [
    { text: t("Proiectul camerei tale"), style: "h1" },
    { text: `${t("Realizat în Studio 3D")} · ${today}`, color: MUTED, margin: [0, 2, 0, 14] },
  ];

  if (shot3d) content.push({ image: shot3d, width: 515, margin: [0, 0, 0, 4] }, { text: t("Camera ta în 3D"), style: "caption" });

  if (photo) {
    content.push(h2("Din fotografie"), {
      columns: [
        { stack: [{ image: photo.before, width: 250 }, { text: t("Înainte"), style: "caption" }] },
        { stack: [{ image: photo.after, width: 250 }, { text: t("După"), style: "caption" }] },
      ],
      columnGap: 15,
    });
  }

  // room
  content.push(h2("Camera"), {
    table: {
      widths: ["*", "*", "*", "*"],
      body: [
        head(["Formă", "Suprafață podea", "Înălțime", "Perimetru"]),
        [t(SHAPES[s.dims.shape]), m2(cost.floorArea), `${s.dims.height} cm`, metres(cost.perimeter)],
      ],
    },
    layout,
  });

  // finishes
  content.push(h2("Finisaje"), {
    table: {
      headerRows: 1,
      widths: [110, 14, "*", "*"],
      body: [
        head(["Perete", "", "Vopsea", "Faianță"]),
        ...walls.map((w) => {
          const f = finishOf(w.id);
          return [
            `${t(w.name)} · ${metres(wallLength(w) / 100)}`,
            { text: "", fillColor: f.paint },
            t(colorName(f.paint)),
            f.tile ? t("{tile}, până la {h} cm", { tile: matName(f.tile.id), h: f.tile.height }) : { text: "—", color: MUTED },
          ];
        }),
      ],
    },
    layout,
  });
  content.push({
    margin: [0, 6, 0, 0],
    text: [
      { text: `${t("Pardoseală")}: `, bold: true },
      matName(s.floor) + "   ",
      { text: `${t("Rost")}: `, bold: true },
      t(groutColors.find((g) => g.hex === s.grout)?.name ?? s.grout),
    ],
  });

  // objects
  content.push(h2("Obiecte în cameră"));
  if (s.items.length) {
    content.push({
      table: {
        headerRows: 1,
        widths: [16, "*", 90, 60, 60],
        body: [
          head(["#", "Produs", "Dimensiuni (cm)", "Unde", "Preț"]),
          ...s.items.map((it, i) => {
            const p = getProduct(it.type);
            const where = it.mount === "wall" ? t("perete, la {h} cm", { h: Math.round(it.y - p.h / 2) }) : it.mount === "ceiling" ? t("tavan") : t("podea");
            return [String(i + 1), t(p.name), `${p.w}×${p.d}×${p.h}`, where, t(p.price ?? "—")];
          }),
        ],
      },
      layout,
    });
  } else content.push({ text: t("Niciun obiect adăugat."), color: MUTED });

  // cost
  content.push(h2("Cost estimativ materiale"), {
    table: {
      headerRows: 1,
      widths: ["*", 60, 120, 70],
      body: [
        head(["Material", "Suprafață", "Cantitate", "Cost"]),
        ...cost.lines.map((l) => [
          { text: [l.label, { text: `\n${l.detail}`, color: MUTED, fontSize: 8 }] },
          m2(l.area),
          `${l.qty}${l.waste ? `\n${t("(+10% tăieturi)")}` : ""}`,
          { text: lei(l.cost), alignment: "right" },
        ]),
        [{ text: t("Total materiale"), bold: true, colSpan: 3 }, "", "", { text: lei(cost.materials), bold: true, alignment: "right" }],
        [{ text: t("Manoperă (estimare)"), colSpan: 3 }, "", "", { text: `${lei(cost.labour.min)} – ${lei(cost.labour.max)}`, alignment: "right" }],
      ],
    },
    layout,
  });

  // history
  content.push(h2("Ce ai schimbat"));
  const log: LogEntry[] = s.log.length ? s.log : [{ t: Date.now(), key: "x", text: "Nicio modificare încă." }];
  content.push({
    table: {
      widths: [34, "*"],
      body: log.map((e) => [{ text: time(e.t, locale), color: MUTED, fontSize: 8 }, t(e.text, e.vars)]),
    },
    layout: { ...layout, hLineWidth: () => 0, paddingTop: () => 2, paddingBottom: () => 2 },
  });

  content.push({
    margin: [0, 22, 0, 0],
    table: {
      widths: ["*"],
      body: [[{
        fillColor: LIME,
        margin: [10, 8, 10, 8],
        stack: [
          { text: t("Execuția proiectului"), bold: true, fontSize: 12 },
          { text: t("Proiectul poate fi trimis din Studio 3D, împreună cu solicitarea de deviz."), margin: [0, 3, 0, 0] },
          { text: t("Estimare orientativă: nu scade ușile și ferestrele, nu include TVA. Culorile de pe ecran pot diferi de cele reale."), color: MUTED, fontSize: 8, margin: [0, 6, 0, 0] },
        ],
      }]],
    },
    layout: "noBorders",
  });

  const doc: any = {
    pageSize: "A4",
    pageMargins: [40, 70, 40, 50],
    info: { title: `${t("Proiectul camerei tale")} — Atelier 90°`, author: `Atelier 90° · ${t("Amenajări interioare")}` },
    header: () => ({
      margin: [40, 24, 40, 0],
      columns: [
        { svg: LOGO, width: 30 },
        { stack: [{ text: "Atelier 90°", fontSize: 14, bold: true }, { text: t("Amenajări interioare").toLocaleUpperCase(locale), fontSize: 7, color: MUTED, characterSpacing: 1.5 }], margin: [8, 2, 0, 0] },
        { text: today, alignment: "right", color: MUTED, fontSize: 9, margin: [0, 8, 0, 0] },
      ],
    }),
    footer: (page: number, pages: number) => ({
      margin: [40, 10, 40, 0],
      columns: [
        { text: `Atelier 90° · ${t("Studio 3D")}`, color: MUTED, fontSize: 8 },
        { text: `${page} / ${pages}`, alignment: "right", color: MUTED, fontSize: 8 },
      ],
    }),
    content,
    // never leave a section title alone at the bottom of a page
    pageBreakBefore: (node: any) => node.headlineLevel === 1 && node.startPosition?.top > 690,
    defaultStyle: { font: "Roboto", fontSize: 10, color: GRAPHITE, lineHeight: 1.2 },
    styles: {
      h1: { fontSize: 24, bold: true },
      h2: { fontSize: 13, bold: true, color: BRICK },
      th: { bold: true, fontSize: 8, color: MUTED },
      caption: { fontSize: 8, color: MUTED, alignment: "center", margin: [0, 2, 0, 0] },
    },
  };

  const pdfMakeMod: any = await import("pdfmake/build/pdfmake");
  const vfsMod: any = await import("pdfmake/build/vfs_fonts");
  const pdfMake = pdfMakeMod.default ?? pdfMakeMod;
  pdfMake.addVirtualFileSystem(vfsMod.default ?? vfsMod);
  pdfMake.addFonts({
    Roboto: { normal: "Roboto-Regular.ttf", bold: "Roboto-Medium.ttf", italics: "Roboto-Italic.ttf", bolditalics: "Roboto-MediumItalic.ttf" },
  });
  await pdfMake.createPdf(doc).download(lang === "ro" ? "Camera-mea-Atelier-90.pdf" : "My-room-Atelier-90.pdf");
}
