# Teahouse Design System

The visual foundation of MandoMino (Chinese Word Chain; until 24.12.2026 called 茶馆接龙). Every screen, dialog and notification should look as if it belongs in the same traditional Chinese teahouse at dusk, where friends play Mahjong.

- **Tokens:** `src/design/tokens.css` (the only place where colours, sizes, shadows and durations are defined)
- **Components:** `src/components/teahouse/` – import everything from `@/components/teahouse`
- **Live preview (development only):** run `npm run dev` and open <http://localhost:3000/dev/design-system>. It answers 404 in production and is linked from nowhere.
- **Status:** Phase 0 plus the visual refinement 0.1 (see section 8). The look is approved before screens are migrated. The existing main menu, game table and older dialogs have **not** been changed yet.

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

Use the wooden “Main menu” plaque for links from the top-level mode menus and the round back control within a screen or game flow. Label the control for the screen or action it opens.

## 2. Design tokens

All tokens are CSS variables with the prefix `--tea-` (`src/design/tokens.css`). Use `var(--tea-…)` in CSS modules; never hard-code a colour, radius, shadow or duration that has a token. The preview page shows every colour live. `tests/design-tokens.test.ts` checks the contrast of every text/background pair that the components use.

| Group | Tokens | Notes |
|---|---|---|
| Wood | `--tea-wood-950 … 500` | warm reddish brown; 950 = recessed grooves, 500 = lit edge of a raised piece |
| Places | `--tea-medal-silver`, `--tea-medal-bronze` | second and third place on a result list: quiet pewter and bronze, never bright; first place uses gold |
| Gold | `--tea-gold-800 … 200`, `-edge-light`, `-edge-deep` | 600 = standard border `#a97f3d`, 400 = focus ring and the crown, 300 = numbers on wood. Metallic edges: `--tea-gold-metal` (strong, important actions and selection) and `--tea-gold-metal-quiet` (panels, dialogs) |
| Ivory / parchment | `--tea-ivory`, `-ivory-bright`, `-parchment-top/bottom`, `-ink`, `-ink-soft`, `-ink-faint` (placeholders), `-muted` | ink on parchment, ivory on wood |
| Jade | `--tea-jade-900 … 400`, `-glow` | richer polished jade: 500 = primary button, 800 = mat felt, 400 = the current user; `--tea-gloss` is the upper-edge reflection |
| Cinnabar | `--tea-cinnabar-900 … 300`, `--tea-cinnabar-metal` | deep traditional red: 700 = destructive button, 400 = quiet outlines, 300 = error text on wood |
| Typography | `--tea-font-serif`, `--tea-text-xs … display`, `--tea-weight-*`, `--tea-leading-*` | sizes 12 / 14 / 16 / 18 / 22 / 26 / 32 / 44 |
| Hanzi font | `--tea-font-hanzi` = Teahouse Kai, then the serif stack | **only** the large Hanzi of the vocabulary (rows 27 to 40 px in Medium, the word dialogs 52 px in Regular). A character the font does not have falls back to the serif stack, so nothing shows as an empty box. Pinyin, translations and every other screen stay in the serif stack |
| Spacing | `--tea-space-1 … 12` | 4 px grid (4, 8, 12, 16, 20, 24, 32, 48) |
| Radii | `--tea-radius-sm 8`, `md 12`, `lg 16` (buttons, inputs), `xl 24` (panels, dialogs), `pill` | |
| Gold borders | `--tea-border-gold` (2 px), `-gold-thick` (3 px), `-gold-thin` (1 px, translucent) | |
| Surfaces | `--tea-surface-wood`, `-wood-panel`, `-wood-translucent`, `-nameplate`, `-parchment`, `-jade`, `-jade-raised`, `-cinnabar`, `-gold`; fills `--tea-fill-gold/jade/cinnabar` | single-value gradients so they can be layered with the grain and a metal edge |
| Shadows | `--tea-edge-lit`, `-edge-dark`, `--tea-shadow-wood-raised`, `-recessed`, `-panel`, `-dialog`, `-inset`, `-groove`, `-gold-glow`, `-jade-button`, `-cinnabar-button`, `-gold-button`, `-wood-button`, `-button-pressed` | raised pieces have a lit top edge, recessed ones a dark inner edge |
| Control sizes | `--tea-button-h 56`, `-button-h-sm 46`, `-icon-button 44`, `-touch-min 44`, `-input-h 56` | nothing tappable is smaller than 44 px |
| Motion | `--tea-duration-fast 150ms`, `-base 200ms`, `-slow 300ms`, `-tile 500ms`, `-count 900ms` (a score counting up), `--tea-ease` | respect `prefers-reduced-motion` |
| Breakpoints | `--tea-bp-phone-small 375`, `-phone 430`, `-tablet 768`, `-desktop 1280`, `--tea-content-max 34rem` | CSS variables cannot be used in `@media`, so write the number; short screens: `max-height: 620px` (portrait) |
| Wood texture | `--tea-wood-grain-soft` (a softened version of the existing `--wood-grain` from `globals.css`) | procedural grain only; a real wood texture is a missing asset |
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
| **TeahouseScreen** | Page shell: dusk scene (or plain wood), optional hanging sign, round back and music buttons, safe areas, keyboard-aware height (`--app-height`, hides the sign when the keyboard is open), scrolling content column | `title`, `subtitle`, `scene="dusk\|wood"`, `backHref` / `onBack`, `music`, `wide`, `fill` (the content does not scroll as a page; it lays itself out and scrolls inside) |
| **TeahousePanel** | Surface: rosewood-textured wood, translucent wood, or ivory parchment, optionally with gold corner brackets | `variant="wood\|translucent\|parchment"`, `ornaments`, `padding`, `as` |
| **TeahouseButton** | The one button. Jade primary (a nine-slice picture with pressed and disabled states), wooden secondary, cinnabar danger, gold reward, round icon. Hover, pressed, focus-visible and disabled states. Renders a link when given `href` | `variant`, `size="md\|sm"`, `fullWidth`, `href`; icon buttons need `aria-label` |
| **TeahouseInput** | Warm ivory field with gold focus ring, error state and room-code variant. IME-safe: `onEnter` ignores Enter while a Chinese candidate is being chosen; autocorrect off | `label`, `hint`, `error`, `variant="text\|code"`, `onEnter` (+ all input props, ref forwarded) |
| **TeahouseCodeInput** | The room code on four Mahjong tiles (ivory face, jade base). One real text field lies invisibly over the row, so typing, pasting, deleting, autofill, the phone keyboard and screen readers behave as with a plain field; the tiles only show what it holds, and the tile at the cursor has a golden edge. The cursor always stays at the end. Used by the Join Room dialog; `normalizeRoomCode()` in `lib/roomCode.ts` cleans the text | `value`, `onChange(raw)`, `label`, `length` (4), `onEnter` (+ input props, ref forwarded; `data-autofocus` for the dialog) |
| **TeahouseSeats** | The seats of a game table: small wooden plates with name, score, lives (hearts), missed turns (crosses) or a word ("out", "offline"). One to four seats in one row, five to ten (the online maximum) in two rows of five, so every seat is always in view. Whose turn: gold edge, glow and a gold pennant on the top edge (a shape, readable without colour; `aria-current` and hidden text for screen readers). You: jade plate and dot. Eliminated: dimmed | `seats: { key, name, score, isYou, active, out, lives, strikes, note }[]`, `label` |
| **TeahouseDialog** | One modal for confirmations and information: dimmed scene, wooden frame, title, content, stacked actions. Focus trap, Escape, focus restore | `open`, `onClose`, `title`, `description`, `actions`, `tone="default\|danger"`, `placement="center\|bottom"`, `dismissible`, `corners` (fine gold brackets in the four corners, for a dialog that is a task of its own); mark the safe default with `data-autofocus` |
| **TeahouseNotification** | Inline notice with a round icon: jade success, cinnabar error, gold reward, neutral info. Errors use `role="alert"` | `tone`, `title`, children (detail), `onClose`, `trailing` (a value on the right, e.g. the points "+14" in gold), `compact` (one tight row for the game table) |
| **TeahousePlayerRow** | Wooden nameplate picture (nine-slice) for one seat: brass number disc, name (ellipsis for long names), golden crown picture for the host, jade-inlaid plate for the current user, gold glow for whose turn it is, optional avatar, understated dashed empty seat | `index`, `name` (omit = empty seat), `host`, `isYou`, `active`, `out`, `avatarSrc`, `trailing` |
| **TeahouseStat** | Plaque with one statistic; lives as hearts | `label`, `value`, `lives={{current,max}}`, `tone`, `size` |
| **TeahouseProgress** | Inlay bar. `tone="timer"` is the game clock in three equal thirds (jade ×3, gold ×2, cinnabar ×1); gold or jade for other progress; cinnabar when `low`; endless when `value` is omitted | `value` 0–1, `tone` (`gold`, `jade`, `timer`), `low`, `label` |
| **TeahouseEmptyState** | Illustrated tile, one sentence, one action | `art`, `title`, children, `action` |
| **TeahouseCheckbox** | Real checkbox, carved box with gold tick; whole row is the target | children = label (+ input props) |
| **TeahouseToggle** | Switch for settings, `role="switch"` | `checked`, `onChange`, children = label |
| **TeahousePlayerRow** (result lists) | The same nameplate in a result list: `winner` gives the antique-gold edge and wash, `place` 1 / 2 / 3 turns the number disc gold, pewter or bronze | `winner`, `place` |
| **TeahouseResultsScreen** | The page every game ends on. Sign "比赛结果 / MATCH RESULTS" (or "练习完成 / PRACTICE COMPLETE"), outcome, ranking, actions, statistics, vocabulary review. Phone: one column with the actions pinned to the bottom. 900 px and wider: outcome, ranking and actions left, statistics and vocabulary right. Phone held sideways: outcome and actions left, ranking right | `kind="competitive\|practice"`, `header`, `board`, `stats`, `review`, `actions`, `onBack` |
| **TeahouseResultHeader** | The outcome under the sign. Same size for every tone: victory = restrained gold edge, title and rule; defeat = calm wood with a kind line; draw and practice = neutral | `tone="victory\|defeat\|draw\|practice"`, `title`, `detail`, `meta`, `encouragement` |
| **TeahouseLeaderboard** | The final ranking on nameplates: gold winner, jade for you, medal discs for places 1–3, hearts or missed turns, "out" tag, a score that counts up once. Ten players; on wide screens the list scrolls inside its frame | `entries: LeaderboardEntry[]`, `title` |
| **TeahouseResultStats** | Statistics as gold-numbered plaques; `hero` shows a big count-up number (the final score of a practice round) | `stats`, `hero`, `title` |
| **TeahouseWordReview** | The vocabulary page: ivory parchment, characters first, pinyin with tone marks, meaning, HSK level, "Saved" mark, ticking with `TeahouseCheckbox`, Select all, jade "Save Selected Words (X)", a notice after saving. Long lists scroll inside the page. Controlled: the parent owns the selection and the storage | `words`, `selected`, `alreadySaved`, `onToggle`, `onToggleAll`, `onSave`, `notice`, `vocabularyHref`, `id` |
| **TeahouseScroll** | A Chinese hanging scroll for reading (instructions, achievements, the vocabulary). The picture is a nine-slice: both rollers, the gold borders and the mountains keep their proportions at every size, only the paper grows. The content scrolls natively inside the paper (touch, wheel, keyboard; the paper is a focusable region); a jade thumb on a gold track (draggable with a mouse) shows the position and only appears when there is more to read. Unrolls from the upper roller when it first appears (460 ms, never with reduced motion) | `label` (accessible name), `viewportRef`, `unroll`, `className`; give it a parent that is a flex column with a defined height |
| **TeahouseVocabularyRow** | One word on the scroll: characters large in dark ink, pinyin and translation beside them, a quiet three-dot menu, a fine ink rule. No card. Words of four or more characters get a line of their own; sizes shrink with length; can hide pinyin and translation and reveal them per word | `hanzi`, `pinyin`, `meaning`, `showPinyin`, `showTranslation`, `revealed`, `onToggleReveal`, `onMenu`; use inside a `<ul>` |
| **TeahouseSearchField** | Compact ivory search field with a magnifying glass and a clear button; IME-safe (`onComposing`), 44 px high | `value`, `onChange`, `onClear`, `label`, `onComposing` |
| **TeahouseIcon** | Line icons: back, close, check, cross, info, star, heart, heart-empty, plus, sound, sound-off, crown, search, sliders, dots, cards | `name`, `size` |

