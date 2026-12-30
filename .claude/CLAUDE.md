# Scriptty — Claude Code Configuration

## Project Overview

Scriptty is an offline desktop screenwriting application built for Malayalam and English
screenwriters. It supports Hollywood single-column format and Indian two-column format
(export only). The app targets Malayalam filmmakers and writers, with built-in Malayalam
input methods requiring no external tools.

**Product name:** Scriptty  
**Site URL:** stultus.in/scriptty (GitHub Pages, subdirectory of the lead developer's personal site)  
**File extension:** .screenplay

---

## Tech Stack

| Layer             | Technology                                          |
| ----------------- | --------------------------------------------------- |
| Desktop framework | Tauri 2                                             |
| Frontend          | Svelte 5 + TypeScript + Vite                        |
| Editor            | ProseMirror                                         |
| PDF generation    | Typst (Rust crate)                                  |
| Mozhi engine      | Custom (greedy transliteration from SMC Mozhi spec) |
| Backend language  | Rust 1.93+                                          |
| Node.js           | v22 / npm                                           |

---

## Developer Context

The lead developer (Hrishi) is not a Rust expert. When writing Rust code:

- Always add inline comments explaining ownership, borrowing, and lifetime concepts when
  they appear
- Explain non-obvious Rust patterns briefly in a code comment
- Prefer clarity over cleverness in Rust code
- Never assume Rust knowledge — explain what each new pattern does the first time it appears
- When introducing a new Rust concept (e.g. `Result`, `Option`, `impl`, lifetimes), add a
  one-line comment explaining what it means in plain English

---

## Project Structure

```
scriptty/
├── src/                          # Svelte frontend
│   ├── lib/
│   │   ├── editor/               # ProseMirror screenplay editor
│   │   │   ├── schema.ts             # Screenplay element schema
│   │   │   ├── keymap.ts             # Tab/Enter navigation
│   │   │   ├── autoUppercase.ts      # Auto-uppercase plugin for scene headings/characters
│   │   │   ├── characterAutocomplete.ts  # Character-name suggestion plugin
│   │   │   ├── characterList.ts      # Per-scene character extraction
│   │   │   ├── findReplace.ts        # Find/replace plugin with DecorationSet
│   │   │   └── input/                # Malayalam input engine
│   │   │       ├── InputModeManager.ts
│   │   │       ├── mozhi.ts
│   │   │       ├── inscript1.ts
│   │   │       └── inscript2.ts
│   │   ├── stores/               # Svelte stores (app state)
│   │   │   ├── documentStore.svelte.ts  # Document state + active-episode accessors
│   │   │   ├── editorStore.svelte.ts    # Shared EditorView reference
│   │   │   ├── themeStore.svelte.ts     # Dark/light theme toggle with localStorage
│   │   │   └── updateStore.svelte.ts    # In-app update check state
│   │   ├── actions/              # Svelte actions
│   │   │   └── focusTrap.ts          # Modal focus trap + restoration
│   │   ├── styles/               # tokens.css (colours, type, shape) and base.css
│   │   └── components/           # UI components
│   │       ├── illustrations/          # Line drawings: Logo, TeaShopScene, Spot, SceneFrame
│   │       ├── guide/                  # Parts of the help guide: drawings, key names, exercises
│   │       ├── WelcomeScreen.svelte    # Landing screen — new film, new series, open
│   │       ├── Editor.svelte           # ProseMirror editor + scene number gutter
│   │       ├── TitleBar.svelte         # Top bar: actions, title, view switcher
│   │       ├── StatusBar.svelte        # Bottom bar: language, scheme, save state, gear
│   │       ├── LeftPanel.svelte        # Sidebar wrapper (scene navigator OR episode list)
│   │       ├── SceneNavigator.svelte   # Scene list — click-to-jump, drag-to-reorder
│   │       ├── SeriesEpisodeList.svelte # Episode tree for Series projects
│   │       ├── SeriesTitleDialog.svelte # New-series title prompt
│   │       ├── SceneCardsView.svelte   # Full-panel grid of scene breakdown cards
│   │       ├── StoryModeView.svelte    # Full-screen narrative writing view
│   │       ├── OutlinePeek.svelte      # Bottom strip showing current scene context
│   │       ├── CommandPalette.svelte   # ⌘K palette — commands + scene jump
│   │       ├── ElementIcon.svelte      # Icons for the six screenplay elements
│   │       ├── FormatBubble.svelte     # Floating B/I/U bubble above selection
│   │       ├── FindReplaceBar.svelte   # Inline find/replace UI (Cmd+F, Cmd+Shift+H)
│   │       ├── MetadataModal.svelte    # Screenplay metadata editor
│   │       ├── ExportModal.svelte      # Combined PDF/Fountain/text export (page drawings in ExportPage.svelte)
│   │       ├── SettingsModal.svelte    # Settings window with a live sample page
│   │       ├── StatisticsModal.svelte  # Page/scene/word/dialogue statistics
│   │       ├── HelpModal.svelte        # User guide, a course in chapters (words in lib/guide/chapters.ts)
│   │       ├── AboutModal.svelte       # App info, credits, version
│   │       ├── ImportWizardModal.svelte # Format + destination picker for .fountain / .fdx import
│   │       ├── ImportSummaryToast.svelte # Bottom-left toast — counts of transformed / dropped elements
│   │       └── UpdateToast.svelte      # Non-intrusive new-version toast
│   └── routes/                   # SvelteKit pages
│       ├── +layout.svelte        # Global reset, CSS variables, theme system
│       └── +page.svelte          # Main app page, keyboard shortcuts, menu events
├── src-tauri/                    # Rust backend
│   ├── src/
│   │   ├── main.rs               # Tauri entry point
│   │   ├── lib.rs                # App builder
│   │   ├── menu.rs               # Menu bar
│   │   ├── commands/             # Tauri commands (called from frontend)
│   │   │   ├── mod.rs
│   │   │   ├── file.rs               # save/open/new .screenplay files
│   │   │   ├── export.rs             # PDF, Fountain, plain text export
│   │   │   └── import.rs             # Fountain + Final Draft import commands
│   │   ├── screenplay/           # Document model and business logic
│   │   │   ├── mod.rs
│   │   │   ├── document.rs           # .screenplay JSON schema (incl. series)
│   │   │   ├── pdf.rs                # Typst PDF generation
│   │   │   ├── fountain.rs           # Fountain export (with forcing rules + round-trip emission)
│   │   │   ├── fountain_import.rs    # Fountain (.fountain) parser → ScreenplayDocument
│   │   │   ├── fdx_import.rs         # Final Draft (.fdx) XML parser → ScreenplayDocument
│   │   │   └── plaintext.rs          # Plain text export
│   │   └── fonts/                # Font loading for Typst
│   ├── fonts/                    # Fonts embedded in PDFs (Noto Sans Malayalam, Manjari)
│   ├── Cargo.toml
│   └── tauri.conf.json
├── static/
│   └── fonts/                    # Fonts served to the Svelte UI
├── docs/                         # GitHub Pages site (served at stultus.in/scriptty)
│   ├── index.html                # English home page; ml/ is the Malayalam one. Keep the two in step
│   ├── malayalam-screenplay-format/ # Guide to the two script layouts
│   ├── scriptty.js               # App code used on the site. Built by `npm run site`; never edit by hand
│   └── downloads.json            # Auto-updated on each release
├── scripts/site/                 # What goes into docs/scriptty.js
├── .github/workflows/            # CI: cross-platform build + release tagging
├── .claude/                      # Claude Code configuration
│   ├── CLAUDE.md                 # This file
│   ├── PROGRESS.md               # Development progress tracker
│   ├── agents/                   # Sub-agent definitions
│   └── skills/                   # Custom skills (e.g. ui-design)
└── package.json
```

---

## Architecture Decisions (Locked)

These are final. Do not suggest alternatives unless explicitly asked.

### Editor

- ProseMirror is the editor library — not TipTap, not CodeMirror, not contenteditable
- Continuous page view — single scrollable editor, no page breaks
- Editor always shows Hollywood single-column format
- Indian two-column is a PDF export option only — not an editor mode
- Element types: SceneHeading, Action, Character, Parenthetical, Dialogue, Transition

### Element Navigation (Tab/Enter/Shortcut behavior)

| Current element          | Key         | Next element                                                           |
| ------------------------ | ----------- | ---------------------------------------------------------------------- |
| SceneHeading             | Enter       | Action                                                                 |
| Action                   | Enter       | Action (new paragraph)                                                 |
| Action                   | Tab         | Character                                                              |
| Character                | Enter       | Dialogue                                                               |
| Dialogue                 | Enter       | Character                                                              |
| Dialogue                 | Tab         | Parenthetical                                                          |
| Parenthetical            | Enter       | Dialogue                                                               |
| Parenthetical            | Tab         | Character                                                              |
| Transition               | Enter       | Action (Shift+Enter for a new scene — mid-scene transitions / montage) |
| Any element              | Shift+Enter | SceneHeading (new scene)                                               |
| Any element              | Cmd+Shift+T | Transition                                                             |
| Character/Dialogue       | Shift+Tab   | Action                                                                 |
| Parenthetical            | Shift+Tab   | Dialogue                                                               |
| Action (cursor at pos 0) | Shift+Tab   | SceneHeading                                                           |

### Malayalam Language Support

- Three input schemes: SMC Mozhi, Inscript 2, Inscript 1
- Ctrl+Space toggles English/Malayalam mode mid-sentence
- Mixed script per line is the default (e.g. "രമേഷ് Flat ലേക്ക് നടന്നു")
- Mozhi uses a custom greedy transliteration engine (ported from 3in1.js by stultus)
- Mozhi conversion hash: Malayalam output + Latin input → new Malayalam output
- MozhiEngine class in mozhi.ts maintains a cyrBuffer for stateful matching
- Inscript 1 and Inscript 2 are static keymaps (~100 lines each)
- InputModeManager.ts is the single source of truth for input mode state
- Input scheme is user-level config, not document-level

### Fonts

- Bundled fonts (PDF + UI): **Manjari** (default), **Noto Sans Malayalam**,
  **Courier Prime**
- Courier Prime is bundled into PDFs even though it isn't user-selectable
  as a body font. PDF templates reference "Courier Prime" by name in
  accent positions (wordmark, slug, hero numerals, credit names,
  scene-card eyebrow) — without it in the Typst font world the
  templates silently fall back to the body font and the editorial
  vocabulary disappears. `pdf::compile_markup_to_pdf` and the two
  standalone generators always inject `fonts::courier_prime_bytes()`
  alongside the user-selected body font.
- All fonts licensed SIL OFL 1.1 — safe to bundle in commercial software
- **Nupuram Bold** (SMC) is used only for the word Scriptty in the logo (`--logo-font`). Titles use the writer's chosen font (`--display-font`). Interface text uses the system font for Latin and the chosen font for Malayalam (`--ui-font`). Nupuram is not in PDFs.
- One selected font applies to all editor text — Malayalam and English both use it
- Font files live in two places:
  - `src-tauri/fonts/` — embedded in PDFs at export time
  - `static/fonts/` — served to the Svelte UI via CSS
- No system font dependency — app works on a fresh OS install
- Default font slug is the constant `DEFAULT_FONT` in `src-tauri/src/screenplay/document.rs`
  (currently `"manjari"`); both `default_font()` and `ScreenplaySettings::default()` reference it

### PDF Export

- Typst Rust crate handles all PDF generation — not printpdf, not any other crate
- Flow: Rust receives ProseMirror JSON → generates Typst markup string → Typst compiles
  to PDF bytes in memory → bytes returned to frontend
- No temp files written to disk during export
- Selected font is embedded in every PDF
- Format (Hollywood or Indian two-column) is chosen at export time, not document creation

### File Format (.screenplay)

JSON. Two top-level shapes — Film (default) and Series — distinguished by the
`type` field. Films use the top-level meta/settings/story/content/scene_cards
directly. Series files put real data inside `series.episodes[]` and the
top-level fields are placeholders.

```json
{
	"type": "film",
	"content": {},
	"meta": {
		"title": "",
		"author": "",
		"director": "",
		"tagline": "",
		"registration_number": "",
		"footnote": "",
		"contact": "",
		"draft_number": 1,
		"draft_date": "",
		"created_at": "",
		"updated_at": ""
	},
	"settings": {
		"font": "manjari",
		"default_language": "malayalam",
		"input_scheme": "mozhi",
		"scene_number_start": 1,
		"show_characters_below_header": false
	},
	"story": {
		"idea": "",
		"synopsis": "",
		"treatment": "",
		"narrative": ""
	},
	"scene_cards": []
}
```

Series file shape:

```json
{
  "type": "series",
  "series": {
    "title": "The Return",
    "episodes": [
      {
        "id": "uuid-...",
        "number": 1,
        "title": "Pilot",
        "content": {},
        "meta": { ... },
        "settings": { ... },
        "story": { ... },
        "scene_cards": []
      }
    ]
  }
}
```

Notes:

- `type` defaults to `"film"` when missing — every legacy file loads unchanged.
- Every meta/settings field is `#[serde(default)]`, so slim or hand-authored
  files (and series episodes that omit timestamps) deserialize without error.
- `meta` carries optional `tagline`, `registration_number`, and `footnote` fields
  for the title page.
- `settings.scene_number_start` is clamped to 1..=9999 on deserialize.
- `settings.show_characters_below_header` toggles the auto-generated character
  line under each scene heading in the editor.
- `scene_cards[].extra_characters` is a comma-separated list of background /
  silent characters merged with auto-detected speakers.
- `scene_cards[].scene_index` is a 0-based pointer into the flat ordered list
  of scene_heading nodes — not a stable ID. `editor/sceneCardsPlugin.ts` shifts
  the cards with every change to the headings, and `sceneCardsStep.ts` puts
  that change in the undo history. Never re-index cards anywhere else. For series, the frontend's
  `buildSeriesExportDocument` flattens episode cards into a single list before
  the backend sees them; the PDF generator relies on that flattening.

Full format spec: see `SCREENPLAY_FORMAT.md` at project root.

### Export Formats

- **PDF** — Hollywood or Indian two-column layout, chosen at export time
- **Fountain** — UTF-8 plain text, interoperability with other tools
- **Plain text** — readable draft sharing

### Export System

- Single "Export" button opens an Export modal (replaces separate Hollywood/Indian buttons)
- File type first (PDF, Fountain, plain text); only the options that type can use are shown, with small pages of what goes in beside them
- Checkbox sections: Title Page, Synopsis, Treatment, Narrative, Screenplay, Scene Cards
- Format radio: Hollywood (single column) or Indian (two column) — shown only when Screenplay is selected
- Combined PDF output — selected sections concatenated in order
- Synopsis/Treatment/Narrative PDF: project title heading, section subtitle, credit lines, prose layout
- Scene Cards PDF: project title, credit lines, table/card layout per scene
- Smart credit formatting: "Written and Directed by" when same person, separate credits otherwise
- Conditional pagebreaks — no blank leading page when title page is excluded
- **Per-episode Fountain export** for Series projects — toggle in Export modal, prompts for a directory, writes `NN-slug.fountain` per episode

### Import System

- Single `File → Import Screenplay…` entry (and command-palette equivalent) opens
  the `ImportWizardModal` — pick format (Fountain / Final Draft) and destination
  (new film / episode of active Series). Episode card disables with an
  explanatory sub-line when no Series is open.
- The standard `Cmd+O` Open dialog also accepts `.fountain` and `.fdx` and
  auto-routes through the importer based on extension.
- Imports always land as fresh, unsaved documents — `Cmd+S` prompts for a
  `.screenplay` location instead of overwriting the source file.
- **Fountain parser** (`fountain_import.rs`) — hand-rolled, follows the canonical
  reference parser's precedence: boneyard pre-pass (the only Fountain syntax
  allowed to cross double-line-breaks), inline-note extraction, title-page
  parsing gated on known keys, line-by-line body state machine. Synopses →
  `scene_cards[].description`; sections → next scene's `shoot_notes` with
  `[[#section depth=N]]` marker; inline `[[ ]]` notes → containing scene's
  `shoot_notes`. Boneyard / dual dialogue / emphasis / custom scene numbers
  drop with summary counts. Caseless scripts (Malayalam etc.) need the `@`
  forced-character prefix or they fall through to action — the importer
  surfaces a warning when a file looks Malayalam-heavy without `@` cues.
