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
colours. The one exception is the title page preview in `MetadataModal`, which copies printed ink.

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

- `--display-font` (Nupuram Bold): the wordmark and titles, 16px and up. Use the `.display-title` class for the title of a view or dialog.
- `--ui-font`: everything else in the interface. System font for Latin, Manjari for Malayalam.
- `--editor-font-en` then `--editor-font-ml`: script text only. Keep `--editor-font-en` a single family, or a system font will catch Malayalam letters.
- 11px is the smallest size. Sentence case. Any new font must come from SMC.

Avoid: small spaced capitals above headings, numbered section labels ("№ 01"), one coloured or
italic word in a heading, and dividers used as decoration.

## Shape

- `--radius-sm` for controls, `--radius` for rows and fields, `--radius-lg` for cards, `--modal-radius` for dialogs.
- Shadows only on things that float: the page, popovers, dialogs, notices.
- Title bar 38px, status bar 28px. Do not make the title bar taller than 42px.

## Drawings

In `src/lib/components/illustrations/`:

- `Logo`: the clapperboard line. Use a heavier `stroke` at small sizes.
- `TeaShopScene`: the website's "Last Bus" scene, for Welcome and About. Rain at night, morning by day.
- `Spot`: small drawings for empty states and notices.

Use a drawing where the screen would otherwise be empty. Never put one beside text the writer is
working on, and never put words in one. They are `aria-hidden` and never take clicks.

## Motion

Colour changes use `--motion-fast` or `--motion-base`; things that slide in use `--motion-slow`.
Do not animate the script page. Reduced motion is handled in `base.css`.

## Before you finish

- Look at the change in Night and Day, and at a 900px wide window.
- Focus is visible with the keyboard, and hover is visible with the mouse.
- `npx svelte-check` and `npm run lint` show no warnings.
