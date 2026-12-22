# Teahouse Design System

The visual foundation of 茶馆接龙 – Chinese Word Chain. Every screen, dialog and notification should look as if it belongs in the same traditional Chinese teahouse at dusk, where friends play Mahjong.

- **Tokens:** `src/design/tokens.css` (the only place where colours, sizes, shadows and durations are defined)
- **Components:** `src/components/teahouse/` – import everything from `@/components/teahouse`
- **Live preview (development only):** run `npm run dev` and open <http://localhost:3000/dev/design-system>. It answers 404 in production and is linked from nowhere.
- **Status:** Phase 0. The system exists and is approved visually before screens are migrated. The existing main menu, game table and older dialogs have **not** been changed yet.

## 1. Visual identity

| Element | Rule |
|---|---|
| Wood | Dark reddish-brown, polished. Backgrounds and panels. |
| Gold | Antique gold for borders, ornaments, focus rings and numbers. Never neon: glows are soft and short. |
| Ivory and parchment | Warm paper for inputs and long reading; ivory text on wood. |
| Jade | Deep green for the primary action and the Mahjong mat and tile bases. |
| Cinnabar | Deep red, only for errors and destructive actions. |
| Light | Warm lantern light: soft shadows and depth, no harsh gradients. |
| Type | One serif stack (Songti SC, Noto Serif SC, STSong, Georgia). Chinese characters are never below 16 px in gameplay. |
| Icons | Line icons from `TeahouseIcon`. **No emoji in the interface.** |

Avoid: generic grey cards, bright primary colours (pure red, blue, orange), neon glows, emoji icons, mixed button shapes, flat unrelated styles.

## 2. Design tokens

All tokens are CSS variables with the prefix `--tea-` (`src/design/tokens.css`). Use `var(--tea-…)` in CSS modules; never hard-code a colour, radius, shadow or duration that has a token. The preview page shows every colour live. `tests/design-tokens.test.ts` checks the contrast of every text/background pair that the components use.

| Group | Tokens | Notes |
|---|---|---|
| Wood | `--tea-wood-950 … 600` | 900 = page background `#2a130a` |
| Gold | `--tea-gold-700 … 200` | 600 = standard border `#b98a43`, 400 = focus ring, 300 = numbers on wood |
| Ivory / parchment | `--tea-ivory`, `-ivory-bright`, `-parchment-top/bottom`, `-ink`, `-ink-soft`, `-muted` | ink on parchment, ivory on wood |
| Jade | `--tea-jade-900 … 400` | 500 = primary button, 800 = mat felt |
| Cinnabar | `--tea-cinnabar-800 … 300` | 300 = error text on wood |
| Typography | `--tea-font-serif`, `--tea-text-xs … display`, `--tea-weight-*`, `--tea-leading-*` | sizes 12 / 14 / 16 / 18 / 22 / 26 / 32 / 44 |
| Spacing | `--tea-space-1 … 12` | 4 px grid (4, 8, 12, 16, 20, 24, 32, 48) |
| Radii | `--tea-radius-sm 8`, `md 12`, `lg 16` (buttons, inputs), `xl 24` (panels, dialogs), `pill` | |
| Gold borders | `--tea-border-gold` (2 px), `-gold-thick` (3 px), `-gold-thin` (1 px, translucent) | |
| Surfaces | `--tea-surface-wood`, `-wood-panel`, `-wood-translucent`, `-parchment`, `-jade`, `-jade-raised`, `-cinnabar`, `-gold` | gradients, subtle |
| Shadows | `--tea-shadow-raised`, `-pressed`, `-panel`, `-dialog`, `-inset`, `-groove`, `-gold-glow`, `-jade-trim` | soft depth |
| Control sizes | `--tea-button-h 56`, `-button-h-sm 46`, `-icon-button 44`, `-touch-min 44`, `-input-h 56` | nothing tappable is smaller than 44 px |
| Motion | `--tea-duration-fast 150ms`, `-base 200ms`, `-slow 300ms`, `-tile 500ms`, `--tea-ease` | respect `prefers-reduced-motion` |
| Breakpoints | `--tea-bp-phone-small 375`, `-phone 430`, `-tablet 768`, `-desktop 1280`, `--tea-content-max 34rem` | CSS variables cannot be used in `@media`, so write the number; short screens: `max-height: 620px` (portrait) |
| Wood texture | `--wood-grain` (in `globals.css`) | |
| Layers | `--tea-z-chrome`, `--tea-z-dialog` | |

