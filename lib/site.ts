// Site content. Everything here is placeholder copy written for the demo —
// portfolio concept: Atelier 90° is a fictional company.

import type { RoomPalette, RoomVariant } from "@/components/RoomArt";
import { palettes } from "@/components/RoomArt";

export const services = [
  {
    slug: "la-cheie",
    t: "Amenajări complete la cheie",
    short: "Proiectare, execuție și coordonare, până la recepție.",
    d: "Coordonăm întregul proiect: demolări, instalații executate de parteneri autorizați, finisaje și montaj de mobilier. Un manager de proiect răspunde de buget, termen și calitate.",
    p: palettes.warm,
    v: "living" as RoomVariant,
  },
  {
    slug: "zugraveli",
    t: "Zugrăveli și vopsitorii",
    short: "Pregătirea suprafețelor, glet, vopsitorii lavabile și decorative.",
    d: "Suprafețele sunt rectificate, gletuite și amorsate înainte de aplicarea vopselei. Nuanțele se verifică în Studio 3D, în lumina de zi și de seară.",
    p: palettes.sage,
    v: "bedroom" as RoomVariant,
  },
  {
    slug: "gresie-faianta",
    t: "Placări ceramice",
    short: "Gresie, faianță și plăci de format mare, cu plan de montaj.",
    d: "Montăm de la mozaic la plăci de 120×60 cm, după un plan care reduce tăieturile vizibile. Îmbinările la colț se execută la 45°.",
    p: palettes.stone,
    v: "bath" as RoomVariant,
  },
  {
    slug: "parchet",
    t: "Pardoseli",
    short: "Parchet triplustratificat, laminat și SPC, pe suport nivelat.",
    d: "Verificăm umiditatea și planeitatea șapei, nivelăm unde este cazul și montăm parchetul flotant sau lipit, cu plinte și profile de trecere.",
    p: palettes.blush,
    v: "living" as RoomVariant,
  },
  {
    slug: "rigips",
    t: "Compartimentări și tavane",
    short: "Pereți din gips-carton, nișe și tavane cu iluminat integrat.",
    d: "Pereți despărțitori cu izolație fonică, nișe, mascări și tavane suspendate, cu spoturi sau bandă LED ascunsă.",
    p: palettes.night,
    v: "library" as RoomVariant,
  },
  {
    slug: "bai-bucatarii",
    t: "Băi și bucătării",
    short: "Instalații, hidroizolație, placări și mobilier la comandă.",
    d: "Refacem instalațiile, aplicăm hidroizolație în două straturi și montăm placările, obiectele sanitare și mobilierul la comandă, pe un singur grafic de lucrări.",
    p: palettes.mustard,
    v: "kitchen" as RoomVariant,
  },
];

export type Project = {
  t: string;
  area: string;
  kind: "Baie" | "Bucătărie" | "Living" | "Dormitor" | "La cheie";
  size: string;
  days: string;
  works: string[];
  p: RoomPalette;
  v: RoomVariant;
  /** public/photos/<photo>-before.webp and -after.webp */
  photo?: string;
  /** there are also -night.webp versions, for the light lever */
  night?: boolean;
};

export const projects: Project[] = [
  { t: "Baie", area: "Drumul Taberei", kind: "Baie", size: "6 m²", days: "12 zile", works: ["Faianță 30×60", "Gresie 60×60", "Hidroizolație"], p: palettes.stone, v: "bath", photo: "bath", night: true },
  { t: "Living", area: "Militari", kind: "Living", size: "28 m²", days: "16 zile", works: ["Parchet stejar, spic", "Scafă cu LED", "Bibliotecă la comandă"], p: palettes.warm, v: "living", photo: "living", night: true },
  { t: "Bucătărie", area: "Titan", kind: "Bucătărie", size: "9 m²", days: "10 zile", works: ["Faianță metro", "Gresie", "Instalații"], p: palettes.sage, v: "kitchen", photo: "kitchen", night: true },
  { t: "Dormitor matrimonial", area: "Berceni", kind: "Dormitor", size: "14 m²", days: "6 zile", works: ["Glet și lavabil", "Parchet", "Plinte"], p: palettes.blush, v: "bedroom", photo: "bedroom", night: true },
  { t: "Apartament 2 camere", area: "Pipera", kind: "La cheie", size: "54 m²", days: "38 zile", works: ["La cheie", "Rigips", "Toate finisajele"], p: palettes.night, v: "library", photo: "pipera", night: true },
  { t: "Bucătărie și hol", area: "Crângași", kind: "Bucătărie", size: "15 m²", days: "11 zile", works: ["Gresie hol", "Faianță", "Vopsitorie"], p: palettes.mustard, v: "kitchen", photo: "hallway", night: true },
];

export const processSteps = [
  { n: "01", t: "Vizită tehnică", d: "Măsurători, evaluarea suprafețelor și a instalațiilor existente." },
  { n: "02", t: "Proiect și deviz", d: "Plan 3D, specificația materialelor, manoperă și termen de execuție." },
  { n: "03", t: "Execuție", d: "Grafic de lucrări pe săptămâni și raport foto după fiecare etapă." },
  { n: "04", t: "Recepție", d: "Verificare pe listă de control, curățenie generală și garanție scrisă." },
];