- **Fountain export** (`fountain.rs`) — applies forcing rules so the next
  reader's parser doesn't misclassify stored elements: `@` for non-all-caps-
  Latin character cues (Malayalam, mixed-case English), `.` for non-slug scene
  headings, `>` for non-`TO:` transitions, `!` for action that would auto-detect
  as Character / Transition / Scene Heading. Round-trips synopses (as `=`),
  sections (as `#`/`##`/...), inline notes (as `[[ ]]`), and `meta.extra`
  (as title-page keys, sorted alphabetically via BTreeMap iteration).
- **FDX parser** (`fdx_import.rs`) — uses `quick-xml` (MIT, pure-Rust) as a
  pull-parser. Six native paragraph types map directly; `Shot` → scene_heading;
  `General` / `Lyrics` / `Outline N` → action; unknown types fold to action
  with a count. Inline `<Text Style="Bold+Italic+Underline">` runs map to
  ProseMirror marks. `<DualDialogue>` collapses to sequential pairs (counted).
  `<ScriptNote>`, `<TagData>`, revisions, locked scene numbers, headers/footers,
  page layout drop with counts. Title-page: full text always lands in
  `meta.extra["fdx_title_page"]`; a Beat-style heuristic best-effort fills
  `meta.title` / `.author` / `.draft_date` / `.contact` when the layout is
  recognisable. The FDX `Version` attribute lands in
  `meta.extra["fdx_source_version"]` as a debug aid. `.fdr` (legacy binary)
  is **not** supported.