The existing Tailwind colour names (`slate`, `emerald`, …) are re-tinted to the teahouse palette in `globals.css`. Do not rely on them for new work; use the components and tokens.

## 3. Component catalogue

```tsx
import { TeahouseScreen, TeahousePanel, TeahouseButton, TeahouseInput, TeahouseDialog,
         TeahouseNotification, TeahousePlayerRow, TeahouseStat, TeahouseProgress,
         TeahouseEmptyState, TeahouseCheckbox, TeahouseToggle, TeahouseIcon } from '@/components/teahouse';
```

| Component | Purpose | Key props |
|---|---|---|
| **TeahouseScreen** | Page shell: dusk scene (or plain wood), optional hanging sign, round back and music buttons, safe areas, keyboard-aware height (`--app-height`, hides the sign when the keyboard is open), scrolling content column | `title`, `subtitle`, `scene="dusk\|wood"`, `backHref` / `onBack`, `music`, `wide` |
| **TeahousePanel** | Surface: polished wood, translucent wood, or ivory parchment, optionally with gold corner brackets | `variant="wood\|translucent\|parchment"`, `ornaments`, `padding`, `as` |
| **TeahouseButton** | The one button. Jade primary, wooden secondary, cinnabar danger, gold reward, round icon. Hover, pressed, focus-visible and disabled states. Renders a link when given `href` | `variant`, `size="md\|sm"`, `fullWidth`, `href`; icon buttons need `aria-label` |
| **TeahouseInput** | Warm ivory field with gold focus ring, error state and room-code variant. IME-safe: `onEnter` ignores Enter while a Chinese candidate is being chosen; autocorrect off | `label`, `hint`, `error`, `variant="text\|code"`, `onEnter` (+ all input props, ref forwarded) |
| **TeahouseDialog** | One modal for confirmations and information: dimmed scene, wooden frame, title, content, stacked actions. Focus trap, Escape, focus restore | `open`, `onClose`, `title`, `description`, `actions`, `tone="default\|danger"`, `placement="center\|bottom"`, `dismissible`; mark the safe default with `data-autofocus` |
| **TeahouseNotification** | Inline notice with a round icon: jade success, cinnabar error, gold reward, neutral info. Errors use `role="alert"` | `tone`, `title`, children (detail), `onClose` |
| **TeahousePlayerRow** | Wooden nameplate for one seat, with number, name, host tag, "you" dot, active highlight, optional avatar, empty seat | `index`, `name` (omit = empty seat), `host`, `isYou`, `active`, `out`, `avatarSrc`, `trailing` |
| **TeahouseStat** | Plaque with one statistic; lives as hearts | `label`, `value`, `lives={{current,max}}`, `tone`, `size` |
| **TeahouseProgress** | Gold (or jade) inlay bar for timers and loading; cinnabar when low; endless when `value` is omitted | `value` 0–1, `tone`, `low`, `label` |
| **TeahouseEmptyState** | Illustrated tile, one sentence, one action | `art`, `title`, children, `action` |
| **TeahouseCheckbox** | Real checkbox, carved box with gold tick; whole row is the target | children = label (+ input props) |
| **TeahouseToggle** | Switch for settings, `role="switch"` | `checked`, `onChange`, children = label |
| **TeahouseIcon** | Line icons: back, close, check, cross, info, star, heart, heart-empty, plus, sound, sound-off | `name`, `size` |

### Existing components that stay (reused, not duplicated)

| Component | Where | Use |
|---|---|---|
| `TeahouseTable` | `src/components/TeahouseTable.tsx` | The game table (score plank, timer, mat, tiles, input). Do not rebuild it. |
| `HangingSign` | `src/components/HangingSign.tsx` | The wooden title sign (used by `TeahouseScreen` and the table). |
| `MahjongTile`, `MahjongMat` | `src/components/` | A character on a physical tile; the jade felt mat. |
| `TileMenu` | `src/app/page.tsx` | Three illustrated Mahjong tiles as menu choices (main, Training, Online). |
| `ModeTiles` | `src/components/ModeTiles.tsx` | The crane/phoenix selector, hidden in V1 (see below). |

### Usage examples

