// .screenplay JSON schema: content, meta, and settings structs with serde serialization

// `use` brings these traits into scope so we can derive them on our structs.
// Serialize/Deserialize let us convert structs to/from JSON automatically.
use serde::{Deserialize, Serialize};
// `BTreeMap` is a sorted-key map. We use it (instead of `HashMap`) for
// `ScreenplayMeta::extra` so the on-disk JSON has stable, alphabetical key
// ordering — diff-friendly for git-tracked .screenplay files and predictable
// for round-tripping through Fountain export.
use std::collections::BTreeMap;

/// Metadata about the screenplay — title, author info, and draft tracking.
///
/// Stored in the `"meta"` key of a `.screenplay` file.
/// Every string field is `#[serde(default)]` so slim-format or
/// hand-authored `.screenplay` files (including series episodes, which
/// typically omit timestamps) load without a hard parse error. Missing
/// fields become empty strings; the UI treats empty as "not set".
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScreenplayMeta {
    /// The title of the screenplay
    #[serde(default)]
    pub title: String,
    /// The writer's name (or names — use "&" for writing teams, "and" for sequential writers)
    #[serde(default)]
    pub author: String,
    /// The director's name. Uses `default` so old files without this field still load.
    #[serde(default)]
    pub director: String,
    /// A one-line tagline / logline rendered under the title on the title page.
    /// Optional — empty string means "no tagline", and old `.screenplay` files
    /// without this field load with it blank (issue #14).
    #[serde(default)]
    pub tagline: String,
    /// Registration / copyright identifier (e.g. WGA or film-board registration)
    /// shown on the title page alongside contact info. Optional.
    #[serde(default)]
    pub registration_number: String,
    /// A short note printed at the bottom of the title page — typically a
    /// confidentiality line, a "based on" credit, or a dedication. Optional.
    #[serde(default)]
    pub footnote: String,
    /// Contact information (email, phone, agent, etc.)
    #[serde(default)]
    pub contact: String,
    /// Draft revision number. Defaults to 1 via `default_draft_number`
    /// because bare `u32::default()` is 0, and a "Draft 0" label is
    /// surprising on files that simply omit the field.
    #[serde(default = "default_draft_number")]
    pub draft_number: u32,
    /// Human-readable date string for this draft (e.g. "2026-03-08")
    #[serde(default)]
    pub draft_date: String,
    /// ISO timestamp of when the document was first created
    #[serde(default)]
    pub created_at: String,
    /// ISO timestamp of the most recent save
    #[serde(default)]
    pub updated_at: String,
    /// Non-standard title-page metadata preserved for Fountain round-trip.
    ///
    /// Fountain's title page allows arbitrary `Key: value` pairs. Keys we
    /// don't map to a first-class field (`title`, `author`, `director`,
    /// `tagline`, `registration_number`, `footnote`, `contact`, `draft_*`)
    /// land here verbatim — original key spelling, original value, no
    /// transformation. The Fountain exporter emits these back at the top
    /// of the file so a co-writer's custom keys survive a Scriptty
    /// edit-and-resend round-trip.
    ///
    /// `BTreeMap` (not `HashMap`) so the on-disk JSON has stable
    /// alphabetical key ordering — diff-friendly for git-tracked files.
    /// `skip_serializing_if` keeps existing `.screenplay` files byte-clean
    /// when they have no extra metadata: load → save without imports
    /// must not introduce `"extra": {}` into the JSON.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub extra: BTreeMap<String, String>,
    /// How the front page looks, if the writer chose.
    /// `Option` means "a value or nothing". Files without it load as `None`,
    /// and `skip_serializing_if` leaves it out of the file again on save.
    /// A look that cannot be read is dropped, so it never keeps a script shut.
    #[serde(
        default,
        skip_serializing_if = "Option::is_none",
        deserialize_with = "readable_title_art"
    )]
    pub title_art: Option<TitleArt>,
    /// The finished front page. The app sends it along with a PDF export.
    /// `skip_serializing` means it is never written to the script file.
    #[serde(default, skip_serializing)]
    pub front_page: Option<FrontPage>,
}

