# House rules — cards, spreads and versus (v1)

Status: **v1, proposed for review** · 2026-12-10 · Art Director
Owner sign-off: pending greyZ. Items marked **pending** or **proposed** are not final.

The key words **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT** and **MAY** are used as in RFC 2119.

**Scope.** These rules bind every new or redesigned card, spread, chart and versus surface built from this deck for listening and recommendation, including the glitch.cards artist pages. The existing Aether Deck game views (Dex, Arena, Oracle, Forge) are out of scope until a migration is decided (see [Open decisions](#13-open-decisions-pending-greyz)). Where a rule here conflicts with older styles in `src/`, this file wins for in-scope work.

Reference mocks: [`house-rules/mocks/`](house-rules/mocks/). They use code-generated placeholder art only.

---

## 1. Purpose and tone

The deck is a way to **hand someone records**. A card is a record you can hold. A spread is a short, ordered listening suggestion. Versus is a friendly A/B. Nothing here predicts anything.

- The tone **MUST** be a dark listening room: quiet chrome, real cover art as the only colour event, one thin accent line.
- Glitch **MUST** be an accent: a hairline, used once, then gone.
- Every surface **MUST** remain usable with all motion and all glitch removed.
- Copy **SHOULD** be dry, short and specific about the music.

## 2. Card anatomy

One card object, three parts, top to bottom: **header → art window → plate**.

| Part | `md` (default) | `sm` (tight spreads) | `lg` (daily pull) |
|---|---|---|---|
| Card | 240×420 | 160×280 | 288×504 |
| Inner rail inset | 12px | 8px | 12px |
| Art window (square) | 216×216 | 144×144 | 264×264 |
| Title size | 16–18px | 14px | 20–25px |

- The card **MUST** be 1:1.75 (portrait). The art window **MUST** be 1:1.
- Frame: outer shell `surface-1`, 1px `border`, 16px radius; inner rail 1px `border`, 10px radius.
- **Header** (above the art): position numeral at left, side label (`A-SIDE` / `B-SIDE`) at right, both JetBrains Mono, uppercase, tracked.
- **Plate** (below the art, inside the rail) **MUST** hold, in order: title (Space Grotesk 700), artist, year, position meaning; it **MAY** hold a play control and a B-side mark. Empty fields **MUST** be hidden — never render `UNKNOWN`, `null`, `N/A` or a dash.
- The play control **MUST** have a 44×44px hit area (the visible mark **MAY** be 28–32px).
- Text and controls **MUST** stay inside the inner rail. Nothing from the plate **MAY** cross into the art window.
- **Back:** `surface-1` field, engraved hairlines, one small mark, one short accent bar. The back **MUST NOT** use tarot, astrology or occult symbols.
- A drop-hero card **MAY** scale the `md` card uniformly by 1.0–1.5×. Non-uniform scaling **MUST NOT** be used outside the flip.
- Spread position labels **SHOULD** sit outside the card (above or below) so they remain visible face-down.

## 3. Composition and cover-art integrity

Cover art is the work. The frame serves it.

- Cover art **MUST NOT** be cropped, recoloured, filtered, blended, blurred, masked, rotated, or written on.
- The art window **MUST** use `object-fit: contain`. `object-fit: cover` **MUST NOT** be used. Non-square art gets `bg` bars.
- No type, texture, scanline, gradient, badge or glitch **MAY** sit on art pixels. Captions go in the plate or under the tile.
- A missing or unsafe image **MUST** fall back to a dark plate with one short line (e.g. “No cover loaded.”), not a broken-image icon.
- One viewport of full-size cards **MUST NOT** hold more than five.
- **Chart tiles** (below `sm`, and every chart): square art with a caption **under** the tile — two-digit mono rank, title, artist · year. Tiles **MUST** be equal size, at least 120px, in one consistent gap.

## 4. Spreads

**v1**

| Spread | Cards | Positions |
|---|---|---|
| Daily pull | 1 (`lg`) | I, one to play |
| Three-card (default) | 3 (`md`) | I Influence · II The record · III Next |
| 3×3 chart | 9 tiles | ranks 01–09, read row by row |
| Versus 1v1 | 2 (`md`) + centre column | left / right |

**v1.1** (not in v1): Starter pack (5: Aim, Root, The record, Next, Also try), 4×4 chart, Bracket (max eight seeds).

- Spreads **MUST** read left to right, top to bottom, and DOM order **MUST** match visual order.
- Spreads larger than v1.1 (e.g. a 10-card cross, brackets over eight seeds) **MUST NOT** ship.
- **Versus:** the centre column holds a short prompt, two vote controls and two queue controls. It **MAY** show a real `stat` or `gauge` (tempo, year) only when the data is real. A chosen side gets a 1px `accent` rail and a text state (“Selected”). Crowns, glows, scores painted on covers and win animations **MUST NOT** be used.
- Votes and results are session or app state. They **MUST NOT** be written onto the card or the art.

## 5. B-side

- A **B-side** is the deeper cut or the alt pick, from the same artist or an adjacent one.
- A B-side card **MUST** carry a `B-SIDE` label in the header and **SHOULD** say what it is in the plate (e.g. “Next · deeper cut”).
- A B-side card **MAY** use `border-strong` on the rail.
- The art **MUST** stay upright. Nothing is inverted, rotated or recoloured. Colour or tilt alone **MUST NOT** carry the B-side meaning.

## 6. Language rules

- Public UI **MUST NOT** say “tarot”, “oracle”, “fortune”, “reading”, “destiny” or “prophecy”. Use **deck, pull, spread, card, chart, versus, listen, queue**. Internal and repo naming **MAY** say tarot.
- Copy **MUST NOT** predict events, outcomes or the future, and **MUST NOT** present a shuffle as fate. A draw is a listening suggestion.
- Copy **MUST NOT** make health, wellbeing, mood-repair, sleep or therapeutic claims.
- Labels **MUST** be plain language. Jargon, in-jokes and bait formats (greentext, “starter pack vs normie”) **MUST NOT** appear.

## 7. Visual tokens

Dark-first. Text contrast is measured on `bg`.

| Token | Value | Notes |
|---|---|---|
| `bg` | `#07090C` | page |
| `surface-1` | `#0E1116` | card, player |
| `surface-2` | `#161B22` | raised controls |
| `border` | `#1F2630` | hairlines |
| `border-strong` | `#2A313B` | B-side rail, hover |
| `text` | `#ECE6E8` | 16.19:1 |
| `muted` | `#8B919A` | 6.28:1 |
| `accent` | `#7FD1C1` | 11.19:1 · the default and only approved accent |
| `accent-ink` | `#07090C` | text on accent |
| `split-red` | `#FF5A4E` | **proposed** · glitch split only (§8), never text or fill |
| `d01-cyan` | `#00FFF9` | **pending greyZ (D-01)** · not for ship |
| `d01-magenta` | `#FF2D6F` | **pending greyZ (D-01)** · not for ship |

- One accent per surface. Pending tokens **MUST NOT** ship until greyZ approves D-01.
- Type: Space Grotesk (titles, body) and JetBrains Mono (numerals, labels, metadata) — **proposed** font lock. Body 16px / 1.5.
- Motion tokens: `fast` 120ms, `base` 200ms, `slow` 400ms; ease `cubic-bezier(0.2, 0, 0, 1)`.
- Elevation is a hairline (`0 0 0 1px border`), not a shadow stack. The player **MAY** use one soft upward shadow.
- Gold, foil, rarity tiers, rarity glows, crowns, halos and stat blocks (ATK/DEF, HP, power) **MUST NOT** be used.

## 8. Glitch-accent rules

The only glitch is a **hairline RGB split**: the frame line drawn twice more, offset horizontally in `accent` and `split-red`.

- Offset **MUST** be 1–2px. Opacity of each ghost **SHOULD** be 0.5–0.8.
- It **MAY** appear only on: the card frame line during a flip; a focus ring; the drop-hero card frame (hype only).
- It **MUST NOT** touch cover-art pixels, body text, or the player.
- Timing: once per trigger, ≤400ms, then settled. It **MUST NOT** loop or idle.
- In hype mode, a static 1px split **MAY** remain on the hero card frame after entry.
- The focus split is decoration on top of the focus ring. It **MUST NOT** replace the 2px solid ring.
- CRT overlays, scanlines, noise fields, invert flashes, screen shake and impact flashes **MUST NOT** be used.

**Hype mode** is scoped to the **drop hero** and the **landing feature** only. Everything else is archival. Hype **MAY** add: a 1px `accent` outer rail, one static ambient accent wash behind the hero card (≤16% opacity, never over art or chrome), and one displaced signal line that stays clear of text. The hype window's start and end are greyZ's call.

## 9. Motion and accessibility

**Motion**
- Flip / reveal: one Y-flip, ≤400ms, `ease`, once. No hover wobble, no repeat.
- Shuffle: one stagger across the backs, ≤400ms total, then deal. It **MUST NOT** repeat.
- Deal / enter: ≤200ms fade or short rise, staggered ≤80ms; finished before the user can interact.
- Idle loops, ambient animation and parallax **MUST NOT** be used.
- `prefers-reduced-motion: reduce` **MUST** win: no rotation, no stagger, no split motion; reveal is a crossfade ≤200ms or an instant swap; votes are instant.

**Persistent player**
- The player **MUST** persist across spreads and page changes, and **MUST** never animate (progress and state updates are not motion: no easing, pulse or glitch).
- A play control on a card **MUST** add the track to the queue; it **MUST NOT** start a separate on-card player.
- The player **MUST** be keyboard-operable and respect `safe-area-inset-bottom`.

**Accessibility**
- Text **MUST** meet WCAG 2.2 AA (4.5:1 body, 3:1 large text and UI). Current tokens exceed it.
- Every control **MUST** show a 2px solid `accent` focus ring with 2px offset. It **MUST NOT** be removed.
- Roman numerals **MUST** carry a plain-language `aria-label` and tooltip, e.g. `aria-label="I, influence"`.
- Face-down cards **MUST** have an accessible name (e.g. “Card II, face down, press to reveal”).
- Cover images **MUST** have alt text naming the release and artist.
- Meaning **MUST NOT** rely on colour, tilt or motion alone.

## 10. Licensing

- Fonts **MUST** be SIL OFL-1.1 (Space Grotesk, JetBrains Mono), self-hosted, with licence texts shipped.
- Cover art **MUST** be used only as shipped by the rights holder, for the release it belongs to.
- Real people's likenesses **MUST NOT** appear in generated, illustrated or placeholder imagery.
- Work **MUST NOT** imitate the style of living studios, illustrators or creators, and **MUST NOT** reuse published tarot deck art (including Rider-Waite-Smith).
- Placeholder art **MUST** be abstract, code-generated, and labelled “placeholder”.

## 11. Fork-work boundary (rust-app-core)

- Spread, versus and chart layouts are **fork work** in glitch-cards, built on top of rust-app-core and proposed there as new kinds or extensions (placement documents for `spread`, `chart`, `versus`).
- Until then, cards compose rust-app-core's closed kinds (`hero`, `stat`, `list`, `form`, `note`, `gauge`, `media`) and **MUST** respect its caps.
- Nothing **MAY** be upstreamed to rust-app-core without a separate yes from greyZ.

## 12. Locked decisions (2026-12-10, Art Director)

1. B-side = deeper cut or alt pick; `B-SIDE` label; art upright.
2. v1 spreads: daily pull, three-card (default), 3×3 chart, versus 1v1. v1.1: starter pack, 4×4, bracket.
3. Public UI never says “tarot”.
4. Roman mono numerals for positions, with plain-language aria-labels and tooltips; chart ranks 01–09.
5. Spread / versus / chart are glitch-cards fork work; no upstreaming without a separate yes.
6. Hype scoped to the drop hero and landing feature; archival everywhere else.
7. Motion: one flip ≤400ms, one stagger, no idle loops, crossfade under reduced motion, a still persistent player whose play adds to the queue.

## 13. Open decisions (pending greyZ)

1. **D-01 accents** — cyan `#00FFF9` / magenta `#FF2D6F`. Default stays teal `#7FD1C1`.
2. **Persona accents** — proposed: every persona on teal until D-01, then one accent each.
3. **Font lock** — proposed: Space Grotesk + JetBrains Mono.
4. **`split-red`** `#FF5A4E` — proposed glitch-only token.
5. **Hype window** — when it opens and closes.
6. **Migration of existing views** — whether and when Dex / Arena / Oracle / Forge adopt these rules.
