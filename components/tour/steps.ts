// The tour of Atelier 90°. How a step works: types.ts.
import type { Hands, Plan } from "./types";

const ROOM = "#studio-3d", PANEL = "#studio-panel";
const tab = (n: number) => `${PANEL} > div:first-child button:nth-child(${n})`;
const wa = (text: string) => `https://wa.me/40725402422?text=${encodeURIComponent(text)}`;
/** The Studio, with the room builder on. On a phone the way in is the button on the home page. */
const studio = async (h: Hands) => { await h.press('main a[href$="/studio"]'); await h.find(ROOM, 9000); };

export const PLAN: Plan = {
  id: "atelier90",
  oneColumn: 1023,
  hello: {
    title: { en: "Welcome to Atelier 90°", ro: "Bine ai venit la Atelier 90°" },
    text: { en: "This is a concept for an interior renovation company, where customers build their own room in 3D. Shall I show you how it works? It takes about two minutes.", ro: "E un concept pentru o firmă de amenajări interioare, unde clienții își construiesc singuri camera în 3D. Îți arăt cum funcționează? Durează cam două minute." },
  },
  bye: { en: "Draw your own living room, paint it, furnish it and see the bill. The company is invented, so nothing gets ordered.", ro: "Desenează-ți livingul, vopsește-l, mobilează-l și vezi cât costă. Firma e inventată, deci nu se comandă nimic." },
  contact: { en: wa("Hi Liviu! I saw the Atelier 90° concept and I’d like something similar for my company."), ro: wa("Bună, Liviu! Am văzut conceptul Atelier 90° și vreau ceva asemănător pentru firma mea.") },
  steps: [
    {
      at: "/", show: ["#compare"],
      title: { en: "Before and after, in one picture", ro: "Înainte și după, în aceeași poză" },
      text: { en: "Visitors drag the handle over real rooms the company has finished. Every project on the site has one.", ro: "Vizitatorii trag de mâner peste camerele terminate de firmă. Fiecare proiect de pe site are așa ceva." },
      play: async (h) => { await h.slide("#compare input", 8, 1500); await h.slide("#compare input", 92, 1900); await h.slide("#compare input", 46, 900); },
    },
    {
      at: "/studio", short: true, via: studio, show: [ROOM, PANEL], phone: [PANEL, ROOM], corner: "tl",
      title: { en: "Your room, in real centimetres", ro: "Camera ta, în centimetri reali" },
      text: { en: "Customers pick a shape or draw their own, then set the sizes. Drag the room to turn it around.", ro: "Clienții aleg o formă sau și-o desenează, apoi pun dimensiunile. Trage de cameră ca să o rotești." },
      setup: async (h) => { await h.find(`${ROOM} canvas, ${ROOM} [data-no3d]`, 9000); },
      play: async (h) => { await h.slide(`${PANEL} input[type="range"]`, 620, 1700); },
    },
    {
      at: "/studio", short: true, show: [ROOM, PANEL], phone: [PANEL, ROOM], corner: "tl",
      title: { en: "Paint, tiles and floors", ro: "Vopsea, faianță și pardoseală" },
      text: { en: "Every finish has its real size and price. A tap on a single wall changes only that wall, and a photo of a tile from the shop works too.", ro: "Fiecare finisaj are mărimea și prețul lui real. Atingi un singur perete și se schimbă doar acela. Merge și cu poza unei plăcuțe din magazin." },
      setup: async (h) => { await h.press(tab(2)); },
      play: async (h) => { await h.press(`${PANEL} button[data-paint="#3f5a46"]`); await h.wait(1100); await h.press(`${PANEL} button[data-finish="parchet-nuc"]`); },
    },
    {
      at: "/studio", show: [ROOM, PANEL], phone: [PANEL, ROOM], corner: "tl",
      title: { en: "Furniture at the right size", ro: "Mobilă la mărimea potrivită" },
      text: { en: "Add a piece and drag it anywhere. It keeps its real size, so you see at once whether it fits. Each one can be turned, painted or removed.", ro: "Adaugi o piesă și o tragi oriunde. Își păstrează mărimea reală, deci vezi imediat dacă încape. Pe fiecare o poți roti, vopsi sau scoate." },
      setup: async (h) => { await h.press(tab(3)); },
      play: async (h) => { await h.press(`${PANEL} button[data-add]`); },
    },
    {
      at: "/studio", short: true, show: [PANEL],
      title: { en: "The bill writes itself", ro: "Devizul se scrie singur" },
      text: { en: "Square metres, boxes of parquet, litres of paint and labour, counted again after every change. The customer can save it as a PDF or send the whole room to the company.", ro: "Metri pătrați, cutii de parchet, litri de vopsea și manoperă, recalculate la fiecare schimbare. Clientul le salvează în PDF sau trimite firmei toată camera." },
      setup: async (h) => { await h.press(tab(4)); },
    },
    {
      at: "/studio", short: true, show: [".lever", ROOM],
      title: { en: "A lever for the light", ro: "O manetă pentru lumină" },
      text: { en: "Pull it to night and the lamps in the room turn on. The photos on the site do the same.", ro: "O tragi spre noapte și se aprind lămpile din cameră. La fel și în pozele de pe site." },
      play: async (h) => { await h.light(0, 2600); await h.wait(1500); await h.light(1, 1800); },
    },
    {
      at: "/studio", show: ["#studio-photo"], corner: "br",
      title: { en: "Or start from a photo", ro: "Sau pornești de la o poză" },
      text: { en: "Take a picture of the room as it is. One press empties it, another furnishes it in the style you choose, and the handle compares the two.", ro: "Faci o poză camerei, așa cum e. O apăsare o golește, alta o mobilează în stilul ales, iar mânerul le compară." },
      setup: async (h) => { await h.press("#studio-modes button:nth-child(2)"); await h.find("#studio-photo"); },
      play: async (h) => { await h.press("#studio-photo [data-empty]"); await h.wait(2600); await h.slide("#studio-photo [data-compare]", 20, 1100); await h.slide("#studio-photo [data-compare]", 85, 1300); },
    },
    {
      at: "/oferta", via: async (h) => { if (!h.phone()) await h.press('header a[href$="/oferta"]'); }, show: ["#quote-total", "#quote-works"], phone: ["#quote-works"],
      title: { en: "An estimate without a phone call", ro: "O estimare fără telefon" },
      text: { en: "Tick the works, set the surface, and the labour cost is there. Then one form asks for the full quote.", ro: "Bifezi lucrările, pui suprafața și ai costul manoperei. Apoi, un singur formular cere devizul complet." },
      play: async (h) => { await h.press("#quote-works > div:nth-child(2) button"); await h.wait(500); await h.slide("#quote-works > div:nth-child(2) input", 38); },
    },
  ],
};
