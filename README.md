# Atelier 90° — Amenajări interioare · portfolio concept by LCDev

**Atelier 90° is a fictional company.** This is a concept project for the LCDev portfolio, showing a renovation
company website with a Sims-like 3D room planner, cost calculator, PDF export and AI photo tools.

Next.js 15 · TypeScript · Tailwind v4 · Framer Motion · React Three Fiber · Zustand · pdfmake · Gemini (optional)

## Run
```bash
npm install
npm run dev            # http://localhost:3000
```

## Languages
Romanian at `/ro`, English at `/en`. `/` picks: `?lang=` in the link first, then the visitor's last choice, then the device language.
The texts are in Romanian in the code, and `lib/en.ts` holds the English for each one. A new text needs a line there;
without it, the English page shows the Romanian.

## Light
The lever in the header goes from night to day (`lib/light.ts`, `components/Lever.tsx`), and the 3D room follows it.

## Pages
`/` · `/servicii` · `/proiecte` (before/after) · `/studio` (3D room builder + photo mode, `?mod=poza`) · `/oferta` (price estimator) · `/contact` (visit booking) · `/ghid-stil` (style guide, also `STYLE.md`)

## Studio 3D
- Draw any room from scratch (2D plan editor) or use presets; real dimensions in cm
- Paint per wall, faianță up to any height, floor tiles / parquet, grout, custom tile from a photo
- 20 objects: floor, wall (TV, mirror, frames…) and ceiling (lamps) placement, drag/rotate/recolour
- Cost tab: areas, boxes/packs (+10%), paint litres, materials + labour; change history; PDF download
- Photo mode: AI empty / remove marked objects / furnish by style / place a product — needs `GEMINI_API_KEY`;
  without it the demo room uses pre-made results

## Concept notes
- No real contact data: the footer says it's a concept; forms only log on the server and, after submit, tell the
  visitor it's a demo and how to reach LCDev.
- Projects, prices and durations are invented.
