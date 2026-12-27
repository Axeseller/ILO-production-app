# ProjectNow

**Wake up.** ProjectNow is a youth-built movement and product suite that helps 16–25 year olds take their attention back from their phones: a screen-blocking app, a small device called **Spaces**, 7-day phone-detox **Challenges** and an in-person community. Built in Guadalajara by students.

This is the master file. Every page, deck, ad, app screen and 3D scene starts here. The landing page canvas is the reference build.

The feeling we design for: **waking up with more will and attention than before.** The core image: a sun on a horizon.

---

## 1. Content fundamentals

**Voice:** short, declarative, a little mythic but restrained. Think the epic of struggle and overcoming (Neo, Anakin, Gilgamesh) told in as few words as possible. Peer to peer. An invitation, never a lecture.

| Do | Don't |
| --- | --- |
| Wake up.* | Reduce your screen time by 40% with our innovative solution! |
| Take the feed off the table. | You should really stop scrolling so much. |
| Do this with people. | Join our amazing community today!!! |
| Earned, not bought. | Limited offer: buy the tee now. |
| You can close this tab now. | Don't miss out! Stay on this page! |

**Rules**

- Sentences of 2–8 words for headlines. One idea per line.
- Write "you" and "we", never "users". We are in the Challenge too.
- Humor lives in the **asterisk footnote** only (`*your phone will survive.`), set in `ember` at the `footnote` style. One per page.
- No shame, no fear-mongering, no stats we haven't measured. Missing numbers stay as `[—]` placeholders until a Challenge round closes.
- No emoji. No exclamation marks in headlines.
- **Spanish runs 20–25% longer.** Every layout must hold the ES string ("Únete al Reto", "Pausar movimiento") without truncation.
- Never write engagement bait. We are an anti-addiction brand: copy should make it easy to leave.

**Vocabulary:** Challenge (capitalized), Day 0 · Sunset, Day 7 · Dawn, Space / Spaces, cohort, reclaimed hours, SABAS check-in, the feed, building time.

---

## 2. Visual foundations

### Color: dark only, one accent

- Ground is `bg` #0B0B0C; the only raised fill is `surface` #131314.
- Text is `text` #F4F1EC (warm off-white, never pure white) and `text-2` #A29E98 for body.
- **One accent: `ember` #E2723B.** It goes on the asterisk, eyebrows, focus rings, the sun's rim light, active markers and line icons. Never body text, never a large fill.
- **`dawn` #F2D4B0 is reserved** for the final sunrise moment. Using it anywhere else spends the payoff.
- **Horizon gradient** (hero and final CTA only): vertical `bg` → `horizon-1` → `horizon-2` → `horizon-3`, with a soft radial `ember-ring` glow behind the sun. Muted dusk. Never neon, never fluorescent, never purple-on-white.

### Type: Inter variable

- `h1` 96px / 1.0 / 600 / −0.045em (fluid `clamp(48px, 8vw, 96px)`), `h2` 40px / 600 / −0.02em, `h3` 20px / 600, `body` 16/24 / 500 in `text-2`, `eyebrow` 12px uppercase +0.08em in `ember`.
- Tight negative tracking on display sizes only. No script, handwritten or serif display faces.

### Layout: editorial, centered, quiet

- Fixed **56px nav** (`nav-height`), transparent with 24px backdrop blur and a `hairline` bottom border.
- Content max `page-max` 1440 with 24–32px gutters; text columns 600–900px (`measure`).
- Single-column rhythm, `space-21` (84px) between sections, a `hairline` rule between them.
- **No card chrome.** No drop-shadowed boxes. Depth comes from hairlines, light and glow (`shadow` tokens are glows, not shadows).
- **In the app** (since December 2026) this is looser: controls and lists sit on `raised` cards with `radius-panel` 28, buttons are pills, a floating pill holds the tabs, and the chosen segment is filled with `ember`. The colors stay the same. Today carries the website's sunrise and the Focus Device tab its model; both keep moving while in view, and Pause motion stops them.
- Radii: buttons `radius-button` 10, photos `radius-photo` 16, panels `radius-panel` 24, chips and nav CTA `radius-full`.

### Imagery