- **FDX export** is **not** implemented — Fountain is the canonical co-writing
  handoff format. Listed under deferred remaining work in PROGRESS.md.
- **`ImportSummaryToast`** is a single component that consumes a discriminated-
  union summary (`{ kind: 'fountain' | 'fdx' } & summary`). Renders the
  applicable counts plus parser warnings verbatim, dismissed manually so
  warnings (especially the Malayalam @-prefix one) aren't auto-dismissed
  before the writer reads them.

### Title Page (front page)

- The recognisable face of an exported script. No Scriptty branding on it
- `src/lib/frontPage.ts` sets the page: title size, line breaks and the exact place of every line, measured with the bundled fonts. `src/lib/titleArt.ts` draws the picture. `TitlePage.svelte` shows the result; `generate_title_page_markup` in `pdf.rs` only prints it. Never lay out the page in Rust or CSS as well
- Three layouts: Poster (drawing above, title below), Cover (whole page in one colour), Words (no drawing, very large title)
- Every layout has the ribbon: one mark per scene, as long as the scene, coloured by time of day
- `meta.title_art` keeps `{ layout, design, color, seed }`. `meta.front_page` (finished SVG and lines) travels only with a PDF export and is never saved
- New scripts start with a random page; new episodes match the first one; older files get one from their title (`artFor`)
- Not editable inside the editor; edited in `MetadataModal`
- Draw nothing that depends on place names: scripts are mostly in Malayalam
- Editor starts directly at the first scene

