// Tauri commands for PDF, Fountain, and plain text export
//
// These commands are called from the Svelte frontend via `invoke()`.
// Each command receives a ScreenplayDocument, processes it, and returns
// the exported data or an error string.
//
// Invariant: the frontend always sends a *film-shaped* document (i.e.
// `project_type == Film` with real content in the top-level fields).
// For series projects the Export modal flattens the active episode (or
// the whole series with `episode_boundary` markers between episodes)
// via `documentStore.activeExportDocument` / `buildSeriesExportDocument`
// before invoking any of these commands. That keeps this file free of
// ProjectType branching — the PDF pipeline walks a single
// content/meta/settings/scene_cards tuple regardless of source.

use crate::fonts;
use crate::screenplay::document::ScreenplayDocument;
use crate::screenplay::fountain;
use crate::screenplay::pdf;
use crate::screenplay::plaintext;
use serde::Deserialize;
// `Emitter` is a Tauri trait that adds the `.emit(event, payload)` method
// onto AppHandle — it lets Rust push a named event to the frontend webview
// so the UI can show a toast/warning without blocking the export.
use tauri::Emitter;

/// The set of font slugs the app recognizes. Kept in sync with
/// `src/lib/components/SettingsModal.svelte` — if a new bundled font is
/// added here, add its slug here and its loader in `fonts::bundled_fonts()`.
const KNOWN_FONT_SLUGS: &[(&str, &str)] = &[
    ("noto-sans-malayalam", "Noto Sans Malayalam"),
    ("manjari", "Manjari"),
];

/// The Typst family name used when a document carries an unknown font slug.
/// Stays the default the rest of the app assumes.
const FALLBACK_FONT_NAME: &str = "Noto Sans Malayalam";

/// Map a font slug from `document.settings.font` to the Typst font family name.
///
/// Returns the resolved family plus `Some(slug)` when the slug wasn't
/// recognized — callers use that to emit a `font-fallback` event so the
/// UI can surface a toast instead of the old silent stderr-only warning
/// (issue #50). In packaged builds stderr is hidden, so without the event
/// the user would get a silently-different PDF.
fn resolve_font_name(slug: &str) -> (&'static str, Option<String>) {
    for (known_slug, family) in KNOWN_FONT_SLUGS {
        if slug == *known_slug {
            return (family, None);
        }
    }
    eprintln!(
        "[scriptty] export: unknown font slug {:?}, falling back to {:?}",
        slug, FALLBACK_FONT_NAME
    );
    (FALLBACK_FONT_NAME, Some(slug.to_string()))
}

/// If `resolve_font_name` fell back, push a `font-fallback` event to the
/// frontend so the UI can show a toast. `let _ = ...` swallows emit
/// failures — a missed warning is cosmetic, never worth aborting an export.
fn warn_font_fallback(app: &tauri::AppHandle, unknown_slug: Option<String>) {
    if let Some(slug) = unknown_slug {
        let _ = app.emit(
            "font-fallback",
            serde_json::json!({
                "requested": slug,
                "fallback": FALLBACK_FONT_NAME,
            }),
        );
    }
}

/// Generates Typst markup from a screenplay document.
///
/// Returns the Typst markup string for debugging and preview purposes.
/// This is useful during development while PDF compilation is being implemented,
/// and may also be useful for advanced users who want to customize the Typst source.
///
/// # Arguments
///
/// * `document` — The full `.screenplay` document, deserialized from JSON by Tauri.
///
/// # Returns
///
/// * `Ok(String)` — The generated Typst markup source code.
/// * `Err(String)` — An error message if markup generation fails.
#[tauri::command]
pub fn export_typst_markup(
    document: ScreenplayDocument,
    app: tauri::AppHandle,
) -> Result<String, String> {
    // `resolve_font_name` returns `(name, Option<unknown_slug>)`; the helper
    // emits a `font-fallback` event when the slug wasn't recognized so the
    // UI can show a toast instead of producing a silently-different PDF.
    let (font_name, unknown) = resolve_font_name(&document.settings.font);
    warn_font_fallback(&app, unknown);

    // `&document.content` passes a reference (borrow) to the content field.
    // We don't need to take ownership — we just need to read the JSON.
    // `&document.meta` passes a reference to the metadata so the markup generator
    // can include a title page if the screenplay has a title set.
    Ok(pdf::generate_typst_markup(
        &document.content,
        font_name,
        &document.meta,
        false,
        document.settings.scene_number_start,
        false,
        &document.scene_cards,
        false,
    ))
}