/// Read the look of the front page, or `None` if the file holds something else
/// there, such as a negative number from a hand-made file.
/// `D: Deserializer` means "whatever is reading the file"; `'de` is the lifetime
/// of the text being read, which serde keeps track of for us.
fn readable_title_art<'de, D>(deserializer: D) -> Result<Option<TitleArt>, D::Error>
where
    D: serde::Deserializer<'de>,
{
    // First take the value as plain JSON, then try to turn it into a look.
    // `.ok()` turns a failure into `None` in place of an error.
    let value = serde_json::Value::deserialize(deserializer)?;
    Ok(serde_json::from_value(value).ok())
}

/// What the writer chose for the front page. `src/lib/titleArt.ts` knows the
/// names and draws the picture.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct TitleArt {
    /// How the page is arranged: "poster", "cover" or "words"
    #[serde(default)]
    pub layout: String,
    /// Name of the drawing, such as "hills" or "kolam"
    #[serde(default)]
    pub design: String,
    /// Name of the colours, such as "monsoon"
    #[serde(default)]
    pub color: String,
    /// The number the drawing is made from. The same number gives the same drawing.
    #[serde(default)]
    pub seed: u32,
}

/// A front page that is ready to print, as `src/lib/frontPage.ts` set it.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct FrontPage {
    /// Everything that is not words, as an SVG the size of the page
    pub art: String,
    /// The words, line by line
    pub lines: Vec<FrontPageLine>,
}

/// One line of text at an exact place. All distances are in points.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct FrontPageLine {
    pub text: String,
    /// From the left edge of the page
    pub x: f64,
    /// From the top of the page to the line the letters stand on
    pub y: f64,
    pub size: f64,
    pub bold: bool,
    /// Such as "#16181d"
    pub color: String,
}

/// Default draft number for `ScreenplayMeta::draft_number` when the field
/// is absent from a `.screenplay` file. We want 1, not the `u32::default()`
/// value of 0, so slim-format files render as "Draft 1".
fn default_draft_number() -> u32 {
    1
}

/// `impl Default` lets us create a ScreenplayMeta with sensible starting values
/// by calling `ScreenplayMeta::default()`.
impl Default for ScreenplayMeta {
    fn default() -> Self {
        // `Self` refers to the type we're implementing Default for (ScreenplayMeta)
        Self {
            title: String::new(),
            author: String::new(),
            director: String::new(),
            tagline: String::new(),
            registration_number: String::new(),
            footnote: String::new(),
            contact: String::new(),
            draft_number: 1,
            draft_date: String::new(),
            created_at: String::new(),
            updated_at: String::new(),
            extra: BTreeMap::new(),
            title_art: None,
            front_page: None,
        }
    }
}

/// User-level settings stored alongside the screenplay document.
///
/// Stored in the `"settings"` key of a `.screenplay` file.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScreenplaySettings {
    /// Which bundled font to use (e.g. "noto-sans-malayalam" or "manjari").
    /// `default` lets slim episode settings (which typically omit default_language)
    /// and any future abbreviated format still load cleanly.
    #[serde(default = "default_font")]
    pub font: String,
    /// Default writing language: "malayalam" or "english"
    #[serde(default = "default_language")]
    pub default_language: String,
    /// Input scheme for Malayalam: "mozhi", "inscript1", or "inscript2"
    #[serde(default = "default_input_scheme")]
    pub input_scheme: String,
    /// Starting scene number — useful when co-writing and this file covers
    /// a specific range of scenes (e.g. 34–44). Defaults to 1.
    /// Uses `default` so old .screenplay files without this field still load.
    /// A custom `deserialize_with` clamps the stored value to 1..=9999 so a
    /// hand-edited 0, negative cast, or absurdly large value can't make the
    /// PDF pipeline's `saturating_sub` silently drop scene character lists.
    #[serde(
        default = "default_scene_number_start",
        deserialize_with = "deserialize_scene_number_start"
    )]
    pub scene_number_start: u32,
    /// When true, the editor shows an auto-generated "characters: …" line
    /// below each scene heading listing every character who speaks in that
    /// scene. Defaults to false so existing files behave exactly as before.
    #[serde(default)]
    pub show_characters_below_header: bool,
    /// Editor font size in pixels. Per-document so a writer with vision
    /// needs can crank it up on a long-form project; PDF output is
    /// unaffected (PDFs use their own fixed sizes). Clamped to 10..=18 on
    /// deserialize so a hand-edited file can't break editor layout
    /// (oversize text would push the gutter / annotations off-screen).
    /// Defaults to 14 — the historical baseline before this setting
    /// existed (#123).
    #[serde(
        default = "default_editor_font_size",
        deserialize_with = "deserialize_editor_font_size"
    )]
    pub editor_font_size: u32,
}