### Scene Navigator

- Collapsible left panel, toggle with Ctrl+B
- Shows: auto-computed scene number + scene heading text + visual signals
  (INT/EXT, DAY/NIGHT, notes presence)
- Scene numbers derived from document order, offset by `scene_number_start` setting
- `scene_number_start` is a per-document setting (default 1), configurable in Settings modal
- Useful for co-writing: each writer's file can start numbering from their assigned range
- Drag to rearrange scenes triggers auto-renumber; Alt+↑/↓ does the same from the keyboard (`editor/moveScene.ts`, shared with Cards)
- Click to jump to scene
- For Series projects, `LeftPanel` shows `SeriesEpisodeList` instead — episodes
  expand to reveal their own `SceneNavigator` for the active episode

### Series Mode

- Activated when `document.type === "series"` (or via "New Series" on the
  Welcome screen / File menu)
- Series have a top-level title plus an ordered list of episodes; each
  episode is a complete screenplay (own meta/settings/story/content/scene_cards)
- `documentStore` exposes active-\* accessors (`activeContent`, `activeMeta`,
  `activeSettings`, `activeStory`, `activeSceneCards`, `activeEpisode`,
  `activeEpisodeIndex`) that multiplex film vs. series data — UI components
  read these instead of branching on project type
- Active episode auto-expands in the navigator; switching slides smoothly
- Series export generates a series-level title page; episode cards are
  flattened into a single 0-based scene list before the backend renders
  (see `buildSeriesExportDocument` in `ExportModal.svelte`)