/// Exports a screenplay document as PDF bytes.
///
/// The document's ProseMirror JSON content is converted to Typst markup,
/// then compiled to PDF with the selected font embedded. The PDF bytes
/// are returned to the frontend, which can then save them to disk.
///
/// # Arguments
///
/// * `document` — The full `.screenplay` document, deserialized from JSON by Tauri.
///
/// # Returns
///
/// * `Ok(Vec<u8>)` — The raw PDF file bytes ready to write to disk.
/// * `Err(String)` — An error message if PDF generation fails.
#[tauri::command]
pub fn export_pdf(document: ScreenplayDocument, app: tauri::AppHandle) -> Result<Vec<u8>, String> {
    // `bundled_fonts()` returns a Vec<BundledFont> — all fonts compiled into the binary.
    let bundled = fonts::bundled_fonts();

    // Resolve + emit a `font-fallback` event when the slug isn't recognized,
    // so the frontend can warn the user instead of producing a silently
    // different PDF.
    let (font_name, unknown) = resolve_font_name(&document.settings.font);
    warn_font_fallback(&app, unknown);
    let font = bundled.iter().find(|f| f.name == font_name);

    // `ok_or_else` converts an Option to a Result:
    // Some(value) → Ok(value), None → Err(the error string we provide).
    // The `?` at the end means: if this is Err, return that error immediately
    // from the whole function. This is Rust's error propagation operator.
    let font = font.ok_or_else(|| "Selected font not found in bundled fonts".to_string())?;

    // Build the FontData struct that pdf::generate_pdf expects.
    // `font.regular` and `font.bold` are `&'static [u8]` — static byte slices
    // that live for the entire program because they were embedded at compile time.
    let font_data = pdf::FontData {
        regular: font.regular,
        bold: font.bold,
    };

    // Pass `&document.meta` so the PDF includes a title page when metadata is present.
    pdf::generate_pdf(&document.content, font_name, &font_data, &document.meta)
}

/// Exports a screenplay document as PDF bytes in Indian two-column format.
///
/// Indian format places visuals/action in the left column (58%) and
/// audio/dialogue in the right column (42%). Scene headings span full width.
/// This is the standard format used by Indian film industries including Malayalam cinema.
///
/// The font resolution logic is identical to `export_pdf()` — the same bundled fonts
/// are used, just with a different page layout.
///
/// # Arguments
///
/// * `document` — The full `.screenplay` document, deserialized from JSON by Tauri.
///
/// # Returns
///
/// * `Ok(Vec<u8>)` — The raw PDF file bytes in Indian two-column format, ready to write to disk.
/// * `Err(String)` — An error message if PDF generation fails.
#[tauri::command]
pub fn export_pdf_indian(
    document: ScreenplayDocument,
    app: tauri::AppHandle,
) -> Result<Vec<u8>, String> {
    // `bundled_fonts()` returns all fonts compiled into the binary as a Vec<BundledFont>.
    let bundled = fonts::bundled_fonts();

    // Resolve + warn on unknown slug — same pattern as `export_pdf`.
    let (font_name, unknown) = resolve_font_name(&document.settings.font);
    warn_font_fallback(&app, unknown);
    let font = bundled.iter().find(|f| f.name == font_name);

    // `ok_or_else` converts Option to Result: Some(val) → Ok(val), None → Err(...).
    // The `?` operator propagates the error — if the font isn't found, the function
    // returns early with this error message.
    let font = font.ok_or_else(|| "Selected font not found in bundled fonts".to_string())?;

    // Build the FontData struct with regular and bold font byte slices.
    // These are `&'static [u8]` — static references to font bytes embedded in the binary.
    let font_data = pdf::FontData {
        regular: font.regular,
        bold: font.bold,
    };

    // Call the Indian two-column PDF generator instead of the Hollywood one.
    // Pass `&document.meta` so the Indian format PDF also includes a title page.
    pdf::generate_pdf_indian(&document.content, font_name, &font_data, &document.meta)
}

