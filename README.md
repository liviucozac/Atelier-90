# Sorin Radu — Amenajări Interioare (demo) · by LCDev

Next.js 15 · TypeScript · Tailwind v4 · Framer Motion · React Three Fiber · Zustand · Gemini (AI photos)

## Run
```bash
npm install
npm run dev            # http://localhost:3000
```

## Deploy (Vercel)
1. Push to GitHub → import in Vercel.
2. **Settings → Environment Variables**
   - `GEMINI_API_KEY` = your key from Google AI Studio (aistudio.google.com → Get API key). Needs billing on; a few cents per photo.
   - optional `GEMINI_IMAGE_MODEL` (default `gemini-nano-banana-2.1`)
3. Redeploy. Without the key everything works except real AI: "Golește tot" on the demo room falls back to a pre-made result.

Never put the key in the code or in a `NEXT_PUBLIC_` variable.

## Pages
| Route | What |
|---|---|
| `/` | Hero with before/after slider, Studio pitch, services, recent projects, process, CTA |
| `/servicii` | 6 services (anchors `#gresie-faianta` etc.) |
| `/proiecte` | Before/after gallery with filters |
| `/studio` | **Studio 3D** (see below). `/studio?mod=poza` opens photo mode |
| `/oferta` | Instant labour-price estimator + request form |
| `/contact` | Visit booking (day + slot) + form + WhatsApp |
| `/ghid-stil` | Live style guide (logo, colours, type, components) — also `STYLE.md` |

## Studio 3D
**Construiește camera**
- Draw any room from scratch in the 2D plan editor (corners snap to 10 cm and 45°/90°, drag corners, ＋ add corner, double-click delete, click a length to type it exactly). Presets: rectangle, L, 45° corner, rounded corner.
- Finishes at true scale: paint per wall or all, faianță up to any height per wall, floor tiles / parquet, grout colour, **your own tile from a photo** (size + price).
- 20 objects with real dimensions: floor (furniture, bath, kitchen), **ceiling** (lamps — drag across the ceiling), **wall** (TV, mirror, frames, shelf, sconce — drag onto any wall, up/down).
- **Cost** tab: floor/wall areas, boxes/packages (+10% cuts), litres of paint, materials total + labour range.
- **Trimite camera mea**: snapshot + full room summary + cost + change history → `/api/lead`.
- **⬇ PDF** (`lib/report.ts`, pdfmake, generated in the browser): 3D picture, photo before/after, room data, finishes per wall, objects, cost table and **"Ce ai schimbat"** — every change the customer made (added, removed, painted, tiled, AI edits), in order. The same history is visible in the Cost tab.

**Pornește de la o poză**
- Upload a photo → ✦ *Golește tot* (AI removes furniture) · 🖌 *Doar ce marchez* (brush over objects) · free text prompt · undo · before/after compare.
- ✦ *Mobilează camera*: room type (living, dormitor, bucătărie, baie, birou) + style (Modern, Scandinav, Clasic, Industrial, Japandi, Boho) + optional wishes → AI furnishes the empty room. Painted wall colours are kept.
- 📍 *Pune un obiect anume*: tap a spot on the photo, pick a catalogue object or upload a product photo (+ name and size) → AI places that object there.
- Local AI testing without Google: `GEMINI_API_BASE` can point to a mock server (testing only).
- Mark walls on the photo and repaint them (multiply blend keeps shadows), then continue in 3D.

## Plug in the real stuff
- **Leads** (`app/api/lead/route.ts`): now logs to console → save to Firestore + email/WhatsApp Sorin.
- **Prices & materials** (`lib/materials.ts`, `lib/catalog.ts`, rates in `lib/cost.ts`, `app/oferta/page.tsx`) → admin panel / Firestore.
- **3D products**: swap procedural models in `components/studio/FurnitureModels.tsx` for `.glb` via `useGLTF`.
- **Photos**: replace `RoomArt` illustrations (home, services, projects) with real job photos; `BeforeAfter` takes any two nodes.
- **Contact data**: `components/Footer.tsx`, `app/contact/page.tsx` (phone, email, WhatsApp number).
- **Rate limit** for AI is in-memory (15/h/IP) → use Upstash/Firestore in production.

## Placeholder content
All texts, projects, prices, durations and contact data are invented for the pitch. Validate everything with Sorin.