- Synthetic `episode_boundary` ProseMirror node carries pagebreaks between
  episodes during series PDF export

### Command Palette

- ⌘K opens a fuzzy-search palette listing every command and every scene heading
- Keyboard-first: arrow keys navigate, Enter activates, Escape dismisses
- Replaces several status bar / menu lookups for power-user flow

### Outline Peek

- Bottom strip in the editor showing the current scene in context
- Displays scene heading, position ("Scene 7 of 42"), and adjacent scene previews
- Off by default; toggleable from Settings or View menu

### Find & Replace

- ProseMirror plugin with DecorationSet for search highlighting
- `Cmd+F` opens find, `Cmd+Shift+H` opens find-and-replace
- Case sensitivity toggle, prev/next match navigation
- Replace-all is a single ProseMirror transaction (one undo step)

### Update Notifications

- `Help → Check for Updates` performs an in-app version check
- Non-intrusive `UpdateToast` shown when a newer version is available
- Powered by `updateStore.svelte.ts`; never blocks startup or writes
  localStorage nags

### Theme System

- Dark mode (default) and light mode — both first-class
- Design tokens live in `src/lib/styles/tokens.css` under `[data-theme]` selectors; base rules in `src/lib/styles/base.css`; both imported by `+layout.svelte`
- Theme state managed by `themeStore.svelte.ts` with `$state` rune
- Persisted to `localStorage` under key `scriptty-theme`
- Accessible via Settings modal (gear icon in status bar)
- Palette from the app icon: night blue and a white line, with bulb yellow for the main action and unsaved state. Full guide: `.claude/skills/ui-design/SKILL.md`
- Line drawings live in `src/lib/components/illustrations/` (`Logo`, `TeaShopScene`, `Spot`, `SceneFrame`) and take their colours from tokens

