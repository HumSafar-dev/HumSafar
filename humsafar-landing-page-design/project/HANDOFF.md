# HumSafar — Implementation Brief (Next.js + Tailwind)

Rebuild two approved designs exactly: the **landing page** (`/`) and the **find-ride page** (`/find-ride`). Style is flat meme-brutalism: solid color blocks, thick black borders, hard offset shadows, sharp corners, aggressive rotation. Follow the numbers below literally — do not substitute Tailwind defaults where an exact value is given.

## 0. Non-negotiable rules

1. Every card, button, input, badge and sticker gets a solid black border. Width is 3px or 4px — never 1px, 2px, or a color other than `#000000`.
2. All shadows are hard offset shadows with **0 blur, 0 spread, solid black**. No `blur`, no `rgba`, no Tailwind `shadow-*` presets.
3. No gradients anywhere. Every fill is one flat solid color.
4. No blur, no glow, no soft ambient shapes, no opacity-based tints.
5. **All corners are 0px.** Set `border-radius: 0` globally, including on inputs, selects, Leaflet controls and Leaflet popups (browser/Leaflet defaults must be overridden).
6. Tailwind's default border radius, shadow, and font scales should be replaced or bypassed. Prefer arbitrary values (`shadow-[8px_8px_0_#000]`) or the theme extension in §7.

---

## 1. Color values

| Token | Hex | Used for |
| --- | --- | --- |
| `pink` (primary) | `#FF3EA5` | Primary CTA "Launch App" fill; "Submit request" button fill; outgoing chat bubble; `+7` avatar chip; "estimated ₹ saved" stat card; "aadha fare, poora vibe" sticker; "Waiting" result card; map pin for `offering` |
| `blue` (secondary) | `#3D5AFE` | Eyebrow badge fill; chat mockup header bar; `R` avatar chip; "2 min me match" sticker; "active requests" stat card; Mode-of-travel `<select>` fill; second matched-group card; map pin for `joining` |
| `yellow` (tertiary) | `#FFD23F` | "no surge, ever" tag; incoming chat bubble; `LJ` group avatar; `D` avatar chip; "built by a GTU student" sticker; "matched groups" stat card; Gender `<select>` fill; selected role radio background; first matched-group card |
| `black` | `#000000` | All borders, all shadows, top bar background, marquee strip background, body text, blinking typing dots, one stat progress bar fill |
| `white` | `#FFFFFF` | Page background, chat card body, form card background, text inputs, text on blue/black fills, skeleton track |

There are no other colors. Text is `#000000` on white/yellow/pink and `#FFFFFF` on blue/black.

Map pins (Leaflet `divIcon`): 18×18px square, fill `#FF3EA5` for `role === "offering"` / `#3D5AFE` for `role === "joining"`, `border: 3px solid #000`, `box-shadow: 3px 3px 0 #000`, `iconSize: [18,18]`, `iconAnchor: [9,9]`.

---

## 2. Typography

Four families. Load Clash Display + Satoshi from Fontshare, Anton + Space Mono from Google Fonts.

```html
<link href="https://api.fontshare.com/v2/css?f[]=clash-display@600,700&f[]=satoshi@500,700,900&display=swap" rel="stylesheet" />
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet" />
```

| Family | Weights | Role |
| --- | --- | --- |
| **Clash Display** | 700 | Wordmark / page headlines only. Always `text-transform: lowercase`. |
| **Anton** | 400 (only weight) | All accent caps: buttons, form labels, stickers, stat-card labels, card titles, marquee. Always `text-transform: uppercase`. |
| **Satoshi** | 500 / 700 / 900 | Body copy, chat bubble text, input values, list text. Body copy runs at weight 700. |
| **Space Mono** | 400 / 700 | All numbers, timestamps, metadata, top bar, legends, status text. Usually uppercase with positive letter-spacing. |

Per text role:

| Role | Family | Size | Other |
| --- | --- | --- | --- |
| Landing headline `humsafar` | Clash Display 700 | `clamp(48px, 7.6vw, 128px)` | `line-height: .9`, `letter-spacing: -.03em`, lowercase, `padding-right: .08em`, `overflow-wrap: break-word` |
| Find-ride headline `find a ride` | Clash Display 700 | `52px` | `line-height: .9`, `letter-spacing: -.03em`, lowercase |
| Subheadline (landing) | Satoshi 700 | `clamp(19px, 1.6vw, 24px)` | `line-height: 1.35`, `max-width: 460px`, `text-wrap: pretty` |
| Sub copy (find-ride) | Satoshi 700 | `17px` | `line-height: 1.3`, `max-width: 420px` |
| Primary CTA label | Anton | `24px` | `letter-spacing: .02em`, uppercase, `white-space: nowrap` |
| Submit button label | Anton | `22px` | `letter-spacing: .03em`, uppercase |
| Form label | Anton | `14px` | `letter-spacing: .06em`, uppercase |
| Stat card label | Anton | `16px` | `letter-spacing: .05em`, uppercase |
| Result card title | Anton | `20px` | `line-height: 1.15`, `letter-spacing: .02em`, uppercase |
| Sticker text | Anton | `14–17px` (see §6) | `letter-spacing: .03–.04em`, uppercase, `white-space: nowrap` |
| Marquee strip | Anton | `16px` (landing) / `15px` (find-ride) | `letter-spacing: .16em` / `.14em`, uppercase |
| Eyebrow badge | Anton | `15px` | `letter-spacing: .06em`, uppercase |
| Stat number | Space Mono 700 | `54px` | `line-height: 1` |
| Top bar | Space Mono 400 | `12px` | `letter-spacing: .14em`, uppercase |
| Chat bubble text | Satoshi 700 | `15px` | `line-height: 1.3` |
| Chat timestamp | Space Mono 400 | `10px` | — |
| Card metadata (`trip ~12.3km · ₹18/km`) | Space Mono 400 | `11px` | `letter-spacing: .05em`, uppercase |
| Skeleton status (`connecting`) | Space Mono 400 | `11px` | `letter-spacing: .1em`, uppercase |
| Input value text | Satoshi 700 | `16px` | — |
| Checkbox/radio label | Satoshi 700 | `14–15px` | — |
| Footnote | Space Mono 400 | `11–12px` | `letter-spacing: .06–.08em`, uppercase |

---

## 3. Borders & shadows

Border colour is always `#000000`, style `solid`, radius `0`.

| Element | Border | Shadow |
| --- | --- | --- |
| Primary CTA / submit button | `4px` | `box-shadow: 8px 8px 0 #000000` |
| Stat card | `4px` | `box-shadow: 10px 10px 0 #000000` |
| Result / matched-group / waiting card | `4px` | `box-shadow: 10px 10px 0 #000000` |
| Form card | `4px` | `box-shadow: 10px 10px 0 #000000` |
| Map frame card | `4px` | `box-shadow: 12px 12px 0 #000000` |
| Chat mockup card | `4px` | `box-shadow: 12px 12px 0 #000000` |
| Sticker badge (large) | `4px` | `box-shadow: 7px 7px 0 #000000` |
| Sticker tag (small, e.g. "no surge, ever", find-ride filter tags) | `3px` | `box-shadow: 5px 5px 0 #000000` |
| Avatar chip | `4px` | `box-shadow: 5px 5px 0 #000000` |
| Chat bubble | `3px` | `box-shadow: 5px 5px 0 #000000` |
| Eyebrow badge | `3px` | `box-shadow: 6px 6px 0 #000000` |
| Text input / select / checkbox wrapper | `3px` | none |
| Skeleton track | `3px` | none |
| Typing-indicator bubble | `3px` | none |
| Chat header divider, map header divider, form header rule | `border-bottom: 4px solid #000000` | — |

**Button press interaction** (apply to both CTA and submit button):

```css
/* rest */    box-shadow: 8px 8px 0 #000000;
/* hover */   transform: translate(4px, 4px); box-shadow: 4px 4px 0 #000000;
/* active */  transform: translate(8px, 8px); box-shadow: 0 0 0 #000000;
```

The shadow shrinks by exactly the translate distance so the element appears pressed into the page. Do not add a transition longer than 100ms; instant is acceptable.

