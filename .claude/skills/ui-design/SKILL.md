---
name: scriptty-ui-design
description: UI/UX design skill for Scriptty — offline Malayalam/English screenwriting desktop app. Use this skill for any frontend design work: revamping components, adding dark/light mode, styling the editor, TitleBar, SceneNavigator, modals, status bar, or any visual element of the app.
---

# Scriptty design system

The look comes from the app icon by Hiran: a clapperboard drawn in one white line on night blue.
The app and the website (stultus.in/scriptty) share it.

## Principles

1. The script page is the main thing on screen. Everything around it is quieter.
2. One line, few colours. Drawings and icons use the same rounded line as the logo.
3. Yellow is rare. It marks the main action and unsaved work at night, and light in drawings.
4. Night and Day are both designed. Check every change in both.
5. A new look never changes how a feature behaves.

## Tokens

All values are in `src/lib/styles/tokens.css`. Components use token names and never write their own
colours. The one exception is the front page (`titleArt.ts`, `TitlePage`), which has printed inks of its own.

| Token                                                                            | Use                                               |
| -------------------------------------------------------------------------------- | ------------------------------------------------- |
| `--surface-base`, `-elevated`, `-float`                                          | Window, bars and panels, dialogs                  |
| `--surface-hover`, `-active`                                                     | Pointer states                                    |
| `--page-bg`, `--text-on-page`, `--page-day`, `--page-night`, `--page-transition` | The script page, light in both themes             |
| `--text-primary`, `-secondary`, `-muted`                                         | Text. Every pair with a surface is at least 4.5:1 |
| `--accent`, `--accent-muted`, `--text-on-accent`                                 | Selection, links, focus                           |
| `--primary`, `--text-on-primary`                                                 | The one main button on a surface                  |
| `--accent-warm`, `--accent-deep`                                                 | Attention; warnings and removal                   |
| `--scene-day`, `--scene-night`                                                   | Time of day wherever scenes are listed            |
| `--sky`, `--line`, `--bulb`                                                      | Drawings                                          |

## Type

- `--logo-font` (Nupuram Bold): the word "Scriptty" in the logo and nowhere else. It is too playful for the writer's own titles.
- `--display-font`: titles, scene places, card names. It is the font the writer chose, Manjari or Noto Sans Malayalam. Use the `.display-title` class for the title of a view or dialog.
- `--ui-font`: everything else in the interface. System font for Latin, the writer's font for Malayalam.
- `+layout.svelte` puts the chosen font on `<html data-font>`; `tokens.css` does the rest.
- `--editor-font-en` then `--editor-font-ml`: script text only. Keep `--editor-font-en` a single family, or a system font will catch Malayalam letters.
- 11px is the smallest size. Sentence case. Any new font must come from SMC.

Avoid: small spaced capitals above headings, numbered section labels ("№ 01"), one coloured or
italic word in a heading, and dividers used as decoration.

## Shape

- `--radius-sm` for controls, `--radius` for rows and fields, `--radius-lg` for cards, `--modal-radius` for dialogs.
- Shadows only on things that float: the page, popovers, dialogs, notices.
- `--page-width` and `--page-scale` size the script page and the Story page. On wide windows the page and its text grow together so lines break in the same places. Any size inside the page must be multiplied by `--page-scale`.
- Title bar 38px, status bar 28px. Do not make the title bar taller than 42px.

## Drawings

In `src/lib/components/illustrations/`:

- `Logo`: the clapperboard line. Use a heavier `stroke` at small sizes.
- `TeaShopScene`: the website's "Last Bus" scene, for Welcome and About. Rain at night, morning by day.
- `Spot`: small drawings for empty states and notices.
- `SceneFrame`: one frame per scene, on cards and in the sidebar. It draws only what every script has: inside or outside, and the time of day. It never tries to draw the place, because most place names are in Malayalam. `sceneMeta.ts` reads headings in both languages.

`Icon.svelte` holds the interface icons and `ElementIcon.svelte` the six screenplay elements.

Use a drawing where the screen would otherwise be empty. Never put one beside text the writer is
working on, and never put words in one. They are `aria-hidden` and never take clicks.

## Guide

The words are in `src/lib/guide/chapters.ts`; the drawings and exercises are in
`src/lib/components/guide/`. One idea per step, two short paragraphs at most, the rest under "More
about this". When a feature or shortcut changes, change its step too. `ElementPractice` copies the
Tab and Enter rules from `editor/keymap.ts`.

## Numbers

Page counts come from `src/lib/screenplayLength.ts`, which follows the layout of the PDF. Do not
estimate pages any other way.

## Motion

Colour changes use `--motion-fast` or `--motion-base`; things that slide in use `--motion-slow`.
Do not animate the script page. Reduced motion is handled in `base.css`.

## Before you finish

- Look at the change in Night and Day, and at a 900px wide window.
- Focus is visible with the keyboard, and hover is visible with the mouse.
- `npx svelte-check` and `npm run lint` show no warnings.

## Shared pieces

- `EmptyState`: drawing, one line, one button, for any list with nothing in it
- `TimeGlyph`: sun, moon and the hours between, coloured by `--time-*`
- `InputMark`: language tiles and keyboard marks. Letters are paths, not text, because WebKit does not centre small text the way Chrome does
- `Spinner`: a film reel, for anything over about 300ms
- `styles/window.css`: the shell for small windows (`.small-window`, `.window-close`, `.window-foot`)
- `announcer.say()`: tells screen readers about a change that is only visible, such as a moved scene
- `lib/motion.ts`: use `duration()` and `scrollBehavior()` for motion started from code, so less-motion settings are respected
- Anything that can be dragged also moves with Alt and an arrow key