### Story Mode

- Full-screen narrative writing view, toggled with Cmd+Shift+L
- Page-card styling matching the screenplay editor (white page, box shadow, centered)
- Malayalam input support via InputModeManager singleton (same Ctrl+Space toggle)
- Status bar with language mode indicator and scheme selector
- Word count display in toolbar
- Escape to close, returns to screenplay editor

### Scene Cards

- Per-scene breakdown for shoot planning
- Auto-populated: scene number, heading, location, time, characters, page estimate
- Manually editable: scene description, shoot notes
- Grid view accessible via Cmd+Shift+K, replaces editor as full-panel view
- Data stored in `scene_cards` field of `.screenplay` file

### Dirty-State Guard

- Native OS confirmation dialog (Save / Don't Save / Cancel) via `message` from plugin-dialog
- Intercepts: New, Open (buttons + menu + keyboard), Close Script, window close, Quit (custom menu item)
- `documentStore.confirmIfDirty()` — single entry point for all guard checks
- Custom quit menu item replaces `PredefinedMenuItem::quit` to allow frontend interception

### Menu Bar

- Built in `src-tauri/src/menu.rs`. Each item has an id; a click sends `menu-<id>` to `+page.svelte` (`theme:dark` sends `menu-theme` with `dark`)
- `+page.svelte` calls the `update_menu` command to grey out items that cannot be used and to tick what is on
- macOS has its own app menu (About, Settings, Quit) and Window menu; on Windows and Linux those items sit in File, Edit and Help
- ⌘1 to ⌘5 set the line type. Views are ⌘⇧J, ⌘⇧K, ⌘⇧L

### Close Script

- `File → Close Script` (⌘W), the logo in the title bar, or the command palette closes the script and shows the Welcome screen
- `documentStore.closeDocument()` does the work; `closeScript()` in `+page.svelte` also closes the script's windows
- With no script open, ⌘W closes the window. `Close Window` is ⌘⇧W

### Character Autocomplete

- Triggers after 2 characters typed in a Character element
- Suggests only names already present in the document
- Unicode-aware — Malayalam names and English names in the same pool
- Dismissed with Escape, accepted with Enter or Tab

### Settings Modal

- Consolidated settings — language mode, keyboard scheme, font, text size, scene numbers, theme
- A centered window with the controls on the left and a sample page on the right that shows each choice
- Opens from gear icon in the editor status bar (bottom-left)
- Font, text size and scene numbers belong to the open script, so they are hidden when none is open
- Escape to close, click outside to dismiss

### Modal Architecture (issue #108)

Two distinct modal idioms — pick the one that matches the surface:

| Idiom             | Examples                                                               | When to use                                                                                           |
| ----------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **Centered card** | Settings, Metadata, Export, Statistics, About, Help, SeriesTitleDialog | Forms, references, anything with multiple inputs or its own focus context. Backdrop dims the page.    |
| **Popover**       | Command Palette dropdown, episode switcher                             | Quick lookups anchored to a trigger that should not block the page. Invisible click-catcher backdrop. |

All centered modals share tokens defined in `src/lib/styles/tokens.css`:

- `--modal-radius` (16px), `--modal-padding` (24px)
- `--modal-w-sm` (420px), `--modal-w-base` (480px), `--modal-w-lg` (960px)
- `--modal-shadow`, `--modal-anim-duration` (150ms)
- `--modal-title-size` (24px), used by the `.display-title` class
- `--backdrop-blur` (3px)
- `--popover-z` (900) sits **below** `--modal-z` (1000) so a centered modal opened from inside a popover correctly overlays it
- `--modal-z-stacked` (1100) for modals launched on top of another modal (e.g. SeriesTitleDialog from WelcomeScreen)

Add to the tokens — don't hardcode new modal geometry per component.

### Editor Layout

- Continuous page view — single scrollable editor without page breaks
- ProseMirror editor uses min-height for seamless infinite scroll
- The window fills the screen (maximized) the first time, then opens the way the writer left it (`tauri-plugin-window-state`: size, place, maximized, full screen)

---

## Commands

### Development

```bash
# Start frontend dev server only
npm run dev

# Start full Tauri dev (frontend + backend + opens window)
cargo tauri dev

# Type check frontend only (no emit)
npx tsc --noEmit

# Lint frontend
npm run lint

# Check Rust compilation without full build (fast)
cd src-tauri && cargo check

# Lint Rust code
cd src-tauri && cargo clippy

# Format Rust code
cd src-tauri && cargo fmt
```

### Build

```bash
# Production build — outputs installer to src-tauri/target/release/bundle/
cargo tauri build
```

---

## Coding Standards

### TypeScript / Svelte

- TypeScript strict mode — no `any` types anywhere
- Svelte 5 runes syntax only: `$state`, `$derived`, `$effect`, `$props`
- Do not use legacy Svelte 4 syntax (`onMount` is acceptable, reactive `$:` is not)
- All Tauri command calls must handle errors explicitly — never assume success
- Use `invoke` from `@tauri-apps/api/core` for all Rust command calls

### Rust

- Follow standard Rust naming: `snake_case` for functions/variables, `PascalCase` for
  types and structs
- Never use `unwrap()` in Tauri command handlers — always use `?` or match on errors
- All public functions must have a doc comment (`///`)
- Return `Result<T, String>` from Tauri commands that can fail. For genuinely
  infallible commands, return `T` directly — don't fake a `Result` (see #91 / commit
  3f6d516 dropping `Result` from `new_screenplay`)