---

## 4. Rotation values

Rotations are per-element and deliberately uneven. Hardcode these values; do not randomise at runtime (it breaks SSR hydration).

| Element | Rotation |
| --- | --- |
| Eyebrow badge | `-3deg` |
| "no surge, ever" tag | `4deg` |
| Chat mockup card | `-11deg` |
| Avatar `R` / `D` / `+7` | `-14deg` / `11deg` / `-8deg` |
| Sticker "built by a GTU student" | `13deg` |
| Sticker "aadha fare, poora vibe" | `-15deg` |
| Sticker "2 min me match" | `10deg` |
| Stat cards 1 / 2 / 3 | `-4deg` / `3deg` / `-6deg` |
| Find-ride filter tags | `-7deg` / `5deg` / `-4deg` |
| Matched-group cards 1 / 2 / waiting | `-2.5deg` / `2deg` / `-1.5deg` |

Working range: **-15deg to +13deg**. Small chrome (tags, result cards) sits at 1.5–7deg; hero collage pieces (stickers, avatars, chat card) sit at 8–15deg. Nothing is at 0deg except full-width bars and the form card.

Rotated elements need breathing room — rotation is visual only and their bounding boxes stay axis-aligned, so add the padding noted in §5 to the containers.

---

## 5. Layout & spacing

### Global page shell (both pages)

- Page background `#FFFFFF`, text `#000000`, base font Satoshi.
- **Top bar**: full-bleed `#000000`, `padding: 12px 24px`, `display: flex`, `justify-content: space-between`, `gap: 16px`, `white-space: nowrap`, `overflow: hidden`. Three Space Mono items — left `humsafar // beta 0.1` (landing) or `humsafar // find a ride`, center `ahmedabad`, right `split the fare`.
- Content wrapper: `max-width: 1200px`, `margin: 0 auto`, `padding: 0 24px`. Landing page bottom padding `90px`.

### Landing hero

```
grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
align-items: center;
gap: 48px;
padding: 64px 0 0;
```

- Left column needs `min-width: 0` or the headline overflows its track.
- Vertical rhythm in the left column: eyebrow → `22px` → h1 → `22px` → subheadline → `34px` → CTA row (`display: flex; flex-wrap: wrap; gap: 20px; align-items: center`).
- Right column: `display: flex; justify-content: center; padding: 56px 0 64px` (the padding is what keeps rotated stickers from clipping). It is the positioning context (`position: relative`) for the collage.
- Chat card: `width: min(330px, 84vw)`, `z-index: 2`.
- Collage z-order: chat card `2`, left text column `3`, avatar row `4`, stickers `5`.
- Absolute positions inside the right column: avatar row `top: 6px; left: 0`; GTU sticker `top: 0; right: 0`; "aadha fare" sticker `bottom: -6px; left: -12%`; "2 min me match" sticker `bottom: 74px; right: -3%`.

### Marquee strip

Full-width bar between hero and stats: `margin-top: 56px`, `background/border #000000`, `border-width: 4px`, `padding: 10px 16px`, Anton 16px, `letter-spacing: .16em`, uppercase, `white-space: nowrap; overflow: hidden`. Content: `same route • same time • half the fare` repeated twice. If you animate it, use a CSS `translateX` marquee — never a JS scroll loop.

### Stats row

```
grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
gap: 34px;            /* larger than usual so hard shadows don't collide */
margin-top: 38px;
padding: 8px 8px 20px;
```

Each card: `padding: 20px`, `min-height: 176px`, `display: flex; flex-direction: column; justify-content: space-between; gap: 20px`.

Footnote below: `margin-top: 34px`, Space Mono 12px, `letter-spacing: .08em`, uppercase.

### /find-ride two-column

```
grid-template-columns: repeat(auto-fit, minmax(min(100%, 430px), 1fr));
gap: 28px;
padding: 28px 24px 40px;
align-items: start;
```