/// Default value for `scene_number_start` — returns 1 so scenes start at 1
/// when the field is missing from an old .screenplay file.
fn default_scene_number_start() -> u32 {
    1
}

/// The one-and-only default font slug. Both `#[serde(default = ...)]` and
/// `impl Default for ScreenplaySettings` reference this constant so the
/// load path and the "brand new settings" path can't drift apart.
pub const DEFAULT_FONT: &str = "manjari";

/// Default font when `.screenplay` files omit `settings.font`. Matches
/// `ScreenplaySettings::default()` so all load paths agree.
fn default_font() -> String {
    DEFAULT_FONT.to_string()
}

/// Default writing language when `.screenplay` files omit
/// `settings.default_language`. Matches `ScreenplaySettings::default()`.
fn default_language() -> String {
    "malayalam".to_string()
}

/// Default input scheme when `.screenplay` files omit
/// `settings.input_scheme`. Matches `ScreenplaySettings::default()`.
fn default_input_scheme() -> String {
    "mozhi".to_string()
}

/// Default editor font size in pixels — the value the app shipped with
/// before `editor_font_size` was added, so old files render unchanged.
fn default_editor_font_size() -> u32 {
    14
}

/// Clamp `editor_font_size` to a sane range on deserialize. Values
/// outside 10..=18 would push the editor's chrome out of alignment
/// (gutter, annotation column) or render text unreadably small. A
/// hand-edited file with a wild value falls back to the nearest valid one.
fn deserialize_editor_font_size<'de, D>(deserializer: D) -> Result<u32, D::Error>
where
    D: serde::Deserializer<'de>,
{
    let raw = u32::deserialize(deserializer)?;
    Ok(raw.clamp(10, 18))
}

/// Clamp `scene_number_start` to a sane range on deserialize.
///
/// The upper bound (9999) is well above anything a real screenplay needs and
/// keeps downstream index math comfortably below `u32::MAX`. The lower bound
/// (1) guarantees the scene counter never pre-decrements into overflow via
/// the `scene_number_start - 1` expression used in the PDF pipeline.
/// `deserialize_with` is serde's hook for running custom logic in the middle
/// of field-level deserialize; we accept the raw `u32`, then clamp.
fn deserialize_scene_number_start<'de, D>(deserializer: D) -> Result<u32, D::Error>
where
    D: serde::Deserializer<'de>,
{
    // Accept the raw value first, then clamp. If the JSON holds a negative
    // or a number larger than u32 can represent, serde itself errors out —
    // that's fine; the outer load path falls back to defaults on parse error.
    let raw = u32::deserialize(deserializer)?;
    Ok(raw.clamp(1, 9999))
}

impl Default for ScreenplaySettings {
    fn default() -> Self {
        Self {
            font: DEFAULT_FONT.to_string(),
            default_language: "malayalam".to_string(),
            input_scheme: "mozhi".to_string(),
            scene_number_start: 1,
            show_characters_below_header: false,
            editor_font_size: 14,
        }
    }
}

/// Story development sections — Idea, Synopsis, Treatment, and Narrative.
///
/// Stored in the `"story"` key of a `.screenplay` file.
/// These are plain text sections the writer uses to develop the story
/// before and during scripting.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct ScreenplayStory {
    /// One to three lines — the core premise / elevator pitch
    pub idea: String,
    /// A few paragraphs — the full story in prose (300–800 words typical)
    pub synopsis: String,
    /// Full narrative prose — scene-by-scene treatment (2,000–10,000+ words)
    pub treatment: String,
    /// Full-length story text — an independent long-form narrative.
    /// Uses `default` so old files without this field still load.
    #[serde(default)]
    pub narrative: String,
}