### Existing components that stay (reused, not duplicated)

| Component | Where | Use |
|---|---|---|
| `TeahouseTable` | `src/components/TeahouseTable.tsx` | The game table (score plank, countdown, word mat, tiles, input, word history). Do not rebuild it. |
| `HangingSign` | `src/components/HangingSign.tsx` | The wooden title sign (used by `TeahouseScreen` and the table). |
| `MahjongTile`, `MahjongMat` | `src/components/` | A character on a physical tile; the jade felt mat. |
| `TileMenu` | `src/app/page.tsx` | Three illustrated Mahjong tiles as menu choices (main, Training, Online). |
| `ModeTiles` | `src/components/ModeTiles.tsx` | The crane/phoenix selector, hidden in V1 (see below). |

### Usage examples

```tsx
// A page
<TeahouseScreen title={GAME_NAME} subtitle="My Vocabulary" backHref="/" scene="wood">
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
| **Vocabulary scroll and turtle tile** (Phase 3, WebP converted from the delivered PNGs, originals untouched) | `public/art/teahouse/vocabulary-scroll.webp` (1122 × 1402, transparent: rollers, gold borders, parchment, mountains; nine-slice 131 / 136 / 317 / 136 source pixels, token `--tea-art-scroll`) and `turtle-scroll.webp` (700 × 1007, the My Vocabulary Mahjong tile; replaces `tile-turtle.webp`, which stays in the folder, unused) |
| **Parchment texture** (Phase 3.1) | `public/art/teahouse/parchment.webp` (1024 × 1024, opaque, seamless, 35 KB from a 1.2 MB PNG; token `--tea-art-parchment`). Repeated at its own size (never scaled) as the central paper of `TeahouseScroll`, fading out under the upper roller and into the mountains so it meets the picture's own paper colour without a seam |
| **Teahouse Kai font** (Phase 3.1) | `public/fonts/teahouse-kai/`: LXGW WenKai Regular (400) and Medium (500), **SIL Open Font License 1.1**, release v1.530 from github.com/lxgw/LxgwWenKai, subset to the 6273 simplified vocabulary characters (every character of every dictionary word) and renamed "Teahouse Kai" (the licence reserves the original name). Five WOFF2 chunks per weight (`core` = the 846 characters of HSK words, about 190 KB; four more of about 340 to 410 KB), declared with `unicode-range` in the generated `src/design/fonts.css`, so a page only downloads the chunks whose characters it shows. `OFL.txt`, `sources.txt` (URLs and SHA-256 of the originals) and `coverage.json` stay beside the files; `scripts/fonts/` holds the scripts and `hanzi.txt` to rebuild them |
| **HSK levels** | `public/hsk-levels.json` (12 KB): the HSK level of every dictionary word that has one, written by `node scripts/build-hsk-levels.mjs` from `dictionary.json` (same last-entry-wins rule as `lookupWord`). A test checks that it still agrees with the dictionary, so there is one HSK classification only |
| **Teahouse artwork** (8 WebP files, converted from the delivered PNGs) | `public/art/teahouse/`: `rosewood.webp` (1024 × 1024, opaque, seamless), `jade.webp`, `jade-pressed.webp`, `jade-disabled.webp` (700 × 150), `nameplate.webp`, `nameplate-jade.webp`, `nameplate-gold.webp` (1200 × 160), `host-crown.webp` (128 × 128). Only `tokens.css` and two components know these file names (see below) |
| Sounds and music | `public/sounds/`, `public/music/` |

**How the artwork is used** (central tokens in `src/design/tokens.css`, `--tea-art-*`):

| Picture | Where | How |
|---|---|---|
| Rosewood | `TeahousePanel` (`wood`, `translucent`), `TeahouseDialog`, `TeahouseResultHeader` | a quiet layer (`rosewood.module.css`, `composes: rosewood`): 512 px tiles at 40 % opacity over the existing wood colour. Parchment, inputs and the painted scene are untouched. Without the picture the old colour remains |
| Jade buttons | `TeahouseButton` `variant="primary"` (Start Game, Play Again, Enter Room, Save Selected Words, Got it …) | the picture is the button's `border-image` (nine-slice, 74 / 75 px slices): rounded ends never stretch, the label stays live HTML, native button, focus ring and disabled logic unchanged. `:active` swaps to `jade-pressed`, `:disabled` / `aria-disabled` to `jade-disabled`; the size, margin and hit area are identical in every state. No second bevel, gradient or thickness is drawn on top. The pressed and disabled pictures are preloaded |
| Nameplates | `TeahousePlayerRow` | nine-slice `border-image`, row height 56 px (`--tea-nameplate-h`): standard; **jade** when `isYou`; **gold** when `winner` (also when you are the winner: gold plate, the You dot stays). Empty seats stay dashed and have no picture. Whose turn it is = standard plate plus a gold glow |
| Host crown | `TeahousePlayerRow` `host` | 24 px picture; the wrapper keeps `role="img" aria-label="host"`, the image itself is hidden from screen readers |

Not yet available (needed by later phases, **not drawn by us**): a painted mat with peonies, bamboo and koi; a teacup with steam; an empty ivory tile with jade back; a game-specific scene with a plain wooden table; extra animal tiles for new menus (for example an empty-state tile per page).

## 4.1 The name and the logo (MandoMino, 24.12.2026)
The game is called **MandoMino**; the name lives in `src/lib/brand.ts` (`GAME_NAME`, `GAME_TAGLINE`, `GAME_LOGO`) and every sign (`HangingSign`, `TeahouseScreen title`) shows `GAME_NAME`. The logo is a round gold medallion with four ivory tiles 蛮 多 接 龙 and MAN DO MI NO on jade. It appears as a seal on the left end of the **main menu sign** (`.signEmblem` in `src/app/menu.module.css`, `public/art/mandomino-logo.webp`, 720 × 720 with a transparent outside), where the name and the tagline "Chinese Word Chain" sit to its right; inner screens keep the plain sign. Browser and app icons come from the full square logo: `src/app/favicon.ico` (16, 32, 48), `icon.png` (512), `apple-icon.png` (180); the social card is `src/app/opengraph-image.png` (1200 × 630). Do not redraw the logo in CSS; use the files.

## 4.2 The menu: sign and tile shelf (UI-05: main menu, Play Online and Training)
Reference: `Studio/03 - Assets/UI-05 MandoMino/Variante-2.png` and `Design.md`. Components, all in `@/components/teahouse` and shown in `/dev/design-system`:
- **`TeahouseMenuSign`** (`title`, `chinese`, `logo`): the rosewood board on its gold chains (`menu-sign.webp`), the round logo centred between the chains and overlapping the top edge, the title in ivory and its Chinese line in gold. Main menu: MandoMino · 蛮多接龙; Play Online: Play Online · 在线对战; Training: Training · 练习模式. No "Chinese Word Chain" on this sign. Sizes are `cqw` of the sign, so the width of the parent decides everything.
- **`TeahouseTileShelf`** (`label`, `tiles`, and from the turn: `back`, `phase`, `dir`): three equal ivory Mahjong tiles side by side on one rosewood shelf with a jade inlay and gold ends. Each tile and its jade label with gold edge are **one** control (button, link or, for Quick Match, a dimmed "Soon" button). The width of the row is the width of the parent, capped by the window height (`--w-cap`, default 21 dvh); the row never wraps and never scrolls sideways, on a narrow phone a label may take two lines. The label plates are always as high as two lines (`--plate-h`), so the shelf has the same height in every menu. Every tile stands in a box of one size (`object-fit: contain`, bottom aligned); the box is 14 % wider than a place, so tiles that are wider than tall (tiger, mouse, monkeys, 5:6) are almost as high as the others and still leave a gap to their neighbours.
- **The turn between two menus** (`useMenuTurn`, `src/lib/menuTurn.ts`): all three tiles turn by 180° at the same time, each around its own upright axis (`perspective` on the place, `.turn` with `transform-style: preserve-3d`), forward (+180°) when going deeper and backward (-180°) when going back. The back face is rotated 180° and hidden while it faces away, so writing is never mirrored. Halfway through (half of `TILE_TURN_MS = 360`) the two lines of the sign change. Background, sign, chains, logo and shelf stay fixed. While a turn runs both faces are `inert` and the group is `aria-busy`: no focus, no click, no screen reader on either face. Afterwards focus is on the same place of the new menu. Requests during a turn are remembered, the last one wins and is shown right after (fast taps never leave a wrong menu). With reduced motion the menu switches at once, without a back face.
- **Positions:** the main menu, Play Online and Training have the same room above the sign (`.menuStage`; back plaque top left, music top right), the same sign width and the same place for the tiles. The How to Play and Settings buttons belong to the main menu; in the other menus their place stays empty (`.mainActions[data-away]`).
- All three menus use the same two components; the earlier two-over-one tile grid is gone. Main → Training and back turn like Main → Play Online and back. Only the two setup pages of the ruleset choice (`RULESET_CHOICE`, off today) still show the earlier sign above their panel.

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

## 6. Gold, jade and red: how to use them

- **Gold is a metal, not a colour.** Strong gold (`--tea-gold-metal`, lit top edge, dark lower edge) is for primary and reward buttons, the active player and selected items. Panels, dialogs and secondary elements use the quieter `--tea-gold-metal-quiet` or the thin translucent outline `--tea-border-gold-thin`. Never put strong gold on everything.
- **Jade** marks the main action and "you". It stays a deep green, never a bright or neon green; the reflection (`--tea-gloss`) is a faint upper-edge band, not a gloss.
- **Cinnabar** is deep and warm; it appears only for errors and destructive actions, with quiet outlines (`--tea-cinnabar-400` or the metal gradient), never as a bright red border.
- **Raised and recessed:** buttons and nameplates are raised (lit top edge, dark lower edge, visible thickness that disappears when pressed); inputs, checkboxes, toggles and progress grooves are recessed (`--tea-shadow-recessed`, `--tea-shadow-groove`).
- **No hard-coded hex colours in component CSS.** `tests/design-tokens.test.ts` fails if one appears.

## 7. Product decision for V1 (already implemented)

Learner and Advanced are hidden from every screen for the first release. `RULESET_CHOICE = false` in `src/lib/features.ts`; `effectiveChainMode()` forces the Standard ruleset in the client, the game page and the server, so old links, old clients and saved rooms get no Advanced bonuses. Advanced scoring and `ModeTiles` stay in the code for a later release. Play vs Computer and Pass & Play start directly from their tile.

## 8. Phase 0.1 refinement (visual)

Warmer reddish wood with a lit top edge and softened grain; richer polished jade buttons with an upper-edge reflection and a visible thickness that presses down; metallic gold edges used sparingly; nameplate player rows with a crown for the host and a jade highlight for the current user; deeper cinnabar. The 13 hard-coded hex values were replaced by tokens. Side-by-side comparisons: `design-audit/phase-0-refinement/before-after/`.

**Missing assets that would materially improve the design:** ~~a real tileable dark-wood texture~~, ~~a painted crown for the host~~, ~~a jade button picture~~ and ~~a wooden nameplate~~ were delivered and integrated (see the Assets section); still missing: a hand-painted brass or gold rim for panel corners, a painted seal for destructive and "out" states, plus the earlier list (mat, teacup, empty tile, game scene) and the results assets in section 9.

## 9. Results screens (Phase 2)

Online results use the same hanging parchment as My Vocabulary for the word review. The title and selection controls stay above its scrollable list and the Save button sits beneath the roller. Preview: `/dev/results?s=online-long`.

Every game ends on one page, `GameResults` (`src/components/results/GameResults.tsx`), built from `TeahouseResultsScreen`, `TeahouseResultHeader`, `TeahouseLeaderboard`, `TeahouseResultStats` and `TeahouseWordReview`. `GameBoard` (vs Computer, Pass & Play, Solo Practice) and `MultiplayerBoard` (online) pass in what they know; the winner, ranking, statistics and save texts come from the pure, tested helpers in `src/lib/results.ts`.

- **Outcome:** "You win!", "Computer wins", "{name} wins", "It's a draw", "Practice complete". Victory is the only tone with gold on the frame.
- **Colours:** jade = the primary action and you, gold = the winner and achievements, dark wood = secondary actions, cinnabar only for destructive actions (none on this page).
- **Statistics** are derived only from the chain (words played, longest word, best word, chengyu). The starting word is not counted. Nothing is estimated.
- **Vocabulary:** the starting word is shown for context but cannot be selected. Saving uses `saveWords()` unchanged; the notice reports the number really saved and mentions words that were already in My Vocabulary.
- **Unsaved words:** leaving (Play Again, Back to Menu, the back button) asks "Keep your words?" when selected words are not saved yet and the player has worked with the list (always in Practice, which exists for review).
- **Preview:** `/dev/results` (development only, 404 in production) lists every state: `?s=online-victory`, `online-ten`, `computer-defeat`, `solo-empty`, `long-vocab`, …

## 10. My Vocabulary scroll (Phase 3)

**Learner definitions (UI-09).** Use `formatDefinition` from `src/lib/definition.ts` for display and `definitionSenses` for a list. Filter before limiting the previous word to one sense and the current word and results to two. Vocabulary and flashcards also clean older saved text. Keep semantic usage notes. For reference-only entries, label the related word instead of inventing an English gloss. The original dictionary remains the source for future classifier details.

`/vocabulary` is `VocabularyScreen` (`src/components/vocabulary/`): the sign "生词本 · My Vocabulary", a compact search field and an options button above a `TeahouseScroll` that holds the saved words as `TeahouseVocabularyRow`s, and a jade "Study Flashcards" button below (with the number of cards due). Everything else is in dialogs: a bottom sheet per word (View word details, Delete word), the word details, the deletion question ("Remove this word?", cinnabar), and one options sheet (HSK filter, sort, Show Pinyin and Show translation toggles).

- **Search:** characters, pinyin with tone marks, pinyin without tones, tone numbers and the translation all find the same word. The list waits while a Chinese or Pinyin candidate is being chosen. The rules are in `src/lib/vocabularyView.ts` (unit-tested).
- **Data:** the screen only reads the saved words and deletes one at a time after confirmation. It never changes the records, `saveWords()` or the flashcard schedule. HSK levels come from `public/hsk-levels.json`. Display preferences are stored under the new key `vocabularyDisplay`; filter and sort are not stored.
- **Preview:** `/dev/vocabulary?s=empty|one|five|mixed|fifty|500|none-due` shows the screen with test data in memory; the real storage is never touched (development only, 404 in production).
- **Short screens:** the count hides while nothing is filtered, the flashcard button is slimmer; in landscape the search and the button sit left of the scroll; with an open keyboard only the search and the words remain.

### 10.1 Phase 3.1: paper and brush typeface

The paper of the scroll is the parchment texture (above) and the large characters are set in Teahouse Kai (LXGW WenKai, a brush-style Kai typeface). Sizes: one or two characters 40 px, three 35 px, four 31 px, five or more 27 px, all Medium (500); the characters in the word dialogs are 52 px Regular (400). Coverage was checked three ways: the font files against `hanzi.txt`, `hanzi.txt` against every character in the dictionary (0 missing), and the `unicode-range` rules against the chunk files (`tests/teahouse-font.test.ts`).

### 10.2 Study Flashcards (Phase 4)

`/vocabulary/study` is the same hanging scroll as My Vocabulary with one word on the paper (`components/study/StudyScreen.tsx`, preview at `/dev/study?s=front|answer|done|empty|caught-up|loading|session…`). `TeahouseScroll` got an optional `stretch` so a short card can lay itself out over the whole paper. The six states: loading ("Opening your cards…"), no saved words (the turtle tile and Start Solo Practice), no cards due (a jade seal, Study all words anyway), the front (the characters in Teahouse Kai on the parchment, "N done · M left" above the scroll, Show answer in jade), the answer (pinyin with tones and the meaning, wrapping; Pinyin and meaning are not in the page at all before Show answer, for screen readers too) and the end (TeahouseResultHeader tone practice with a TeahouseStat). The three answers use the existing buttons: **Again** wood (`secondary`), **Good** jade (`primary`), **Easy** gold (`reward`), each with the interval `previewInterval()` calculates; the words and the intervals tell them apart, not the colour. The characters sit just above the middle of the paper and the answer hangs below them, so the word does not move when the answer appears. Size classes by word length (`hanziSizeClass`): 1 to 2 characters 22cqw, 3 characters 18cqw, a four-character idiom 14cqw, five to six 9.6cqw, seven or more 8.6cqw, always with the serif fallback and balanced wrapping. The session rules (`afterGrade` in `lib/study.ts`) are the ones the page always had; `srs.ts`, `gradeWord()` and the storage format are untouched.

### 10.3 Keep your words? (before leaving a game)

`components/results/KeepWordsDialog.tsx` (preview: Dialogs, "Keep your words?"). Asked before a player leaves a game, in every mode: **Yes, choose words** opens the list of the words that were played (all ticked; from every player; not the starting word; nothing that is already in My Vocabulary) with Select all / Deselect all and "Add N words and leave"; **No, leave** goes on without saving; **Stay here** goes back. Used when quitting a running game (offline `/game` for solo, computer and pass and play; online `/room/…`) and on the results page (Back to Menu, Play Again; there "No, continue" and the choice made on the page carries over). When there is nothing to keep, a running game still asks the old plain "Quit game?". The words offered come from `wordsToOffer()` in `lib/keepWords.ts`; saving is the existing `saveWords()`.

### 10.4 Confirmations and the loading screen (Phase 5)

`TeahouseConfirmDialog` (`@/components/teahouse`) is the one yes/no question: `TeahouseDialog` (rosewood, fine gold edge) with the confirming `TeahouseButton` in cinnabar (`confirmTone="danger"`, leaving for good) or jade (`"primary"`, a step that is easy to take back) and a wood Cancel that takes the first focus; Escape and a tap outside cancel. It replaced the old slate `ConfirmModal` for **Quit game?** (offline `/game` and online `/room/…`) and **Stop practice?** (Review vocabulary in jade). The waiting room asks too (**Leave the table?**, "Leave table" in cinnabar; if you are the host and others are there it says that the host role passes to the next player, which is what the server does). A question about leaving is closed when its game ends or, in the waiting room, when the game starts (the results page then asks for itself), so it cannot come back with the next game. `DictionaryLoading` is the "Loading dictionary…" screen before a game: `TeahouseScreen` with the sign, a wooden `TeahousePanel` and the endless `TeahouseProgress` (the loading time cannot be measured, so there is no percentage and no action); the table appears in place of it on the same scene.

### 10.5 Main menu, How to play, Settings (Phase 6)

The main menu keeps the painted scene, the hanging sign, the music button and the three animal tiles (dragon: Play Online, panda: Training, turtle: My Vocabulary; Quick Match stays disabled). **How to Play** and **Settings** are two equal wooden `TeahouseButton`s (`variant="secondary"`, thin gold edge) kept clear of the bottom edge (about 3 % of the height plus the safe area; on a phone on its side they sit under the sign). Both open the shared `TeahouseDialog`, mounted only while open so each opening starts fresh and focus returns to the button.
- `components/menu/HowToPlayDialog.tsx`: a sheet of parchment (`TeahousePanel variant="parchment"`) inside the dialog. First the idea with the 中国 → 国家 example on real `MahjongTile`s, then typing Chinese (the existing `PinyinInstructions`, re-styled as a paper slip), the five links as rows (name and example on the left, the points on a jade seal on the right, so example and value are read together on a small screen), then the details. The text scrolls inside the dialog (`overscroll-behavior: contain`), Close (jade) stays below it. The numbers come from the rules through `lib/howToPlay.ts` (`CONNECTION_POINTS`, `wordLengthBonus`, `INITIAL_GROUPS`, `MAX_SPEED_MULTIPLIER`) and a test checks every example with `scoreConnection()`.
- `components/menu/SettingsDialog.tsx`: two `TeahouseToggle`s with `showState` (new option: writes On or Off next to the switch, aria-hidden because `aria-checked` already says it), credits and links on a recessed wooden slip. Music uses the same store as the music button (`useMusicMuted`/`setMusicMuted`), sound effects the `soundMuted` entry.

### 10.6 Room code and the back plaque (Phase 7)

- **Join Room** (`components/menu/JoinRoomDialog.tsx`) is the shared `TeahouseDialog` with `corners` (rosewood, fine gold edge and gold corner brackets) around `TeahouseCodeInput`: four ivory tiles on jade bases, the tile at the cursor edged in gold, while **one** real input does all the work (so paste of `CW8V`, deleting, Enter, Escape, the phone keyboard and screen readers are unchanged). What is typed is cleaned as before (lowercase letters and digits, four at most, `normalizeRoomCode()`); **Join** is the jade button, only active with four characters, **Back** is wood; Enter joins, Escape and a tap outside close, focus returns to the Join Room tile. On a low screen (phone on its side) the tiles shrink and Join and Back sit side by side. The old hand-made overlay and its styles are gone.
- **"Main menu" / "Training"** in Play Online and Training is `TeahouseButton variant="secondary" size="sm"` (`.backPlaque`): the same wooden plaque with a thin gold edge as How to Play and Settings, a light `TeahouseIcon name="back"` and the label as **one** 46 px high button, no bottom margin so its centre line is the music button's. Its accessible name is the visible text. The top bar of a phone on its side keeps clear of the safe areas (notch, home indicator).

### 10.7 Game table and game messages (Phase 8)

One table (`components/TeahouseTable.tsx`, styles in `components/teahouse.module.css`, now tokens only) serves all four modes: Solo Practice, Play vs Computer and Pass & Play through `GameBoard`, Online through `MultiplayerBoard`. The painted teahouse, the hanging sign, the jade mat and the ivory Mahjong tiles are unchanged; what changed is that every piece on the table is now a shared one.
- **Header:** back and sound are `TeahouseButton variant="icon"` with `TeahouseIcon` (sound on/off), like every other screen. **Seats:** `TeahouseSeats` (see the catalogue): everyone is in view, also ten online seats; before, the fourth seat and beyond were hidden in a sideways scrolling strip.
- **Countdown:** `TeahouseProgress tone="timer"` (three equal thirds: jade ×3, gold ×2, cinnabar ×1; the elapsed part clears from the left, so the third you are in is at the leading edge) with the seconds and the multiplier. It is one `Countdown` component, in one place: directly above the input in every layout (UI-14; before, it sat in the score panel and was repeated above the input while the keyboard was open). Nothing was added to the timer logic.
- **Input and action:** the word field is `TeahouseInput` (the same handlers, label and attributes as before; Pinyin composition and focus are not touched), 落子 is the jade `TeahouseButton`, **Stop & Review Vocabulary** the wooden secondary one. While it is not your turn (or the computer thinks) the field turns calm wood.
- **Points popup (UI-06)** (`components/ScorePopup.tsx`, `scorePopup.module.css`, `lib/scorePopup.ts`): after your own accepted word a golden-yellow number such as +12 or +1 (dark brown outline, colours `--tea-score-*`) pops up in 0.2 s, golden sparks fly out at 0.4 s (10 instead of 6 from 15 points), the number drifts up and is gone at 1.1 s. It leaves on a timer of its own, never on `animationend` (the sparks are children and their `animationend` bubbles). Only your own hits count: Pass & Play rewards both players, Play vs Computer and online only you; rejected words, the opponent, clock ticks and updates show nothing. It sits on the score panel (`data-score-anchor="panel"`), or on the strip above the input (`"entry"`) while the keyboard is open and the panel is hidden, never on the tiles of the new word or on the input. Reduced motion: no pop, rise or sparks, a plain fade. The preview page shows it for +0.5, +9, +15, +21.
- **Messages** (`GameBoard`, `MultiplayerBoard`): `TeahouseNotification compact`. A valid word: jade with a gold seal and the points on the right in gold, the breakdown below ("4 × 2 speed = +8 pts", built by `moveBreakdown()`, the same text offline and online). GAME-11 adds the bonus kind and the calculation, e.g. “Chengyu bonus +2 · (4 + 2) ×3 = +18”. With the keyboard open, a compact jade line above the clock keeps the calculation visible. A rejected word (offline and online alike): cinnabar with a cross seal and the same sentences as before. Text and symbol carry the meaning without colour. The wrong-word glow on the mat and the field is unchanged. **New Chain (GAME-09):** `NewChainNotice` is one `TeahouseNotification compact` in the gold `reward` tone, “New Chain – 新的接龙” with a short reason; after a dead end it also carries the points of the preceding move (no second banner), retains the title and score breakdown while the keyboard is open, and leaves after four seconds. A refused word replaces it.
- **Compact gameplay (UI-08)** uses the existing Visual Viewport height and offset. With the keyboard open, tables at least 560 px wide and at most 400 px tall place the timer and entry beside the mat. The last gold tile replaces the duplicate “Continue from” row while typing or on a low mat. The focusable mat region scrolls independently for long definitions and resets on a new word.
- **Responsive table (UI-14).** One table, one set of elements (so a rotation keeps the game, the typed text and the focus), laid out by CSS only, from the real size of the table (`container: game` on the scene, fed by `--app-height` / `dvh` and the Visual Viewport) and from how the device is held (`data-orientation` on `<html>`, set by `ViewportHeight` and **kept while the keyboard is open**: a phone upright with 340 px left above the keyboard is still upright). No device detection. **One column** (under 560 px wide whatever the height, and every upright device): header, seats, the word mat, the countdown with the input, the history; the table scrolls if the parts do not fit, the word mat keeps a safe height (`min(210px, 36cqh)`), a phone's history is a bar that opens (`aria-expanded`, brought into view), an upright tablet (700 px and wider) shows the history as a mat below the input. **Two columns** (sideways, 560–899 px, a phone held sideways): the word mat on the left; seats, countdown, input and the history bar on the right; an opened history is a panel over the right column (above the seats and messages, `z-index: 5`) whose bar closes it again. **Three columns** (sideways, 900 px and wider, with or without the keyboard): the word mat (all stones, pinyin, the full translation, every hint of UI-13) | seats, messages, countdown above the input with 落子 | the **word history** on a jade mat of the same height (`min(100%, 40rem)`). With the keyboard open the header goes in every layout; upright the seats disappear and the history stays visible from 700 px wide and 500 px high (the mat becomes a strip, under 560 px the hint moves above the input, see below), sideways the columns stay and the seats give way first when 330 px or less is left. The middle column has padding so no focus ring or glow is cut off.
- **Word history (UI-14)** (`components/WordHistory.tsx`, `wordHistory.module.css`, `lib/wordHistory.ts`): a jade `MahjongMat` titled “Word history”, a scrollable list of every earlier word, **newest first, without the word on the table**: the characters, the pinyin (gold), the translation (wrapping, never cut), who played it and the points (a tag “Chain start” / “New chain” for the first word and for chains the game started). Built by `buildHistory(chain, playerName)` from the chain, the same in every mode. An empty list says so. In the three-column layout and on an upright tablet it is always open; elsewhere a bar “Word history · n” opens and closes it.
- **Help under the input, Stop in Word history (UI-17):** for every **roomy** screen, whatever the pointer: `data-spacious` on `<html>` is set by `ViewportHeight` when the height without the keyboard is at least 500 px (`isSpacious`, `SPACIOUS_MIN_HEIGHT`) or a hovering fine pointer is the only pointer (a low desktop window); narrow phones keep their compact UI-14 layout through the width and orientation conditions. The swap applies to the three columns (sideways, container 900 px and wider) and to an upright tablet (700 px and wider), **with or without the on-screen keyboard** (this replaces the UI-15 rule that was limited to a mouse and switched off with `data-typing`). The whole “Continue from” block (`ContinueBlock`: pinyin of the last syllable, the last character on a gold stone, group name, every connecting syllable as stones, alternatives, notes and the same-character option) leaves the word mat and stands **directly under the input, centred** (`.deskContinue`: a jade-tinted panel with a gold hairline). **Stop & Review Vocabulary** (Solo, `finish` prop, only with `onFinish`) sits **centred at the bottom of Word history, also while the keyboard is open** (outside the scrolling list, alongside it in short portrait panels); elsewhere it is under the input (`.finishInline`). The IME hint stays under the input. The copy that is not shown is `display: none`, so nothing is there twice for a screen reader. With the keyboard open the block has no “Continue from” heading and no group name; the stones, alternatives, notes and the same-character option stay. The middle column of every three-column layout is centred with auto margins (never `justify-content: center`), so the seats are reachable at the top when it scrolls. Sizes: stones 30 px; 26 px up to 700 px high; 24 px up to 1100 px wide (from 601 px high); 22 px up to 600 px high; with the keyboard on a wide tablet (1100 px and wider, 280 px and more of height) 29 px stones, 8 px under the input and the short “Same character” line; up to 250 px of height (1024 × 230) smaller paddings, gaps and 44 px controls; below 360 px the seats give way. Upright, the history may shrink (`flex: 0 1`, minimum 110 px, 96 px on a low screen) so the table is not taller than the screen. In portrait with a keyboard and up to 640 px available, the word mat keeps at least 178 px and the connection options wrap side by side. On landscape phones with up to 230 px available above the keyboard, tiles and translation share a row above the options.
- **IME Enter (UI-14):** the table's key handler ignores an Enter while a composition runs (`compositionstart` … `compositionend`), when the event says `isComposing`, for Safari's `keyCode 229` after `compositionend`, and for 80 ms after `compositionend` (`lib/ime.ts`); the boards keep their own 229 guard.

### 10.8 Continuation hint (the six initial groups)

The hint under the word on the mat (`continuationHint`, built with the same `compatible()` rule that scores a move; `ContinuationRule` in `TeahouseTable.tsx`, shown on `/dev/design-system`). **Every syllable that connects is a small stone, never a text list** (UI-12, UI-13: no “Also”, no “Both”, no spelled syllables). The label names the group (Labial / 唇音, Tongue Tip / 舌尖音, Retroflex / 卷舌音, Tongue Body / 舌面音; at most seven initial stones in a row). Then the stones: the initials as small ivory `MahjongTile letters` stones, one gold **+**, and the final(s) as gold-framed stones with a gold slash between them (`[b][p][m][f] + [en] / [eng]`, the current final first). A group with other initials has its own plus and is told apart by a slash (`[n][l] + [in] / [d][t][n][l] + [ing]`, `[zh][ch][sh][r] + [uan] / [zh][ch][sh] + [uang]`); the group of the current syllable comes first, the initials in the order of the group. A syllable without an initial has no plus (`[an] / [ang]`, `[er]`). Finals are written as after the initial, so y and w read correctly: `[w] + [ei]` for wei (never w + ui), `[w] + [en] / [eng]`, `[y] + [an] / [ang]`, `[b][p][m][f][w] + [o]` for bo po mo fo wo, `[g][k][h][y] + [ong] / [j][q][x] + [iong]`, the neutral 么 `[m] + [e] / [b][p][m][f][w] + [o]`. Nothing is added that is not a connecting syllable. Under the stones, **the same character** is an option of its own: a dashed gold chip with the last hanzi on a stone and “Same character · 2+ syllables · any reading” (any word of two or more syllables that starts with it, whatever its reading; no word is named). On a narrow mat the stones get smaller (`.ruleTilesPair`), the groups wrap at the slash and the plus stays with its stones; the mat scrolls inside, nothing is clipped. **With the on-screen keyboard open on a narrow phone** (container under 560 px) the mat is only a strip, so the same hint moves to its own block above the input (`.typingHint`, scrolls inside, timer and input stay below it; the copy on the mat is hidden, so a screen reader hears it once). `aria-label`s: “b, p, m, f plus en or eng”, “n, l plus in; or d, t, n, l plus ing”, and “Or any word of two or more syllables that starts with 为, in any reading”. A note under the stones remains only for the neutral 么. See `PINYIN-RULES.md`.

## 11. Migration plan

Done: Phase 0 and 0.1 (tokens, components, visual refinement), Phase 1 (online lobby), Phase 2 (results and vocabulary review), the artwork integration, Phase 3 (My Vocabulary). Next, after approval: the flashcard screen (Phase 4), then name entry and loading states in the other modes, the 404 page. See `design-audit/UI-AUDIT.md`.

Phase 0 and 0.1: tokens, components, preview, visual refinement. Next, after visual approval: dialogs and notifications first, then game over and review pages, then room name entry, loading and connection states, the lobby, vocabulary and flashcards, the 404 page. See `design-audit/UI-AUDIT.md`.