- Left column: `display: flex; flex-direction: column; gap: 22px; min-width: 0`. Order: title block → filter tag row → form card → `MATCHES` marquee strip → results stack.
- Right column: `position: sticky; top: 20px`. Map frame card wraps a header bar (`padding: 11px 14px`, black, Anton 15px, `letter-spacing: .08em`, with the pin legend on the right in Space Mono 11px) above the Leaflet container (`height: 640px; width: 100%; border-top: 4px solid #000000`). Footnote below at `margin-top: 14px`.
- Form card internals: `padding: 20px`; signed-in header row (`padding-bottom: 14px; margin-bottom: 18px; border-bottom: 4px solid #000`); field stack `display: flex; flex-direction: column; gap: 18px`; two-up field rows use `grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr)); gap: 16px`; time row uses `minmax(min(100%, 150px), 1fr)`.
- Filter tag row: `display: flex; flex-wrap: wrap; gap: 14px`.
- Results stack: `display: flex; flex-direction: column; gap: 26px; padding: 4px 6px 12px` (the gap absorbs the 10px shadows plus rotation).

---

## 6. Component list

Build each of these as a reusable component. Specs are complete — no additional styling should be invented.

### `TopBar`
Full-bleed black strip. `padding: 12px 24px`, flex row, `justify-content: space-between`, `gap: 16px`, `white-space: nowrap`, `overflow: hidden`. Text: Space Mono 400, `12px`, `letter-spacing: .14em`, uppercase, `#FFFFFF`. Props: `left`, `center`, `right`.

### `MarqueeStrip`
Black bar, `border: 4px solid #000000`, `padding: 10px 16px`, Anton, uppercase, `white-space: nowrap; overflow: hidden`, white text. Props: `text`, `size` (16px landing / 15px find-ride), `tracking` (.16em / .14em).

### `StickerBadge` (large collage sticker)
`border: 4px solid #000000`, `box-shadow: 7px 7px 0 #000000`, `padding: 10px 14px` (9px 13px for the 14px size), Anton `14–17px`, `letter-spacing: .03–.04em`, uppercase, `white-space: nowrap`, `border-radius: 0`. Props: `color` (`yellow | pink | blue`), `rotate` (deg), `size`. Text color: `#000000` on yellow/pink, `#FFFFFF` on blue.

### `StickerTag` (small inline tag — "no surge, ever", find-ride filters)
`border: 3px solid #000000`, `box-shadow: 5px 5px 0 #000000`, `padding: 8px 12px`, `white-space: nowrap`. Landing variant uses Space Mono 700 `12px` uppercase; find-ride filter variant uses Anton `13px`, `letter-spacing: .04em`. Props: `color`, `rotate`.

### `EyebrowBadge`
Blue fill, white text, `border: 3px solid #000000`, `box-shadow: 6px 6px 0 #000000`, `padding: 7px 14px`, Anton `15px`, `letter-spacing: .06em`, uppercase, `transform: rotate(-3deg)`, `display: inline-block`.

### `BrutalButton`
`border: 4px solid #000000`, `box-shadow: 8px 8px 0 #000000`, `padding: 18px 30px` (CTA) or `16px 22px` full-width (submit), Anton `22–24px`, uppercase, `letter-spacing: .02–.03em`, `white-space: nowrap`, `display: inline-flex; align-items: center; gap: 12px`, default fill `#FF3EA5`, text `#000000`. Hover/active per §3. Optional trailing `→` glyph at the same font-size, `line-height: 1`.

### `StatCard`
`border: 4px solid #000000`, `box-shadow: 10px 10px 0 #000000`, `padding: 20px`, `min-height: 176px`, flex column, `justify-content: space-between`, `gap: 20px`, `transform: rotate(<n>deg)`. Label: Anton `16px`, `letter-spacing: .05em`, uppercase. Value: Space Mono 700 `54px`, `line-height: 1`. Props: `label`, `value | null`, `color`, `rotate`, `barColor`.
Color mapping is fixed: active requests → blue `#3D5AFE` (white text, yellow bar), matched groups → yellow `#FFD23F` (black text, blue bar), estimated ₹ saved → pink `#FF3EA5` (black text, black bar).