```tsx
// A page
<TeahouseScreen title="茶馆接龙" subtitle="My Vocabulary" backHref="/" scene="wood">
  <TeahousePanel variant="parchment" ornaments padding="lg">…</TeahousePanel>
</TeahouseScreen>

// A confirmation
<TeahouseDialog open={open} onClose={() => setOpen(false)} tone="danger" title="Quit game?"
  description="Your current progress will be lost."
  actions={<>
    <TeahouseButton variant="danger" fullWidth onClick={quit}>Quit game</TeahouseButton>
    <TeahouseButton variant="secondary" fullWidth data-autofocus onClick={() => setOpen(false)}>Cancel</TeahouseButton>
  </>} />

// Word input with a notice above it
<TeahouseNotification key={attempt} tone="error" title="Not found in the dictionary" />
<TeahouseInput value={word} onChange={e => setWord(e.target.value)} onEnter={submit} lang="zh-CN" />
```

## 4. Assets

| Asset | Location |
|---|---|
| Teahouse scene (window, town at dusk, table) | `public/art/menu-background.webp` |
| Hanging sign | `public/art/menu-sign.webp` |
| Menu tiles: dragon (Play Online), bamboo panda (Training), turtle (My Vocabulary) | `public/art/tile-dragon-gold.webp`, `tile-bamboo-panda.webp`, `tile-turtle.webp` |
| Training tiles: tiger, mouse, monkeys | `tile-tiger.webp`, `tile-mouse.webp`, `tile-monkeys.webp` |
| Online tiles: lion, ox, horse | `tile-lion-gold.webp`, `tile-ox.webp`, `tile-horse.webp` |
| Selector tiles (V1: hidden): crane, phoenix | `tile-crane.webp`, `tile-phoenix.webp` |
| Sounds and music | `public/sounds/`, `public/music/` |

Not yet available (needed by later phases, **not drawn by us**): a painted mat with peonies, bamboo and koi; a teacup with steam; an empty ivory tile with jade back; a game-specific scene with a plain wooden table; extra animal tiles for new menus (for example an empty-state tile per page).

## 5. Rules for future UI work

1. **Read this file before building or changing any UI.** Reuse a shared component whenever one fits. If none fits, extend the shared component or add a new one to the system first, then use it.
2. **Tokens only.** No hex colours, pixel radii, shadows or durations in feature code when a `--tea-*` token exists. A new value needs a new token (and a row here).
3. **One component per job.** One dialog, one button, one notification. Do not write a second modal, a custom grey card or an ad-hoc `className="bg-slate-800 …"` box.
4. **Colour meaning is fixed:** jade = main action, wood = secondary, cinnabar = error or destructive, gold = reward and accent. Never use bright primaries, neon or emoji icons.
5. **Touch targets are at least 44 × 44 px**, text contrast at least 4.5:1 (checked by `npm test` for the token pairs), visible keyboard focus on everything interactive, motion respects `prefers-reduced-motion`.
6. **Mobile portrait first.** Check 375 × 667, 390 × 844, 430 × 932, 768 × 1024 and 1280 × 800; no horizontal scrolling; the keyboard never covers the input and its action.
7. **Chinese text** is live text, never baked into images; use `lang="zh-CN"`, keep IME composition intact (use `TeahouseInput`'s `onEnter`).
8. **Artwork:** do not generate or draw replacement artwork. Ask for the asset; list what is missing in your report.
9. **Add every new component to the preview page** (`src/app/dev/design-system/DesignSystemPreview.tsx`) in all its states, and to the catalogue above.
10. **Keep game logic out of the design system.** Components render; screens decide.

## 6. Product decision for V1 (already implemented)

Learner and Advanced are hidden from every screen for the first release. `RULESET_CHOICE = false` in `src/lib/features.ts`; `effectiveChainMode()` forces the Standard ruleset in the client, the game page and the server, so old links, old clients and saved rooms get no Advanced bonuses. Advanced scoring and `ModeTiles` stay in the code for a later release. Play vs Computer and Pass & Play start directly from their tile.

## 7. Migration plan (not started)

Phase 0 (this): tokens, components, preview. Next, after visual approval: dialogs and notifications first, then game over and review pages, then room name entry, loading and connection states, the lobby, vocabulary and flashcards, the 404 page. See `design-audit/UI-AUDIT.md`.