Real photography only: cohorts outdoors at dawn, hands, rooms, the device. Warm low sun, backlight, natural grain. **Never** stock "person holding phone" shots. Team photos are grayscale and wake to color on hover.

### Accessibility

WCAG AA everywhere: `text` 17.5:1 and `text-2` 7.4:1 on `bg`, `ember` 6.3:1 (labels and eyebrows only). Visible 2px `ember` focus rings at 3px offset. Text never sits over bright animated areas. Tap targets ≥ 44px. All content is usable with motion and 3D off.

---

## 3. Iconography

Thin line icons, 16px on a 16 grid, **1.3px stroke**, round caps and joins, `currentColor` (ember in chips, `text-2` in links). Geometric primitives only: circles, half-circles, rounded rects, straight strokes. No filled glyph sets, no emoji, no third-party brand logos for "blocked apps"; use invented generic glyphs.

---

## 4. The logo: the horizon mark

A white half-circle sitting on a horizontal line: a sun on a horizon. It is also the product's story:

- **Day 0 · Sunset:** the sun sinks below the line when a Challenge starts (`mark-sunset-day0`).
- **Day 7 · Dawn:** it rises fully clear when the Challenge ends (`mark-dawn-day7`, the only use of `dawn`).

Always on `bg` or a horizon tone, in `text`. Minimum width 24px. Clear space = the sun's radius on every side. Lockup: mark + "ProjectNow" in Inter 600, −0.01em, 10px gap. See the Logos asset group.

---

## 5. Motion and 3D (summary)

One signature idea: **a slow, physical sunrise.** Five 3D moments on the landing page (hero sunrise, sun path, word ring, Spaces device, final dawn); everything else is calm 150ms UI. Ambient motion settles within 6s, there is always a visible pause control, and nothing loops. Full rules in the **Motion** and **3D world** sections.

---

## 6. Components

`NavBar`, `Button`, `Chip`, `TextColumn`, `StatTile`, `ProfileCard`, `Panel`, `EmailCapture`, `HorizonMark`. All are React components on `window.ProjectNow`, styled by `components/bundle.css` with `pn-` classes that read the tokens. Each card has guidelines and a live preview.


---

# Motion

The page should feel like a sunrise, not a slot machine. All dramatic motion lives in one 3D layer; the UI stays calm.

## Two speeds

| Token | Value | Use |
| --- | --- | --- |
| `dur-ui` + `ease-ui` | 150ms · cubic-bezier(.4,0,.2,1) | Color, opacity, border changes, CTA arrow nudge (+3px) |
| `dur-hover` | 300ms | Stat-tile tilt (max 4°), focus halos |
| `dur-reveal` | 900ms | Fade-in + 12px rise on enter, 120ms stagger, max 3 items |
| `dur-scene` + `ease-weight` | 1400ms · cubic-bezier(.22,1,.36,1) | Sun rise, final dawn, device explode/reassemble |
| `dur-settle` | 6000ms | Hard limit: ambient motion is still by then |

No bounce, no overshoot, no spring physics.

## The five 3D moments

| # | Moment | Trigger | What moves |
| --- | --- | --- | --- |
| 1 | Hero sunrise | Page load | Pearl half-sphere rises 1.4s over a dark reflective plane; reflection ripples twice; 6 dust motes drift then freeze; pointer parallax ≤ 4° |
| 2 | Sun path | Scroll (scrub, no pin) | Sun sets at Day 0, travels under the horizon, rises at Day 7; scene lerps dusk violet → ember; 8 day markers light up |
| 3 | Word ring | Enters viewport, once | Attention · Time · Will · Goals · Presence · Community on a tilted cylinder; one 180° glide over 24s, then still; hover slows to 25% |
| 4 | Spaces device | Scroll (scrub) + drag | Matte puck explodes into shell / board / LED and reassembles; on activation an ember ring is drawn on the floor and app icons fade to grayscale |
| 5 | Final dawn | Final panel enters at 45%, once | Sun fully clears the horizon; bloom and soft rays in `dawn`; email field gets a warm focus halo |

## Non-negotiables (anti-addiction)