### `SkeletonBar` (loading state inside `StatCard`)
Renders when the value is `null`. Track: `height: 44px`, `background: #FFFFFF`, `border: 3px solid #000000`, `padding: 4px`. Fill: `height: 100%`, flat color, `animation: hs3-load 2.2s steps(6) infinite` where `@keyframes hs3-load { 0% { width: 14% } 100% { width: 100% } }`. Below it, a Space Mono `11px` uppercase `connecting` label with `letter-spacing: .1em` and `animation: hs3-flash 1.4s steps(1) infinite` where `@keyframes hs3-flash { 0%,49% { opacity: 1 } 50%,100% { opacity: 0 } }`. Stagger delays across the three cards: `0s / .3s / .6s` (bar) and `0s / .2s / .4s` (label). No gradients — the stepped width jump is the effect.

### `ChatMockup`
Card: `width: min(330px, 84vw)`, white, `border: 4px solid #000000`, `box-shadow: 12px 12px 0 #000000`, `transform: rotate(-11deg)`, no padding.
- Header: blue `#3D5AFE`, white text, `padding: 12px 14px`, `border-bottom: 4px solid #000000`, flex row `gap: 10px`. Group avatar 32×32 yellow, `border: 3px solid #000000`, Anton 14px centered. Title Anton `15px`, `line-height: 1.2`, uppercase, nowrap; subtitle Space Mono `11px`, `line-height: 1.3`, nowrap. (Both need explicit line-heights or they collide.)
- Body: white, `padding: 18px 14px 22px`, flex column, `gap: 14px`.
- Bubble: `max-width: 84%`, `padding: 11px 13px`, `border: 3px solid #000000`, `box-shadow: 5px 5px 0 #000000`, Satoshi 700 `15px`, `line-height: 1.3`. Incoming = yellow, `align-self: flex-start`. Outgoing = pink, `align-self: flex-end`. Timestamp: `display: block; margin-top: 5px`, Space Mono 400 `10px`.
- Typing indicator: white bubble, `border: 3px solid #000000`, no shadow, `padding: 11px 13px`, three 7×7 black squares with `gap: 6px`, each `animation: hs3-flash 1s steps(1) infinite` at delays `0 / .33s / .66s`.

### `AvatarChip`
50×50 square (not a circle), flat fill, `border: 4px solid #000000`, `box-shadow: 5px 5px 0 #000000`, centered Anton `18px` (`15px` for the `+N` chip), `transform: rotate(<n>deg)`. In a stack, each chip after the first gets `margin-left: -10px`. Colors in order: blue/white text, yellow/black text, pink/black text.

### `BrutalInput`
`border: 3px solid #000000`, `background: #FFFFFF`, `padding: 12px 13px`, Satoshi 700 `16px`, `outline: none`, `border-radius: 0`. Label above it: Anton `14px`, `letter-spacing: .06em`, uppercase, `gap: 7px` between label and field. Covers `text`, `time`, and `number` (number field width `110px`).

### `BrutalSelect`
Same box as `BrutalInput` but with a flat fill instead of white: Gender select `#FFD23F` black text, Mode select `#3D5AFE` white text. Must set `border-radius: 0` explicitly to defeat the native control.

### `BrutalCheckField`
Full-height bordered box acting as its own control: `border: 3px solid #000000`, `background: #FFFFFF`, `padding: 12px 13px`, flex row `gap: 10px`, `align-self: end`, Satoshi 700 `14px`, `cursor: pointer`. Input: `accent-color: #FF3EA5`, `width/height: 20px`.

### `BrutalRadioPill`
`border: 3px solid #000000`, `padding: 11px 14px`, flex row `gap: 9px`, Satoshi 700 `15px`, `white-space: nowrap`, `cursor: pointer`. Background `#FFFFFF` unselected, `#FFD23F` selected. Same `accent-color: #FF3EA5` input.

### `ResultCard` (matched group / waiting)
`border: 4px solid #000000`, `box-shadow: 10px 10px 0 #000000`, `padding: 18px`, `transform: rotate(<n>deg)`, flat fill cycling yellow → blue → pink. Header row: `display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px`. Title Anton `20px`, `line-height: 1.15`, uppercase. Mode chip on the right: `padding: 5px 9px`, Space Mono 700 `11px`, uppercase, `white-space: nowrap`, inverted colors (black chip on yellow card, white chip on blue card). Rider list: `<ul>`, `margin-top: 14px`, `padding-left: 20px`, Satoshi 700 `15px`, `line-height: 1.6`. Footer metadata: `margin-top: 14px`, Space Mono `11px`, uppercase, `letter-spacing: .05em`.