/// Options for the combined PDF export — specifies which sections to include
/// and which screenplay format to use.
///
/// This struct is deserialized from the frontend's JSON payload. Each boolean
/// field corresponds to a checkbox in the Export modal.
#[derive(Deserialize)]
pub struct ExportOptions {
    /// Include the title page (from metadata)
    pub include_title_page: bool,
    /// Include the synopsis section (from story.synopsis)
    pub include_synopsis: bool,
    /// Include the treatment section (from story.treatment)
    pub include_treatment: bool,
    /// Include the screenplay content
    pub include_screenplay: bool,
    /// Include the narrative (full-length story)
    pub include_narrative: bool,
    /// Include scene cards breakdown
    pub include_scene_cards: bool,
    /// Render the breakdown in compact mode — each card shows only
    /// its eyebrow, slug, and cast (no description / notes /
    /// location group). Useful as a shoot-day overview where the
    /// AD doesn't need the full body. `#[serde(default)]` so older
    /// frontends that don't send the field default to detailed
    /// (the previous-and-still-default behavior).
    #[serde(default)]
    pub compact_scene_cards: bool,
    /// Include the Daily Shoot List — scenes grouped by scheduled_date,
    /// sub-grouped by location_group, with page-eighths totals per day.
    /// `#[serde(default)]` so older frontends omit the field harmlessly. (#124)
    #[serde(default)]
    pub include_shoot_list: bool,
    /// Pre-computed shoot-list rows as JSON. The frontend already knows the
    /// auto-detected location/time/character-count per scene (it builds them
    /// for the Cards view), so we hand the assembled list to the backend
    /// rather than recomputing here. Each item shape:
    ///   { scheduled_date, location_group, scene_number, heading, location,
    ///     time, character_count, eighths }
    /// `#[serde(default)]` so the field can be omitted when the section
    /// isn't requested. (#124)
    #[serde(default)]
    pub shoot_list_data: serde_json::Value,
    /// Screenplay format: "hollywood" or "indian"
    pub format: String,
    /// Insert a page break after each scene in the PDF
    pub page_break_after_scene: bool,
    /// Include the auto-generated "characters: X, Y, Z" line below each scene heading.
    /// `#[serde(default)]` lets older frontends omit the field without breaking.
    #[serde(default)]
    pub characters_below_heading: bool,
    /// Stamp page numbers in the top-right of every body page.
    /// `#[serde(default)]` defaults this to `false` when older frontends omit it —
    /// picking "off" by default so page numbers only appear when opted in.
    #[serde(default)]
    pub include_page_numbers: bool,
    /// Pre-computed scene cards data as JSON (auto-populated fields computed by frontend)
    pub scene_cards_data: serde_json::Value,
}