/// Per-scene breakdown card for shoot planning.
///
/// Stored in the `"scene_cards"` array of a `.screenplay` file.
/// Auto-populated fields (location, time, characters) are derived at runtime
/// from the screenplay content — only manually-written fields are stored.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SceneCard {
    /// 0-based pointer into the **flat** ordered list of `scene_heading`
    /// nodes in the screenplay content — `scene_index: 0` is the first
    /// scene in document order, `scene_index: 1` is the second, etc.
    ///
    /// Not a stable ID: when scenes are reordered or deleted, every card's
    /// `scene_index` is rewritten to stay aligned with the new document
    /// order (see `SceneCardsView.svelte` drag/delete handlers).
    ///
    /// Series invariant: when a series is exported, each episode's cards
    /// are offset into a single flattened scene list by the frontend
    /// (`buildSeriesExportDocument` in `ExportModal.svelte`) — by the time
    /// Rust sees the document, `scene_index` is already flat across all
    /// episodes. The PDF generator in `pdf.rs` relies on that flattening.
    pub scene_index: usize,
    /// Short scene description written by the writer (2–4 lines)
    pub description: String,
    /// Shoot notes — equipment, stunts, VFX flags, location notes
    pub shoot_notes: String,
    /// Comma-separated list of characters who are physically in the scene but
    /// never have a dialogue line (background extras, silent antagonists). The
    /// character-list collector merges these with auto-detected speakers. Old
    /// .screenplay files don't carry this, hence `#[serde(default)]`.
    #[serde(default)]
    pub extra_characters: String,
    /// ISO date string (e.g. "2026-05-12") for when this scene is
    /// scheduled to shoot. Optional — empty string means "unscheduled".
    /// Used by the Schedule report and a future Daily Shoot List PDF
    /// to group scenes by shoot day. Stored as a free-form string
    /// rather than a typed date so writers can use partial values
    /// (e.g. "Day 3", "TBD") during early planning. (#124)
    #[serde(default)]
    pub scheduled_date: String,
    /// Free-text grouping tag for shoot planning — typically the
    /// real-world filming location (a single soundstage, a backlot
    /// street, a specific house) which may host multiple in-script
    /// locations. Empty string means "no group". The SceneCardsView's
    /// "Group by location" toggle uses this to cluster cards. (#124)
    #[serde(default)]
    pub location_group: String,
}

/// Default ProseMirror document JSON — a single empty scene heading.
///
/// Matches the frontend's `createInitialDoc()` shape so a missing or null
/// `content` field deserializes to something the PDF pipeline can walk
/// (and the editor can render) instead of an empty/broken state.
fn default_content() -> serde_json::Value {
    serde_json::json!({
        "type": "doc",
        "content": [
            { "type": "scene_heading" }
        ]
    })
}

/// Map JSON `null` to `default_content()` while preserving every other
/// value as-is. Serde's own `default` only fires when the field is
/// absent, not when it's present-but-null — which is exactly what
/// `new_screenplay()` historically wrote. This hook covers both cases
/// at the same boundary.
fn deserialize_content<'de, D>(deserializer: D) -> Result<serde_json::Value, D::Error>
where
    D: serde::Deserializer<'de>,
{
    let raw = serde_json::Value::deserialize(deserializer)?;
    if raw.is_null() {
        Ok(default_content())
    } else {
        Ok(raw)
    }
}

/// Top-level kind of the document. Films are single screenplays (the
/// original and still default shape); Series projects hold multiple
/// episodes, each of which is a complete screenplay of its own.
///
/// Serialized as lowercase JSON strings — `"film"` or `"series"` — so the
/// on-disk format reads naturally. Defaults to `Film` so every existing
/// `.screenplay` file opens unchanged (issue: series support).
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ProjectType {
    #[default]
    Film,
    Series,
}