- Visible **Pause motion** control in the nav. It freezes every scene on its resting frame and is remembered for the visit.
- No endless loops, no autoplay carousels, no sticky distracting widgets.
- Under 3 flashes per second; bloom ramps over ≥ 1.6s.
- Native scroll is never hijacked: no snapping, pinning or wheel capture. Scroll-linking only in moments 2 and 4.
- Parallax never moves text. Text never sits over bright animated areas.
- `prefers-reduced-motion`, low-power and no-WebGL users get static resting frames (posters) with all content intact.

## Supporting micro-motion (CSS)

- Stat tiles tilt toward the cursor with a faint specular sweep; numbers count up once on enter (1200ms).
- Chip and card hairlines catch a 160px ember spotlight that follows the pointer.
- Team photos go grayscale → color on hover ("waking up"), 600ms.


---

# 3D world

One world, one light. Every 3D object obeys the same rig so the whole brand reads as one continuous dawn.

## Look

- **Matte** everything: roughness 0.75–0.9, metalness 0. No gloss, chrome, plastic or glassmorphism.
- A single warm key light from the horizon, an `ember` rim, a soft volumetric glow, fine film grain (noise 0.06).
- Dark scene on `bg`, fog in `horizon-1`. Bright areas stay below the copy band.
- No floating random blobs or shapes. Every object serves the sunrise story.

## Light rig

