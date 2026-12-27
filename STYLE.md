# Atelier 90° — Amenajări Interioare · Ghid de stil

Live version (with swatches and components): **/ghid-stil** on the site.
Tokens live in `app/globals.css` (`@theme`), so Tailwind classes like `bg-brick`, `text-graphite` just work.

## 1. Brand

| | |
|---|---|
| Name | **Atelier 90°** — Amenajări interioare (fictional company, LCDev portfolio concept) |
| Promise | „Vezi camera terminată înainte să începem.” |
| Tone | Direct, calm, meseriaș sigur pe el. No jargon, no hype. *Tu*, not *dumneavoastră*. |
| Area | București & Ilfov |

**Logo** — a room seen from above: four walls with an open door and its swing arc — the symbol every
architect and renovation crew draws on a floor plan — with the *90°* monogram inside. The brick door swing is the only accent.

- Files: `public/brand/logo-full.svg`, `public/brand/logo-full-dark.svg`, `public/brand/logo-mark.svg`, favicon `app/icon.svg`
- Component: `<Logo />`, `<Logo light />` (dark backgrounds), `<LogoMark />`
- Clear space: at least the height of the "S" around the logo. Minimum size: mark 24 px, full logo 140 px wide.
- Don't: stretch, recolour the arch, put it on busy photos without a solid backdrop.

## 2. Colours

| Token | Hex | Name | Use |
|---|---|---|---|
| `lime` | `#F2EEE6` | Var (lime plaster) | Page background |
| `stone` | `#E4DCCF` | Piatră | Cards, alternate sections |
| `graphite` | `#1F1E1C` | Grafit | Text, dark sections, primary buttons |
| `muted` | `#6E675D` | — | Secondary text |
| `brick` | `#B4562F` | Cărămidă | Accent, links on hover, key CTAs |
| `brick-dark` | `#8E4224` | — | Accent hover |
| `olive` | `#6E7656` | Măslin | Secondary accent, success states |
| `ochre` | `#D9A441` | Ocru | Small highlights, badges |
| `line` | `#D6CDBF` | — | Borders on light backgrounds |

Ratio guide: ~70 % lime/stone, ~20 % graphite, ≤10 % brick + olive + ochre.
Text on lime: graphite (AAA) or muted (AA). White text only on graphite or brick.

### The light lever
One lever in the header: right is day, left is night, and every position between works (peach in the afternoon, plum in the evening). `lib/light.ts` writes the tokens below on `<html>` for each position and keeps text readable. The 3D room follows it too: the sun goes down and the lamps take over. Remembered per visitor; the first visit follows the device setting.

Brick used as **text** is `brick-ink`, which adjusts with the light. `brick` stays for fills.

| Token | Day | Night |
|---|---|---|
| `lime` (background) | `#F2EEE6` | `#141311` |
| `stone` | `#E4DCCF` | `#24221F` |
| `surface` (cards) | `#FFFFFF` | `#1C1B19` |
| `graphite` (text) | `#1F1E1C` | `#EEE8DD` |
| `muted` | `#6E675D` | `#A49B8E` |
| `line` | `#D6CDBF` | `#37332E` |
| `brick` | `#B4562F` | `#C4653B` |
| `night` / `day` | `#1F1E1C` / `#F2EEE6` | same — for always-dark blocks (footer, totals) |

## 3. Typography

- **Display:** Fraunces (variable serif) — headings, numbers, the logo. Italic for one emphasised word per headline, in brick.
- **Body / UI:** Manrope (variable sans) — everything else.
- Both are self-hosted via `@fontsource-variable/*` (no Google Fonts request, GDPR-friendly).

| Role | Class | Size |
|---|---|---|
| H1 | `font-display text-5xl md:text-7xl leading-[1.04]` | 48 → 72 px |
| H2 | `font-display text-4xl md:text-5xl` | 36 → 48 px |
| H3 | `font-display text-2xl` | 24 px |
| Body | `text-base` / `text-lg text-muted` for intros | 16 / 18 px |
| Eyebrow | `.eyebrow` | 12 px, caps, 0.3em tracking, brick |

## 4. Components

- Buttons: `.btn-primary` (graphite), `.btn-accent` (brick, max one per screen), `.btn-ghost` (outline). Always pill-shaped.
- Form fields: `.field` — soft lime fill, brick focus ring.
- Cards: `rounded-2xl` / `rounded-[2rem]`, `bg-white` or `bg-stone/60`, soft shadow `shadow-xl shadow-graphite/5`.
- Radii: 12 px (inputs), 16–24 px (cards), 32 px (hero media), full (buttons, chips).

## 5. Motion

Everything moves a little, nothing moves a lot.

- Scroll reveal: fade + 28 px rise, 0.7 s, ease `cubic-bezier(0.22, 1, 0.36, 1)` — `<Reveal>`.
- Active tabs / nav: shared-layout pill (`layoutId`), spring 380/30.
- Hover: cards lift 4 px; images scale 1.05–1.1 over 0.7 s.
- Respect content: no autoplaying motion that loops forever except loading states.

## 6. Imagery

- Real job photos, natural light, straight verticals. Before/after pairs shot from the same spot.
- No stock photos of smiling models in hard hats.
- Until real photos exist, the site uses illustrated rooms (`RoomArt`) in the brand palette.

## 7. Voice — examples

- ✅ „Îți spunem costul înainte să ridicăm o pensulă.”
- ✅ „Un singur om de contact, de la plan la predare.”
- ❌ „Soluții inovatoare de excepție pentru spațiul visurilor tale!”
