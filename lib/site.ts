// Site content. Everything here is placeholder copy written for the demo —
// validate services, areas, durations and promises with Sorin before going live.

import type { RoomPalette, RoomVariant } from "@/components/RoomArt";
import { palettes } from "@/components/RoomArt";

export const services = [
  {
    slug: "la-cheie",
    t: "Amenajări complete la cheie",
    short: "Preluăm tot apartamentul, de la demolări la curățenia finală.",
    d: "Un singur om de contact pentru tot: planificare, demolări, instalații prin parteneri autorizați, finisaje, montaj. Primești un grafic pe săptămâni și știi în fiecare zi ce se lucrează.",
    p: palettes.warm,
    v: "living" as RoomVariant,
  },
  {
    slug: "zugraveli",
    t: "Zugrăveli & vopsitorii",
    short: "Glet, șlefuit, lavabil — pereți drepți, culori curate.",
    d: "Pregătim corect suprafața (reparații, glet, amorsă) și apoi vopsim. Alegi culoarea direct în Studio 3D, pe camera ta.",
    p: palettes.sage,
    v: "bedroom" as RoomVariant,
  },
  {
    slug: "gresie-faianta",
    t: "Gresie & faianță",
    short: "Băi, bucătării, holuri — rosturi drepte, colțuri curate.",
    d: "Montăm plăci de orice format, de la mozaic la 120×60. În Studio 3D vezi plăcile la dimensiunea reală și câte cutii îți trebuie.",
    p: palettes.stone,
    v: "bath" as RoomVariant,
  },
  {
    slug: "parchet",
    t: "Parchet & pardoseli",
    short: "Parchet laminat, triplustratificat, SPC, șapă.",
    d: "Nivelăm, montăm și finisăm cu plinte asortate. Calculatorul din Studio îți spune câți m² și câte pachete.",
    p: palettes.blush,
    v: "living" as RoomVariant,
  },
  {
    slug: "rigips",
    t: "Rigips & tavane false",
    short: "Pereți despărțitori, nișe, tavane cu spoturi și bandă LED.",
    d: "Schimbăm forma camerei fără zidărie: pereți noi, nișe pentru TV, tavane casetate sau cu iluminat ascuns.",
    p: palettes.night,
    v: "library" as RoomVariant,
  },
  {
    slug: "bai-bucatarii",
    t: "Băi & bucătării",
    short: "Cele mai complicate camere, făcute de la zero.",
    d: "Coordonăm instalațiile, hidroizolația, faianța, obiectele sanitare și mobilierul. Totul pe un singur grafic.",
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
};

export const projects: Project[] = [
  { t: "Baie completă", area: "Drumul Taberei", kind: "Baie", size: "6 m²", days: "12 zile", works: ["Faianță 30×60", "Gresie 60×60", "Hidroizolație"], p: palettes.stone, v: "bath" },
  { t: "Living open-space", area: "Militari", kind: "Living", size: "28 m²", days: "16 zile", works: ["Parchet stejar", "Tavan fals cu LED", "Zugrăveli"], p: palettes.warm, v: "living" },
  { t: "Bucătărie nouă", area: "Titan", kind: "Bucătărie", size: "9 m²", days: "10 zile", works: ["Faianță metro", "Gresie", "Instalații"], p: palettes.sage, v: "kitchen" },
  { t: "Dormitor matrimonial", area: "Berceni", kind: "Dormitor", size: "14 m²", days: "6 zile", works: ["Glet & lavabil", "Parchet", "Plinte"], p: palettes.blush, v: "bedroom" },
  { t: "Apartament 2 camere", area: "Pipera", kind: "La cheie", size: "54 m²", days: "38 zile", works: ["La cheie", "Rigips", "Toate finisajele"], p: palettes.night, v: "library" },
  { t: "Bucătărie & hol", area: "Crângași", kind: "Bucătărie", size: "15 m²", days: "11 zile", works: ["Gresie hol", "Faianță", "Vopsitorie"], p: palettes.mustard, v: "kitchen" },
];

export const processSteps = [
  { n: "01", t: "Desenezi camera", d: "În Studio 3D sau la telefon cu noi. Dimensiuni, finisaje, mobilier." },
  { n: "02", t: "Primești oferta", d: "Pe baza camerei tale: materiale, cantități, manoperă, termen." },
  { n: "03", t: "Lucrăm după grafic", d: "Știi în fiecare zi ce se face. Poze cu progresul, pe WhatsApp." },
  { n: "04", t: "Predăm curat", d: "Verificăm împreună fiecare detaliu. Curățenie inclusă." },
];