| Light | Setting |
| --- | --- |
| Key | DirectionalLight 2400K (#FFB27A), on the horizon behind the subject, intensity 2.2 |
| Fill | Hemisphere: sky `horizon-1`, ground `bg`, intensity 0.25 |
| Rim | Fresnel term in materials, `ember` |
| Volume | FogExp2 `horizon-1`, density 0.035, plus a radial halo sprite |
| Output | ACES Filmic, exposure 0.9, sRGB |

## Core assets

| Asset | Material | Budget |
| --- | --- | --- |
| Sun (hemisphere, ~2.3k tris, shared by moments 1, 2, 5) | Base `text`, roughness .85, ember Fresnel rim; dawn variant lerps to `dawn` | 12 KB |
| Horizon plane | Reflector, #0E0B10, roughness .9, ripple normal map | 24 KB |
| Spaces device (shell, board, base; placeholder form) | Soft-touch #1C1B1E, roughness .78; board with ember traces; one 1k ORM atlas | 110 KB |
| LED | Emissive `ember`, the only bloom source in its scene | in device |
| Space ring | Thin additive ember torus on the floor | 6 KB |
| App icon tiles | Invented generic glyphs (no real brands); saturation 1 → 0 when blocked | 38 KB |

## Performance contract

- ≤ 300 KB compressed 3D (glTF + Draco/Meshopt, KTX2 textures). Current plan ≈ 262 KB.
- One WebGL canvas alive at a time; lazy-load below the fold; poster image for first paint.
- devicePixelRatio capped at 1.5 on mobile, 2 on desktop; `frameloop="demand"` after settle.
- Target 60fps on a mid-range Android phone.
- Fallbacks: static renders or a short compressed loop (played once, held) for reduced-motion, low-power and no-WebGL.

Stack: Three.js / React Three Fiber, GSAP ScrollTrigger for scroll scrub. Spline is fine for prototyping.


---

# Tokens


## Color

| Token | Value | Usage |
| --- | --- | --- |
| `bg` | `#0B0B0C` | Page background and the darkest stop of the horizon gradient. Never pure black. |
| `surface` | `#131314` | Proof tiles, device stage, sun-path stage, component panels. The only raised fill. |
| `hairline` | `rgba(244,241,236,0.10)` | Every divider, section rule, nav bottom border, chip and tile border. Replaces shadows. |
| `hairline-strong` | `rgba(244,241,236,0.18)` | Input and secondary-button borders; hover state of hairline. Meets 3:1 for control borders. |
| `text` | `#F4F1EC` | Primary text, headlines, solid CTA fill, the sun. Warm off-white; never use #FFFFFF except the CTA hover. 17.5:1 on bg. |
| `text-2` | `#A29E98` | Body copy, captions, nav links, secondary labels. 7.4:1 on bg, 7.0:1 on surface. |
| `text-3` | `#8E8A84` | Input placeholders only. 5.7:1 on bg. |
| `ember` | `#E2723B` | The one accent: asterisk, eyebrows, focus rings, the sun's rim light, active day markers, chip icons. 6.3:1 on bg. Never body text, never a large fill. |
| `ember-soft` | `rgba(226,114,59,0.12)` | Pressed toggle fill and inner spotlight glow behind hairlines. |
| `ember-ring` | `rgba(226,114,59,0.35)` | 3px focus halo around inputs; ember glow behind the sun. |
| `dawn` | `#F2D4B0` | Reserved for the final sunrise only: Day-7 sun, final CTA bloom, email focus halo, dust motes. Nowhere else. |
| `horizon-1` | `#16122B` | Horizon gradient stop 2 (deep dusk violet). Also the Day-0 'Sunset' scene tint. |
| `horizon-2` | `#3B2438` | Horizon gradient stop 3 (plum). |
| `horizon-3` | `#7A3F2E` | Horizon gradient stop 4 (ember-brown), lowest edge of the sky. Text never sits on this stop. |
| `plane` | `#151117` | Top of the reflective plane under the horizon line, fading to bg. |

## Spacing & layout

| Token | Value | Usage |
| --- | --- | --- |
| `space-1` | `4px` | Icon-to-text nudges. |
| `space-2` | `8px` | Chip and toggle inner gaps. |
| `space-3` | `12px` | Tight stacks: eyebrow to heading. |
| `space-4` | `16px` | Default gap; button horizontal padding. |
| `space-5` | `20px` | Mobile side gutter; CTA horizontal padding. |
| `space-6` | `24px` | Tile gap; desktop side gutter (small screens). |
| `space-8` | `32px` | Desktop side gutter; tile padding. |
| `space-12` | `48px` | Block gap inside a section. |
| `space-14` | `56px` | Gutter between three-column text blocks. |
| `space-16` | `64px` | Section padding under 600px. |
| `space-21` | `84px` | Section padding on desktop (60–84 range). |
| `nav-height` | `56px` | Fixed nav height. Offset anchored sections by this. |
| `measure` | `600px` | Body text max width. Headlines up to 900px. |
| `panel-width` | `1048px` | Max width of the large tinted panel (final CTA). |
| `page-max` | `1440px` | Content max width. |

## Radius

| Token | Value | Usage |
| --- | --- | --- |
| `radius-button` | `10px` | Buttons, inputs, icon links. |
| `radius-photo` | `16px` | Photos, the photographic band, profile images. |
| `radius-panel` | `24px` | Panels, tiles, stages (rounded-3xl). |
| `radius-full` | `999px` | Chips, nav CTA pill, language toggle. |

## Glows

| Token | Value | Usage |
| --- | --- | --- |
| `glow-spotlight` | `inset 0 0 18px rgba(226,114,59,0.10)` | Chip and card hover: ember light catching the hairline. |
| `glow-focus` | `0 0 0 3px rgba(226,114,59,0.35), 0 0 36px rgba(242,212,176,0.28)` | Email field focus in the final CTA (dawn halo). |
| `glow-sun` | `0 0 70px 12px rgba(226,114,59,0.30), inset 0 -40px 60px rgba(226,114,59,0.55)` | The sun: ember halo plus rim light from the horizon. |
| `glow-led` | `0 0 10px 2px rgba(226,114,59,0.80)` | The Spaces device LED. The only point light. |

## Duration

| Token | Value | Usage |
| --- | --- | --- |
| `dur-ui` | `150ms` | Color, opacity, border, CTA arrow nudge. |
| `dur-hover` | `300ms` | Tile tilt, focus halo. |
| `dur-reveal` | `900ms` | Fade-in on enter, icon desaturation. |
| `dur-scene` | `1400ms` | Sun rise, final dawn, device explode. |
| `dur-settle` | `6000ms` | Max time before all ambient motion is still. |

## Easing

| Token | Value | Usage |
| --- | --- | --- |
| `ease-ui` | `cubic-bezier(0.4,0,0.2,1)` | UI feedback at dur-ui. |
| `ease-weight` | `cubic-bezier(0.22,1,0.36,1)` | Every big move: sun, ring, device, reveals. |

## Type (Inter variable)

| Style | Size / line | Weight | Tracking | Usage |
| --- | --- | --- | --- | --- |
| `h1` | 96px / 1 | 600 | -0.045em | Hero headline only. Fluid: clamp(48px, 8vw, 96px). One per page. |
| `stat` | 72px / 1 | 600 | -0.045em | Proof numbers. Tabular figures; units in text-2 at half size. |
| `h2` | 40px / 1.1 | 600 | -0.02em | Section headlines. 30–32px under 600px wide. |
| `h3` | 20px / 1.3 | 600 | -0.01em | Column headlines, manifesto lines, card names. |
| `lede` | 18px / 28px | 500 | 0 | Hero and split-section intro paragraph, text-2. |
| `body` | 16px / 24px | 500 | 0 | All running copy, text-2. Max measure 600px. |
| `label` | 14px / 20px | 600 | 0 | Nav links, buttons, toggles, chips (15px). |
| `footnote` | 15px / 22px | 600 | 0 | The witty asterisk line under the H1, in ember. |
| `caption` | 13px / 20px | 500 | 0 | Microcopy, notes, form helper text, text-2. |
| `eyebrow` | 12px / 16px | 600 | 0.08em | Uppercase, ember (or text-2 when muted). Sits above every H2/H3. |

---

# Components

React 18 components on `window.ProjectNow`, defined in `components/bundle.js` and styled by `components/bundle.css` (which reads `tokens.css`). Types in `components/index.d.ts`.


## HorizonMark

The ProjectNow logo as a component: a half-circle sun sitting on a horizontal line, drawn in `text` on dark grounds only.

## Props
- `size` (number, default 30): width in px; height is 0.6 × width.
- `state`: `"rest"` (default), `"sunset"` (Day 0, sun below the line at 28%), `"dawn"` (Day 7, full sun in `dawn`).
- `wordmark` (boolean): adds "ProjectNow" in Inter 600 with a 10px gap.
- `label` (string): makes it an image with this accessible name; otherwise decorative.

## Rules
- Only on `bg` or horizon tones. Never on light grounds, never recolored ember, no glow.
- `dawn` state only on Challenge completion surfaces.
- Minimum 24px wide; clear space = the sun's radius.


## NavBar

Fixed 56px navigation with 24px backdrop blur and a hairline bottom border: mark + wordmark, five links, EN/ES toggle, a visible pause-motion control and the pill CTA.

## Props
- `links` (string[]): defaults to Challenge, App, Spaces, Manifesto, Team.
- `lang` (`"en"` | `"es"`), `onLang(lang)`: the toggle; ES labels run 20–25% longer and must not truncate.
- `motionPaused` (boolean), `onToggleMotion()`: the pause control is required on every page with motion.
- `ctaLabel`, `ctaHref`: pill CTA, default "Join the Challenge".
- `compact` (boolean): mobile form (under 980px). Links and toggle move to a menu; the pause control keeps its icon.

## The consumer provides
`position: sticky; top: 0` (or fixed) and the scroll offset `nav-height` for anchored sections.


## Button

Solid primary CTA with an arrow that nudges 3px on hover, plus toggle, pill and text-link variants.

## Variants
- `primary`: 48px tall, `radius-button`, `text` fill on `bg` text. One per view. Use `arrow` for forward actions ("Join the 7-Day Challenge →").
- `toggle`: 44px, `hairline-strong` border; `pressed` turns the border ember with `ember-soft` fill. For scene controls (Activate Space, Exploded view).
- `pill`: 36px, `radius-full`. Nav CTA only.
- `text`: underlined secondary link ("Read the manifesto").

## Props
`variant`, `href` (renders an `<a>`), `onClick`, `type`, `arrow`, `pressed`, `icon`.

Focus: 2px ember ring, 3px offset. Feedback is 150ms color only, never scale or bounce.


## Chip

A full-radius pill with a hairline border and a 16px ember line icon, used for feature lists ("What's inside").

## Props
- `icon`: a 16px line icon (1.3px stroke, `currentColor`).
- `children`: the label, 1–3 words.

Wrap chips in a `<ul class="pn-chips">`. On hover the hairline catches an ember spotlight (`glow-spotlight`). Chips are labels, not buttons; don't give them click handlers.


## TextColumn

An eyebrow, a 20px semibold H3 and a short paragraph, with no border or fill. Lay three across in `.pn-cols` (56px gutter, one column under 900px).

## Props
`eyebrow` (one word or a number, e.g. BLOCK, 01), `title` (a declarative line ending in a period), `children` (one or two sentences, max ~140 characters).

Used for "Why ProjectNow" and the manifesto.


## StatTile

A `surface` tile with a large measured number that tilts up to 4° toward the cursor with a faint specular sweep.

## Props
`value` (string or number; omit to show the `[—]` placeholder), `unit` (`%`, `h`), `label`.

Only publish real numbers, measured with SABAS before and after a Challenge round. The consumer runs the count-up on enter (1200ms, `ease-weight`, once). Tilt is disabled under reduced motion.


## ProfileCard

A team member card: a 1:1 photo (`radius-photo`) in grayscale that wakes to color on hover or focus, then name, role and icon links.

## Props
`photo` (url; real photography only), `name`, `role`, `links` (`[{label, href, icon}]`, each icon 16px line).

Grid: 4 columns desktop, 2 on mobile, 24px gap. No card background or border.


## Panel

The one large rounded panel per page section: `radius-panel` (24px), hairline border, max `panel-width` (1048px).

## Tones
- `surface`: stages for the sun path, the device and proof.
- `horizon`: the horizon gradient. Final CTA only. Copy stays in the top dark band; the sun and bloom sit below it.

## Props
`tone`, `className`, `style`, `children`.


## EmailCapture

An email field and a "Notify me" button, with a warm dawn focus halo (`glow-focus`) and one line of microcopy.

## Props
`id`, `label` (visually hidden, default "Email address"), `placeholder`, `cta`, `micro` (string, or `false` to hide), `onSubmit(email)`.

Promise exactly what you send: "One email when the next round opens." No pre-checked marketing boxes, no countdown pressure.


---

# Logos

The horizon mark: a half-circle sun on a horizontal line. Single ink: `text` #F4F1EC on `bg` or a horizon tone. Never place it on a light ground, never recolor it ember, never add a glow to the flat mark.

- `horizon-mark.svg` — the primary mark, transparent ground, ink #F4F1EC. Use on dark backgrounds only.
- `horizon-mark-on-black.svg` — the mark on `bg`, for avatars, app icon and favicon.
- `mark-sunset-day0.svg` — Day 0 state: the sun below the line, ink at 28%, on `horizon-1`. Challenge start screens.
- `mark-dawn-day7.svg` — Day 7 state: the full sun above the line in `dawn` on `horizon-2`. Challenge completion and the earned tee only.

Wordmark: "ProjectNow" set live in Inter 600, −0.01em, beside the mark with a 10px gap. No outlined wordmark file yet.


### Mark source (SVG)


`horizon-mark-on-black.svg`

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" fill="#0B0B0C"/><path d="M84 138a36 36 0 0 1 72 0z" fill="#F4F1EC"/><rect x="60" y="138" width="120" height="4" fill="#F4F1EC"/></svg>
```

`horizon-mark.svg`

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="72" viewBox="0 0 120 72"><path d="M24 60a36 36 0 0 1 72 0z" fill="#F4F1EC"/><rect x="0" y="60" width="120" height="4" fill="#F4F1EC"/></svg>
```

`mark-dawn-day7.svg`

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" fill="#3B2438"/><circle cx="120" cy="96" r="36" fill="#F2D4B0"/><rect x="60" y="138" width="120" height="4" fill="#F4F1EC"/></svg>
```

`mark-sunset-day0.svg`

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" fill="#16122B"/><path d="M84 142a36 36 0 0 0 72 0z" fill="#F4F1EC" fill-opacity=".28"/><rect x="60" y="138" width="120" height="4" fill="#F4F1EC"/></svg>
```

---

## Files in the package

- `README.md`, `Motion.md`, `World-3D.md` — brand book
- `tokens.json` (source of truth), `tokens.css` (CSS variables)
- `components/` — `bundle.js`, `bundle.css`, `index.d.ts`, one folder per component with guidelines and a preview
- `assets/Logos/` — the horizon mark in four states
- `gallery.html` — open in a browser to see every component live