- Use `serde` for all JSON serialization/deserialization
- Keep `cargo clippy` and `npx svelte-check` at zero warnings — both are gates
  before any commit

---

## What is Tauri? (Reference)

Tauri is a desktop app framework. The frontend (Svelte) runs inside the OS's built-in
WebView (WebKit on Mac, WebView2 on Windows, WebKitGTK on Linux). The backend is a
compiled Rust binary. The two communicate via **commands** — the frontend calls a Rust
function using `invoke()`, Rust executes it and returns a result.

This means:

- UI logic, editor, input methods → Svelte/TypeScript
- File I/O, PDF generation, OS integration → Rust
- No server, no network, fully offline

---

### Parenthetical Elements

- Parentheses are stored **in content** (commit 27a126f / issue #59) — not via
  CSS pseudo-elements. Copy/paste, Fountain export, and external editors all see
  the literal `( )` characters.
- Empty parentheticals still render `()` on one line (trailing `<br>` hidden).
- All export formats defensively wrap in parens if the content somehow lacks them.

## Remaining Work

### Medium Term

- **Revision mode** — track changes per draft, asterisk marks in margin, Hollywood color cycle
- **Draft history** — save snapshots on each save, restore from history, max 50 per file

## Deferred (Do Not Implement Yet)

- FDX (Final Draft XML) export
- Rachana font / traditional Malayalam orthography
- Real-time collaboration
- Cloud sync
- Mobile support

---

## Key Constraints (Non-negotiable)

- Fully offline — zero network calls at runtime
- No server setup required for end users
- Single installable binary — works on macOS, Windows, Linux out of the box
- Malayalam rendering via bundled fonts only — no OS font dependency
- Malayalam input works without any OS IME installation
- All data stored locally in .screenplay files — no database, no cloud