/// Combined PDF export — generates a single PDF with user-selected sections.
///
/// The frontend sends the document and an ExportOptions struct specifying which
/// sections to include. The Typst markup for each section is concatenated into
/// a single document and compiled to PDF.
///
/// # Arguments
/// * `document` — The full screenplay document
/// * `options` — Export options specifying which sections to include
///
/// # Returns
/// * `Ok(Vec<u8>)` — The combined PDF bytes
/// * `Err(String)` — Error if PDF generation fails
#[tauri::command]
pub fn export_combined_pdf(
    document: ScreenplayDocument,
    options: ExportOptions,
    app: tauri::AppHandle,
) -> Result<Vec<u8>, String> {
    let bundled = fonts::bundled_fonts();

    // Resolve + warn on unknown slug so the UI can surface a toast.
    let (font_name, unknown) = resolve_font_name(&document.settings.font);
    warn_font_fallback(&app, unknown);
    let font = bundled.iter().find(|f| f.name == font_name);

    let font = font.ok_or_else(|| "Selected font not found in bundled fonts".to_string())?;
    let font_data = pdf::FontData {
        regular: font.regular,
        bold: font.bold,
    };

    // Build the combined Typst markup by conditionally including each section.
    // We start with the screenplay markup (which includes the preamble/page setup),
    // then append additional sections as needed.

    let mut markup = String::new();

    // Track whether any content has been emitted — used to decide whether
    // subsequent sections need a `#pagebreak()` before them. Without this,
    // the first section would emit a pagebreak into empty space, creating
    // a blank leading page.
    let mut has_content = false;

    // If we're including the screenplay, use the appropriate format generator
    // which already includes the Typst preamble and optionally the title page.
    if options.include_screenplay {
        // Create a meta that may or may not include title page based on the option
        let meta_for_export = if options.include_title_page {
            document.meta.clone()
        } else {
            // Empty meta = no title page
            Default::default()
        };

        markup = if options.format == "indian" {
            pdf::generate_indian_markup(
                &document.content,
                font_name,
                &meta_for_export,
                options.page_break_after_scene,
                document.settings.scene_number_start,
                options.characters_below_heading,
                &document.scene_cards,
                options.include_page_numbers,
            )
        } else {
            pdf::generate_typst_markup(
                &document.content,
                font_name,
                &meta_for_export,
                options.page_break_after_scene,
                document.settings.scene_number_start,
                options.characters_below_heading,
                &document.scene_cards,
                options.include_page_numbers,
            )
        };
        has_content = true;
    } else {
        // No screenplay — we still need a Typst preamble for the prose/scene card sections.
        // Use symmetric margins and comfortable prose settings as the base.
        // Individual sections (prose, scene cards) will override margins as needed
        // via their own `#set page(...)` calls.
        let base_numbering = if options.include_page_numbers {
            r#", numbering: "1.", number-align: right + top"#
        } else {
            ""
        };
        markup.push_str(&format!(
            r#"#set page(paper: "a4", margin: (top: 2.5cm, bottom: 2.5cm, left: 3cm, right: 3cm){})
#set text(font: "{}", size: 12pt)
#set par(justify: true, leading: 0.8em)
"#,
            base_numbering, font_name
        ));

        // If title page is requested without screenplay, generate a standalone title page
        if options.include_title_page && document.meta.front_page.is_some() {
            markup.push_str(&pdf::generate_title_page_markup(
                &document.meta,
                options.include_page_numbers,
            ));
            has_content = true;
        }
    }

    // Append synopsis section if requested.
    // `.trim().is_empty()` (not just `.is_empty()`) skips whitespace-only
    // bodies so a section heading isn't rendered with a blank page below it
    // when the user has typed and then deleted the prose (issue #47).
    if options.include_synopsis && !document.story.synopsis.trim().is_empty() {
        markup.push_str(&pdf::generate_prose_section_markup(
            "Synopsis",
            &document.story.synopsis,
            font_name,
            &document.meta,
            has_content,
            options.include_page_numbers,
        ));
        has_content = true;
    }

    // Append treatment section if requested
    if options.include_treatment && !document.story.treatment.trim().is_empty() {
        markup.push_str(&pdf::generate_prose_section_markup(
            "Treatment",
            &document.story.treatment,
            font_name,
            &document.meta,
            has_content,
            options.include_page_numbers,
        ));
        has_content = true;
    }

    // Append narrative (full-length story) section if requested
    if options.include_narrative && !document.story.narrative.trim().is_empty() {
        markup.push_str(&pdf::generate_prose_section_markup(
            "Narrative",
            &document.story.narrative,
            font_name,
            &document.meta,
            has_content,
            options.include_page_numbers,
        ));
        has_content = true;
    }

    // Append scene cards section if requested
    if options.include_scene_cards {
        markup.push_str(&pdf::generate_scene_cards_markup(
            &options.scene_cards_data,
            font_name,
            &document.meta,
            has_content,
            options.include_page_numbers,
            options.compact_scene_cards,
        ));
        has_content = true;
    }

    // Append the Daily Shoot List if requested (#124).
    if options.include_shoot_list {
        markup.push_str(&pdf::generate_shoot_list_markup(
            &options.shoot_list_data,
            font_name,
            &document.meta,
            has_content,
            options.include_page_numbers,
        ));
    }

    // Compile the combined markup to PDF
    pdf::compile_markup_to_pdf(&markup, &font_data)
}

/// Exports a screenplay document as formatted plain text.
///
/// Produces a readable screenplay with proper indentation:
/// character names at column 40, dialogue at column 25 with 35-char wrapping,
/// parentheticals at column 35, transitions right-aligned, scene headings uppercase.
///
/// # Arguments
/// * `document` — The full `.screenplay` document, deserialized from JSON by Tauri.
///
/// # Returns
/// * `Ok(String)` — The formatted plain text screenplay.
/// * `Err(String)` — An error message if conversion fails.
#[tauri::command]
pub fn export_plaintext(document: ScreenplayDocument) -> Result<String, String> {
    Ok(plaintext::generate_plaintext(
        &document.content,
        &document.meta,
    ))
}

/// Exports a screenplay document as a Fountain plain-text string.
///
/// Fountain is an open plain-text screenwriting format (fountain.io) that can
/// be read by Highland, Fade In, and other screenwriting tools. The output is
/// UTF-8 encoded, preserving Malayalam text as-is.
///
/// # Arguments
/// * `document` — The full `.screenplay` document, deserialized from JSON by Tauri.
///
/// # Returns
/// * `Ok(String)` — The Fountain-formatted screenplay text.
/// * `Err(String)` — An error message if conversion fails.
#[tauri::command]
pub fn export_fountain(document: ScreenplayDocument) -> Result<String, String> {
    // Pass scene_cards so the export round-trips synopses, sections, and
    // inline notes back into Fountain (#188).
    Ok(fountain::generate_fountain(
        &document.content,
        &document.meta,
        &document.scene_cards,
    ))
}