/// Lifecycle marker for an episode (#141). Helps the writer track which
/// episodes are still in the loglines / outline phase versus which are
/// drafted, in revision, or fully locked.
///
/// Serialized as a lowercase string — `"outline"`, `"draft"`,
/// `"revision"`, `"final"`. Defaults to `Outline`, so any existing
/// `.screenplay` file (where the field is absent) loads as Outline
/// without complaint. (`#[serde(default)]` on the host field handles
/// the absent-key case; `Default` here picks the value used.)
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum EpisodeStatus {
    #[default]
    Outline,
    Draft,
    Revision,
    Final,
}

/// One episode inside a Series project. Mirrors the film-level fields so
/// every existing editor feature (scene navigator, export, scene cards,
/// story panel) can operate on an episode without changing its code path.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Episode {
    /// UUID minted by the frontend when the episode is created. Stable
    /// across renames and reorders so UI state (expanded/collapsed folder,
    /// active selection) survives edits.
    pub id: String,
    /// Display number, typically 1-based and sequential after reorder.
    pub number: u32,
    /// Episode title (e.g. "Pilot", "The Return"). Can be empty.
    pub title: String,
    /// Lifecycle marker — see EpisodeStatus. `#[serde(default)]` so
    /// existing `.screenplay` files (which predate the field) load as
    /// Outline.
    #[serde(default)]
    pub status: EpisodeStatus,
    #[serde(default = "default_content", deserialize_with = "deserialize_content")]
    pub content: serde_json::Value,
    /// Each episode's meta mirrors the film-level meta. `#[serde(default)]`
    /// so authors can write minimal episode blocks (just id/number/title/content)
    /// and still get a valid deserialize.
    #[serde(default)]
    pub meta: ScreenplayMeta,
    /// Same rationale as `meta` — slim episodes can omit settings entirely.
    #[serde(default)]
    pub settings: ScreenplaySettings,
    #[serde(default)]
    pub story: ScreenplayStory,
    #[serde(default)]
    pub scene_cards: Vec<SceneCard>,
}

/// Series-level container. Only present when the document's `project_type`
/// is `Series`; in Film mode the top-level meta/settings/story/content/
/// scene_cards are used directly.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct SeriesData {
    /// The series name (e.g. "The Return"). Shown above the episode list
    /// and used as the series-level title page on full-series exports.
    pub title: String,
    /// Ordered list of episodes. Order is authoritative; `number` tracks
    /// the display number and is resynced by the frontend on reorder.
    pub episodes: Vec<Episode>,
}