### `MapFrame`
White card, `border: 4px solid #000000`, `box-shadow: 12px 12px 0 #000000`, `overflow: hidden`. Header: black bar, `padding: 11px 14px`, Anton `15px`, `letter-spacing: .08em`, uppercase, with a right-side legend (Space Mono `11px`, two 12×12 swatches with `border: 2px solid #FFFFFF`, `gap: 14px`). Map container below: `height: 640px`, `border-top: 4px solid #000000`.
Required Leaflet overrides:

```css
.leaflet-container { font-family: 'Space Mono', monospace; background: #FFFFFF; }
.leaflet-control-zoom a { border: 2px solid #000 !important; border-radius: 0 !important; color: #000 !important; font-weight: 700; }
.leaflet-popup-content-wrapper,
.leaflet-popup-tip { border-radius: 0 !important; border: 3px solid #000; box-shadow: 5px 5px 0 #000; }
```

Keep the existing `MapView.js` behaviour — OSM tiles, `DEFAULT_CENTER = [23.0225, 72.5714]`, `zoom 13`, `scrollWheelZoom`, one marker per request at `source.lat/lng`, popup with name + role + mode. Only the `pinIcon()` markup changes to the square spec in §1.

---

## 7. Tailwind theme extension

```js
// tailwind.config.js
theme: {
  extend: {
    colors: {
      ink: '#000000',
      paper: '#FFFFFF',
      pink: '#FF3EA5',
      blue: '#3D5AFE',
      yellow: '#FFD23F',
    },
    fontFamily: {
      display: ['"Clash Display"', 'sans-serif'],
      accent: ['Anton', 'sans-serif'],
      sans: ['Satoshi', 'system-ui', 'sans-serif'],
      mono: ['"Space Mono"', 'monospace'],
    },
    boxShadow: {
      'hard-5': '5px 5px 0 #000000',
      'hard-6': '6px 6px 0 #000000',
      'hard-7': '7px 7px 0 #000000',
      'hard-8': '8px 8px 0 #000000',
      'hard-10': '10px 10px 0 #000000',
      'hard-12': '12px 12px 0 #000000',
      'hard-4': '4px 4px 0 #000000',
      none: '0 0 0 #000000',
    },
    borderRadius: { DEFAULT: '0px', none: '0px' },
    keyframes: {
      'hs-load': { '0%': { width: '14%' }, '100%': { width: '100%' } },
      'hs-flash': { '0%,49%': { opacity: '1' }, '50%,100%': { opacity: '0' } },
    },
    animation: {
      'hs-load': 'hs-load 2.2s steps(6) infinite',
      'hs-flash': 'hs-flash 1.4s steps(1) infinite',
    },
  },
}
```

Also set globally:

```css
* { box-sizing: border-box; border-radius: 0; }
a { color: #000000; text-decoration: none; }
a:hover { color: #000000; }
input[type="checkbox"], input[type="radio"] { accent-color: #FF3EA5; width: 20px; height: 20px; }
```

---

## 8. Scope

This is a visual skin only. Do not change `lib/matching.js`, `lib/geo.js`, `lib/firestoreRequests.js`, `lib/AuthContext.js`, the OSRM/Nominatim calls, the `RATE_PER_KM = 18` constant, the `humsafar_my_request_id` localStorage key, the field set or validation rules in `RequestForm.js`, or the auth gating in `SignInGate.js`. Restyle their markup; leave their behaviour identical.

Two known layout traps to handle up front:
1. Grid tracks holding the large headline need `min-width: 0` (or `minmax(min(100%, Npx), 1fr)`), otherwise Clash Display at `7.6vw` overflows into the adjacent column.
2. Anton and Space Mono need explicit `line-height` wherever two lines stack tightly (chat header, result card titles) — their default line boxes overlap.