/// The complete `.screenplay` document — the top-level JSON structure.
///
/// The `content` field holds the ProseMirror editor state as arbitrary JSON.
/// We use `serde_json::Value` here because ProseMirror's document format is
/// a deeply nested JSON tree whose exact shape is defined by the frontend
/// schema, not by Rust types.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScreenplayDocument {
    /// `"film"` (default) or `"series"`. Films use the top-level meta/
    /// settings/story/content/scene_cards fields directly; series files use
    /// the `series` container and the top-level fields are placeholders.
    #[serde(default, rename = "type")]
    pub project_type: ProjectType,
    /// Series container — only meaningful when `project_type` is `Series`.
    /// Absent on every film file (including all existing ones).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub series: Option<SeriesData>,
    /// The ProseMirror document JSON — an arbitrary JSON value.
    /// Older `.screenplay` files written before the editor schema stabilized
    /// may omit this field entirely, and `new_screenplay()` historically wrote
    /// an explicit `null` here. The custom `deserialize_with` hook maps both
    /// cases to a minimal doc with one empty scene heading (matching the
    /// editor's `createInitialDoc()` shape), so the PDF pipeline renders a
    /// blank scene instead of an empty body (see issues #44/#45).
    #[serde(default = "default_content", deserialize_with = "deserialize_content")]
    pub content: serde_json::Value,
    /// Screenplay metadata (title, author, draft info).
    /// `#[serde(default)]` so series files — which carry real meta inside
    /// each episode — can omit the top-level block entirely, and so any
    /// future slim-format film exporter can write nothing here without
    /// breaking the loader.
    #[serde(default)]
    pub meta: ScreenplayMeta,
    /// User-level settings (font, language, input scheme).
    /// Same rationale as `meta` — `#[serde(default)]` lets series files drop
    /// the top-level settings block (episodes carry their own).
    #[serde(default)]
    pub settings: ScreenplaySettings,
    /// Story development sections (idea, synopsis, treatment).
    /// Uses `default` so old .screenplay files without this field still load.
    #[serde(default)]
    pub story: ScreenplayStory,
    /// Per-scene breakdown cards (description, shoot notes).
    /// Uses `default` so old .screenplay files without this field still load.
    #[serde(default)]
    pub scene_cards: Vec<SceneCard>,
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A `.screenplay` file written before `meta.extra` existed must load
    /// unchanged. Re-serializing it must NOT introduce an empty `"extra": {}`
    /// key — that would dirty every legacy file the moment it's opened.
    #[test]
    fn legacy_meta_round_trips_byte_clean_without_extra_field() {
        let legacy = r#"{
            "title": "Old Film",
            "author": "Hrishi",
            "director": "",
            "tagline": "",
            "registration_number": "",
            "footnote": "",
            "contact": "",
            "draft_number": 1,
            "draft_date": "",
            "created_at": "",
            "updated_at": ""
        }"#;

        let meta: ScreenplayMeta = serde_json::from_str(legacy).expect("legacy meta should load");
        assert!(meta.extra.is_empty());

        let reserialized = serde_json::to_string(&meta).expect("meta should serialize");
        assert!(
            !reserialized.contains("\"extra\""),
            "empty `extra` must be skipped on serialize, got: {reserialized}"
        );
    }

    /// Non-standard Fountain title-page keys (e.g. `Source:`, `Copyright:`,
    /// any custom key the writer invents) round-trip through `meta.extra`
    /// preserving original spelling and value text.
    #[test]
    fn extra_field_round_trips_arbitrary_keys() {
        // Struct-update syntax keeps clippy's `field_reassign_with_default`
        // happy (it flags the `default()` + reassign pattern).
        let mut meta = ScreenplayMeta {
            title: "The Return".to_string(),
            ..ScreenplayMeta::default()
        };
        meta.extra
            .insert("Source".to_string(), "Based on a true story".to_string());
        meta.extra
            .insert("Copyright".to_string(), "© 2026 Stultus".to_string());

        let json = serde_json::to_string(&meta).expect("serialize");
        let reloaded: ScreenplayMeta = serde_json::from_str(&json).expect("deserialize");

        assert_eq!(reloaded.extra.len(), 2);
        assert_eq!(
            reloaded.extra.get("Source").map(String::as_str),
            Some("Based on a true story")
        );
        assert_eq!(
            reloaded.extra.get("Copyright").map(String::as_str),
            Some("© 2026 Stultus")
        );
    }

    /// `BTreeMap` ordering means keys serialize alphabetically — predictable
    /// output for diffs and Fountain export.
    #[test]
    fn extra_serializes_keys_in_sorted_order() {
        let mut meta = ScreenplayMeta::default();
        meta.extra.insert("Zeta".to_string(), "z".to_string());
        meta.extra.insert("Alpha".to_string(), "a".to_string());
        meta.extra.insert("Mu".to_string(), "m".to_string());

        let json = serde_json::to_string(&meta).expect("serialize");
        let alpha = json.find("Alpha").expect("alpha present");
        let mu = json.find("Mu").expect("mu present");
        let zeta = json.find("Zeta").expect("zeta present");
        assert!(alpha < mu && mu < zeta, "expected sorted order in {json}");
    }

    #[test]
    fn unreadable_title_art_does_not_keep_a_script_shut() {
        for art in [r#"{"seed":-1}"#, r#"{"layout":null}"#, r#""hills""#, "null"] {
            let json = format!(r#"{{"title":"Mazha","title_art":{art}}}"#);
            let meta: ScreenplayMeta = serde_json::from_str(&json).unwrap();
            assert_eq!(meta.title, "Mazha");
            assert!(meta.title_art.is_none(), "{art}");
        }
        let meta: ScreenplayMeta =
            serde_json::from_str(r#"{"title_art":{"layout":"cover","seed":7}}"#).unwrap();
        assert_eq!(meta.title_art.unwrap().seed, 7);
    }
}
