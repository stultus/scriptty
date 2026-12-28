<script lang="ts">
	import {
		describePages,
		pagesFor,
		pagesForNode,
		toEighths,
		type ScriptNode
	} from '$lib/screenplayLength';
	import { invoke } from '@tauri-apps/api/core';
	// `open` would collide with the bindable `open` prop below — alias it.
	import { save, open as openDialog } from '@tauri-apps/plugin-dialog';
	import { writeFile } from '@tauri-apps/plugin-fs';
	import {
		documentStore,
		fontFamilyOf,
		type ScreenplayDocument,
		type ScreenplayMeta
	} from '$lib/stores/documentStore.svelte';
	import { focusTrap } from '$lib/actions/focusTrap';
	import { artFor } from '$lib/titleArt';
	import { printFrontPage, ribbonScenes } from '$lib/frontPage';
	import TitlePage from './TitlePage.svelte';
	import Icon, { type IconName } from './Icon.svelte';
	import Spinner from './Spinner.svelte';
	import ExportPage, { type PageKind } from './ExportPage.svelte';

	let {
		open = $bindable(false),
		onEditMetadata = () => {}
	}: {
		open: boolean;
		/** Opens the Metadata modal from the title-page section so writers can
		 *  tweak title / tagline / credits without leaving the export flow. */
		onEditMetadata?: () => void;
	} = $props();

	// Export options state
	let includeTitlePage = $state(true);
	let includeSynopsis = $state(false);
	let includeTreatment = $state(false);
	let includeScreenplay = $state(true);
	let includeNarrative = $state(false);
	let includeSceneCards = $state(false);
	/** Compact card view — strips description / notes / location group
	 *  from each card so the breakdown reads as a one-line-per-scene
	 *  shoot-day overview. Only meaningful when scene cards are
	 *  included; the toggle is hidden otherwise. */
	let compactSceneCards = $state(false);
	/** Daily Shoot List PDF section (#124) — only meaningful when at least
	 *  one scene card has a `scheduled_date`. */
	let includeShootList = $state(false);

	/** Bulk-select / clear for the section tile group (#142). "All" turns
	 *  on every tile that's actually available — Synopsis / Treatment /
	 *  Narrative are skipped when the Story panel is empty (their tiles
	 *  are disabled in the UI), and Daily Shoot List is skipped when no
	 *  scene has a scheduled date. */
	function selectAllSections() {
		includeTitlePage = true;
		includeScreenplay = true;
		includeSceneCards = true;
		if (hasSynopsis) includeSynopsis = true;
		if (hasTreatment) includeTreatment = true;
		if (hasNarrative) includeNarrative = true;
		if (hasScheduledScenes) includeShootList = true;
	}

	function clearAllSections() {
		includeTitlePage = false;
		includeSynopsis = false;
		includeTreatment = false;
		includeScreenplay = false;
		includeNarrative = false;
		includeSceneCards = false;
		includeShootList = false;
	}
	let format = $state<'hollywood' | 'indian'>('hollywood');
	let pageBreakAfterScene = $state(false);
	// Page numbering is off by default — opt in per export.
	let includePageNumbers = $state(false);
	// Seed from the document setting so "Show characters" in settings carries
	// over as the default export choice. User can still override per-export.
	let charactersBelowHeading = $state(
		documentStore.activeSettings?.show_characters_below_header ?? false
	);

	/** What kind of file to make. Everything except the scene range is only for
	 *  the PDF, so the window shows just what the chosen kind can use. */
	let fileType = $state<'pdf' | 'fountain' | 'text'>('pdf');
	const FILE_TYPES: {
		id: 'pdf' | 'fountain' | 'text';
		name: string;
		use: string;
		icon: IconName;
		ext: string;
	}[] = [
		{ id: 'pdf', name: 'PDF', use: 'To read and print', icon: 'page', ext: 'pdf' },
		{
			id: 'fountain',
			name: 'Fountain',
			use: 'For other writing apps',
			icon: 'share',
			ext: 'fountain'
		},
		{ id: 'text', name: 'Plain text', use: 'Opens anywhere', icon: 'rows', ext: 'txt' }
	];
	let chosenType = $derived(FILE_TYPES.find((t) => t.id === fileType) ?? FILE_TYPES[0]);

	let exporting = $state(false);
	let exportingFountain = $state(false);
	let exportingPlaintext = $state(false);
	let errorMessage = $state('');

	// Scene range — lets a writer export a slice of the script for an actor /
	// technician (issue #17). Defaults to the full document; when enabled the
	// writer picks two scene numbers and the backend only sees the slice.
	let sceneRangeEnabled = $state(false);
	let sceneRangeFrom = $state(1);
	let sceneRangeTo = $state(1);

	// Export scope — only meaningful for series projects. "episode" exports the
	// currently-active episode as a standalone film (default, matches the
	// writer's most common need). "series" concatenates every episode into a
	// single combined export.
	let exportScope = $state<'episode' | 'series'>('episode');
	let isSeriesProject = $derived(documentStore.isSeries);

	// Per-episode Fountain export (#187) — only meaningful when a Series
	// is open. When checked, the Fountain button asks for a directory and
	// writes one .fountain file per episode (`NN-title.fountain`). Plain-
	// text gets the same treatment for symmetry. PDF stays single-file
	// (a folder of per-episode PDFs is rarely what writers want).
	let fountainPerEpisode = $state(false);

	// Derived: check if synopsis/treatment have content
	let hasSynopsis = $derived((documentStore.activeStory?.synopsis ?? '').trim().length > 0);
	let hasTreatment = $derived((documentStore.activeStory?.treatment ?? '').trim().length > 0);
	let hasNarrative = $derived((documentStore.activeStory?.narrative ?? '').trim().length > 0);
	/** True when at least one scene card has a non-empty scheduled_date —
	 *  the Daily Shoot List checkbox only appears when there's data to print. */
	let hasScheduledScenes = $derived(
		documentStore.activeSceneCards.some((c) => (c.scheduled_date ?? '').trim().length > 0)
	);

	// Count scene headings so the range inputs can clamp against the real
	// document size rather than an arbitrary cap.
	let sceneCount = $derived.by(() => {
		const content = documentStore.activeContent as { content?: Array<{ type?: string }> } | null;
		if (!content?.content) return 0;
		return content.content.filter((n) => n.type === 'scene_heading').length;
	});
	let firstSceneNumber = $derived(documentStore.activeSettings?.scene_number_start ?? 1);
	let lastSceneNumber = $derived(firstSceneNumber + Math.max(0, sceneCount - 1));

	// Keep the range bounded to what actually exists whenever the modal opens
	// or the document changes — spares us from validating on every click.
	$effect(() => {
		if (!open) return;
		sceneRangeFrom = firstSceneNumber;
		sceneRangeTo = lastSceneNumber;
	});

	// Any in-flight export locks dismissal so users don't click away thinking
	// the modal is stuck, and so we never leave a half-written file behind.
	let anyExporting = $derived(exporting || exportingFountain || exportingPlaintext);

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && !anyExporting) {
			open = false;
		}
	}

	function handleBackdropClick(event: MouseEvent) {
		if (event.target === event.currentTarget && !anyExporting) {
			open = false;
		}
	}

	/**
	 * Build scene cards data with auto-populated fields derived from the screenplay.
	 *
	 * Tracks two numbers per scene:
	 *   - `sceneIndex` — 0-based document position (used for scene_cards[] lookups
	 *     and for writing into the cards[] array). Independent of `scene_number_start`.
	 *   - `scene_number` — the display number, offset by `scene_number_start` so
	 *     co-writing files that cover scenes 5–14 render as "Scene 5".
	 *
	 * Keeping these separate fixes the misalignment that showed up when
	 * `scene_number_start > 1`: the old code used display-number math for
	 * array writes, which left every card's character list (and page
	 * estimate) empty (issues #46, #54).
	 *
	 * Merges `extra_characters` from manual scene cards into the speaker
	 * list so non-speaking characters the user added (background extras,
	 * silent antagonists) still appear on the breakdown card.
	 */
	function buildSceneCardsData(
		doc: ScreenplayDocument | null = documentStore.activeExportDocument
	): Array<Record<string, unknown>> {
		if (!doc || !doc.content) return [];

		const content = doc.content as {
			type?: string;
			content?: Array<{
				type?: string;
				content?: Array<{ text?: string }>;
			}>;
		};
		if (!content.content) return [];

		const cards: Array<Record<string, unknown>> = [];
		const startNum = doc.settings?.scene_number_start ?? 1;
		let sceneIndex = -1; // -1 means "no scene heading seen yet"
		let currentSceneCharacters: string[] = [];

		const finalizePreviousScene = () => {
			if (sceneIndex < 0 || sceneIndex >= cards.length) return;

			// Merge auto-detected speakers with user-supplied `extra_characters`
			// (non-speaking roles) — matches the editor's below-heading widget
			// behavior so the PDF and the editor show the same list.
			const manual = doc.scene_cards.find((c) => c.scene_index === sceneIndex);
			const extras = (manual?.extra_characters ?? '')
				.split(',')
				.map((s) => s.trim())
				.filter((s) => s.length > 0);
			const merged = [...currentSceneCharacters];
			for (const name of extras) {
				if (!merged.includes(name)) merged.push(name);
			}

			cards[sceneIndex].characters = merged.join(', ');
		};

		for (const node of content.content) {
			if (node.type === 'scene_heading') {
				finalizePreviousScene();
				sceneIndex++;
				currentSceneCharacters = [];

				const headingText = (node.content ?? []).map((c) => c.text ?? '').join('');
				const { location, time } = parseSceneHeading(headingText);

				// scene_index is 0-based document position → matches how Rust stores
				// it on SceneCard. The display `scene_number` includes the startNum offset.
				const manualCard = doc.scene_cards.find((c) => c.scene_index === sceneIndex);

				cards.push({
					scene_number: startNum + sceneIndex,
					heading: headingText,
					location,
					time,
					characters: '',
					description: manualCard?.description ?? '',
					shoot_notes: manualCard?.shoot_notes ?? '',
					// Production-planning fields surfaced on the printed
					// breakdown card. Empty strings are normal — the PDF
					// template only renders the line when the field is set.
					scheduled_date: manualCard?.scheduled_date ?? '',
					location_group: manualCard?.location_group ?? ''
				});
			} else if (node.type === 'character') {
				const charName = (node.content ?? [])
					.map((c) => c.text ?? '')
					.join('')
					.trim();
				if (charName && !currentSceneCharacters.includes(charName)) {
					currentSceneCharacters.push(charName);
				}
			}
		}

		finalizePreviousScene();

		return cards;
	}

	/**
	 * Build the Daily Shoot List rows the backend renders into a per-day PDF
	 * (#124). Walks the same content as buildSceneCardsData but only emits
	 * scenes that have a non-empty `scheduled_date` on their SceneCard. Each
	 * row carries the auto-detected location/time/cast count plus the
	 * page-eighths estimate (see screenplayLength.ts).
	 *
	 * Rows are sorted by (scheduled_date, location_group, scene_number) so
	 * the backend can group on date / group boundaries with a simple linear
	 * walk.
	 */
	function buildShootListData(
		doc: ScreenplayDocument | null = documentStore.activeExportDocument
	): Array<Record<string, unknown>> {
		if (!doc || !doc.content) return [];

		const content = doc.content as {
			content?: Array<{ type?: string; content?: Array<{ text?: string }> }>;
		};
		if (!content.content) return [];

		const startNum = doc.settings?.scene_number_start ?? 1;
		let sceneIndex = -1;
		let currentSceneCharacters: string[] = [];
		let currentScenePages = 0;
		let currentSceneHeading = '';

		interface Row extends Record<string, unknown> {
			scheduled_date: string;
			location_group: string;
			scene_number: number;
			heading: string;
			location: string;
			time: string;
			character_count: number;
			eighths: number;
		}
		const rows: Row[] = [];

		const finalize = () => {
			if (sceneIndex < 0) return;
			const card = doc.scene_cards.find((c) => c.scene_index === sceneIndex);
			const date = (card?.scheduled_date ?? '').trim();
			if (!date) return; // Unscheduled scenes don't appear in the shoot list.

			const { location, time } = parseSceneHeading(currentSceneHeading);
			// Merge auto-detected speakers with extras for the cast count, same as
			// the per-card characters line — non-speaking roles count as cast too.
			const extras = (card?.extra_characters ?? '')
				.split(',')
				.map((s) => s.trim())
				.filter((s) => s.length > 0);
			const allCast = new Set([...currentSceneCharacters, ...extras]);

			const eighths = toEighths(currentScenePages);

			rows.push({
				scheduled_date: date,
				location_group: (card?.location_group ?? '').trim(),
				scene_number: startNum + sceneIndex,
				heading: currentSceneHeading,
				location,
				time,
				character_count: allCast.size,
				eighths
			});
		};

		for (const node of content.content) {
			if (node.type === 'scene_heading') {
				finalize();
				sceneIndex++;
				currentSceneCharacters = [];
				currentScenePages = 0;
				currentSceneHeading = (node.content ?? []).map((c) => c.text ?? '').join('');
			} else if (node.type === 'character') {
				const name = (node.content ?? [])
					.map((c) => c.text ?? '')
					.join('')
					.trim();
				if (name && !currentSceneCharacters.includes(name)) currentSceneCharacters.push(name);
			}
			currentScenePages += pagesForNode(node, documentStore.currentFont);
		}
		finalize();

		rows.sort((a, b) => {
			if (a.scheduled_date !== b.scheduled_date) {
				return a.scheduled_date.localeCompare(b.scheduled_date);
			}
			if (a.location_group !== b.location_group) {
				// Empty groups go after named ones within a day so writer-noted
				// location clusters head the list.
				if (!a.location_group) return 1;
				if (!b.location_group) return -1;
				return a.location_group.localeCompare(b.location_group);
			}
			return a.scene_number - b.scene_number;
		});

		return rows;
	}

	/**
	 * Return the document as the backend should see it for this export.
	 *
	 * When `sceneRangeEnabled` is off this is a straight passthrough. When on
	 * we slice the ProseMirror `content.content` down to the chosen scene
	 * range and override `scene_number_start` so the output is numbered from
	 * the user's "From" value instead of restarting at 1 — matches the "give
	 * the actor scenes 5–9 of our script" use case (issue #17).
	 */
	/** Build a film-shaped export document that concatenates every episode of
	 *  a series project. Scene cards are remapped so their `scene_index`
	 *  values align with the combined document's global scene ordering. The
	 *  series title becomes the export meta title; the first episode's
	 *  author / director / settings / story are inherited (writers typically
	 *  set these once at the top of the series). A synthetic `episode_boundary`
	 *  node is inserted before every episode after the first — the PDF pipeline
	 *  renders it as a hard page break + centred episode title and resets the
	 *  scene counter so each episode numbers from 1 again. */
	function buildSeriesExportDocument(): ScreenplayDocument | null {
		const doc = documentStore.document;
		if (!doc || doc.type !== 'series' || !doc.series) return null;
		const episodes = doc.series.episodes;
		if (episodes.length === 0) return null;

		type Block = { type?: string; content?: unknown[] };
		const combinedBlocks: Block[] = [];
		// Walk every episode's scene_cards, shifting each card's scene_index by
		// the running count of scenes already emitted. The PDF side treats
		// `scene_index` as a 0-based pointer into the flattened scene list, so
		// this must align with the order blocks are pushed below.
		const combinedSceneCards: Array<{
			scene_index: number;
			description: string;
			shoot_notes: string;
			extra_characters: string;
			scheduled_date: string;
			location_group: string;
		}> = [];
		let sceneOffset = 0;

		for (let i = 0; i < episodes.length; i++) {
			const ep = episodes[i];
			const epContent = ep.content as { content?: Block[] } | null;
			const blocks: Block[] = Array.isArray(epContent?.content) ? (epContent!.content ?? []) : [];

			// Remap the episode's scene_cards by adding the running offset.
			for (const card of ep.scene_cards ?? []) {
				combinedSceneCards.push({
					...card,
					scene_index: card.scene_index + sceneOffset
				});
			}

			// Insert an `episode_boundary` marker before *every* episode. The PDF
			// renderer uses a weak pagebreak so the first episode's title lands on
			// the opening content page (no spurious blank leader), while later
			// episodes get a real page break. The boundary also resets the
			// scene-number counter so each episode numbers from 1.
			//
			// We use `ep.title` (the Episode's own short title like "തിരിച്ചുവരവ്")
			// rather than `ep.meta.title` — the latter is often the composed
			// "<Series> — Ep N: <Title>" used on per-episode title pages, and
			// reusing it here would print the series name twice.
			const epTitle = ep.title?.trim() ?? '';
			const label = epTitle ? `EPISODE ${ep.number}: ${epTitle}` : `EPISODE ${ep.number}`;
			combinedBlocks.push({
				type: 'episode_boundary',
				content: [{ type: 'text', text: label }]
			});
			combinedBlocks.push(...blocks);

			// Advance the offset by however many scene_headings this episode had.
			const sceneCountInEp = blocks.filter((b) => b.type === 'scene_heading').length;
			sceneOffset += sceneCountInEp;
		}

		const firstEp = episodes[0];
		const seriesTitle = doc.series.title || 'Untitled Series';

		// Font is a series-wide choice — `document.settings.font` is where the
		// Settings modal writes. We merge it over the first episode's settings
		// so a combined export always uses the user-selected font rather than
		// the episode's stale default.
		const mergedSettings = {
			...firstEp.settings,
			font: doc.settings.font || firstEp.settings.font
		};

		// Pick a series-level credit by collapsing the per-episode fields. If
		// every episode shares the same author (or director, contact, …) we
		// show that value on the series cover; otherwise we blank it so the
		// cover doesn't misattribute the whole series to whoever wrote Ep 1.
		// A dedicated per-series metadata UI would be nicer eventually, but
		// this is a safe default that respects what writers already typed.
		const uniqueOrBlank = (pick: (m: ScreenplayMeta) => string): string => {
			const vals = new Set(episodes.map((ep) => pick(ep.meta).trim()).filter(Boolean));
			return vals.size === 1 ? [...vals][0] : '';
		};
		const seriesMeta: ScreenplayMeta = {
			...firstEp.meta,
			title: seriesTitle,
			tagline: uniqueOrBlank((m) => m.tagline),
			author: uniqueOrBlank((m) => m.author),
			director: uniqueOrBlank((m) => m.director),
			contact: uniqueOrBlank((m) => m.contact),
			registration_number: uniqueOrBlank((m) => m.registration_number),
			footnote: uniqueOrBlank((m) => m.footnote),
			// The first drawing chosen in any episode stands for the series
			title_art: episodes.find((ep) => ep.meta.title_art)?.meta.title_art
		};

		return {
			type: 'film',
			series: null,
			content: { type: 'doc', content: combinedBlocks },
			meta: seriesMeta,
			settings: mergedSettings,
			story: firstEp.story,
			scene_cards: combinedSceneCards
		};
	}

	/** Strip characters that cause friction in cross-platform filenames
	 *  (slashes, colons, control chars), collapse internal whitespace,
	 *  and trim. Doesn't touch Unicode letters — Malayalam titles
	 *  survive intact and get saved as ".സ്ക്രിപ്റ്റ്.pdf" if the writer
	 *  named the doc that way. */
	function sanitizeForFilename(s: string): string {
		// Control chars (0x00–0x1F) are deliberately stripped — they're
		// invalid in filenames on every platform we ship to.
		return (
			s
				// eslint-disable-next-line no-control-regex
				.replace(/[\\/:*?"<>|\x00-\x1f]/g, '')
				.replace(/\s+/g, ' ')
				.trim()
		);
	}

	/** Derive a contextual default filename (without extension) for a
	 *  PDF / Fountain / plain-text export. Reads the document title,
	 *  series state, scope, and which sections are included so the
	 *  Save dialog opens with a name the writer would have typed
	 *  themselves. Falls back gracefully if no title is set. */
	function defaultExportName(): string {
		const meta = documentStore.activeMeta;
		const seriesTitle = documentStore.document?.series?.title?.trim();
		const ep = documentStore.activeEpisode;

		// Base — the project's editorial name.
		let base: string;
		if (isSeriesProject) {
			const series = sanitizeForFilename(seriesTitle || '') || 'Untitled Series';
			if (exportScope === 'series') {
				base = `${series} — All episodes`;
			} else {
				const epNum = ep ? String(ep.number).padStart(2, '0') : '01';
				const epTitle = sanitizeForFilename(ep?.title?.trim() || '');
				base = epTitle ? `${series} — Ep ${epNum} · ${epTitle}` : `${series} — Ep ${epNum}`;
			}
		} else {
			const docTitle = sanitizeForFilename(meta?.title?.trim() || '');
			if (docTitle) {
				base = docTitle;
			} else {
				// No title — fall back to the .screenplay filename stem so the
				// PDF lands next to its source with the same name.
				const path = documentStore.currentPath;
				if (path) {
					const file = path.split('/').pop() ?? path.split('\\').pop() ?? path;
					base = sanitizeForFilename(file.replace(/\.screenplay$/, '')) || 'Screenplay';
				} else {
					base = 'Screenplay';
				}
			}
		}

		// Section suffix — only when the export is *just* one supplemental
		// section (not the full screenplay). Reading "Title — Cards.pdf"
		// tells you what's in the file at a glance. When the screenplay
		// is included we leave the base bare since it's the canonical doc.
		if (!includeScreenplay) {
			const onlyOne = (a: boolean, b: boolean, c: boolean, d: boolean, e: boolean) =>
				[a, b, c, d, e].filter(Boolean).length === 1;
			if (
				onlyOne(
					includeSceneCards,
					includeShootList,
					includeSynopsis,
					includeTreatment,
					includeNarrative
				)
			) {
				if (includeSceneCards) base += ' — Cards';
				else if (includeShootList) base += ' — Shoot List';
				else if (includeSynopsis) base += ' — Synopsis';
				else if (includeTreatment) base += ' — Treatment';
				else if (includeNarrative) base += ' — Narrative';
			}
		}

		return base;
	}

	function buildDocumentForExport(): ScreenplayDocument | null {
		// For a series in "series" scope, flatten every episode into one
		// combined document. Otherwise start from the "active export document" —
		// for a film this is the doc itself; for a series in "episode" scope
		// it's a film-shaped wrapper around the active episode.
		const base =
			isSeriesProject && exportScope === 'series'
				? buildSeriesExportDocument()
				: documentStore.activeExportDocument;
		if (!base) return null;
		// Scene-range slicing only applies in episode / film scope — it doesn't
		// make sense to slice across an entire series export.
		if (!sceneRangeEnabled || (isSeriesProject && exportScope === 'series')) return base;

		const content = base.content as {
			type?: string;
			content?: Array<{ type?: string }>;
		};
		if (!content?.content) return base;

		const startNum = base.settings.scene_number_start ?? 1;
		// Clamp into the real range so a stale state can't produce an empty slice.
		const fromDisplay = Math.max(startNum, Math.min(lastSceneNumber, sceneRangeFrom));
		const toDisplay = Math.max(fromDisplay, Math.min(lastSceneNumber, sceneRangeTo));
		const fromIdx = fromDisplay - startNum; // 0-based doc scene index
		const toIdx = toDisplay - startNum;

		// Walk nodes, keeping only those belonging to scenes in [fromIdx, toIdx].
		// Nodes before the first selected scene_heading are dropped (title-page
		// etc. is rebuilt from meta separately).
		let currentSceneIdx = -1;
		const filtered: Array<{ type?: string }> = [];
		for (const node of content.content) {
			if (node.type === 'scene_heading') {
				currentSceneIdx++;
				if (currentSceneIdx > toIdx) break;
			}
			if (currentSceneIdx >= fromIdx && currentSceneIdx <= toIdx) {
				filtered.push(node);
			}
		}

		// Re-index scene_cards so they align with the sliced content. In the
		// full document a card's scene_index is 0-based against the whole doc;
		// after slicing, scene_index 0 should mean the first scene in the slice.
		const rebasedCards = base.scene_cards
			.filter((c) => c.scene_index >= fromIdx && c.scene_index <= toIdx)
			.map((c) => ({ ...c, scene_index: c.scene_index - fromIdx }));

		return {
			...base,
			content: { ...content, content: filtered },
			settings: { ...base.settings, scene_number_start: fromDisplay },
			scene_cards: rebasedCards
		};
	}

	/** Parse INT./EXT., location, and time from a scene heading */
	function parseSceneHeading(heading: string): { location: string; time: string } {
		// Typical format: "INT. COFFEE SHOP - MORNING"
		const match = heading.match(/^(?:INT\.|EXT\.|INT\.\/EXT\.)\s*(.+?)\s*-\s*(.+)$/i);
		if (match) {
			return { location: match[1].trim(), time: match[2].trim() };
		}
		return { location: heading, time: '' };
	}

	async function handlePlaintextExport() {
		const doc = buildDocumentForExport();
		if (!doc) return;
		exportingPlaintext = true;
		errorMessage = '';

		try {
			const plaintext = await invoke<string>('export_plaintext', {
				document: doc
			});

			const path = await save({
				defaultPath: `${defaultExportName()}.txt`,
				filters: [{ name: 'Plain Text', extensions: ['txt'] }]
			});

			if (!path) {
				exportingPlaintext = false;
				return;
			}

			const encoder = new TextEncoder();
			await writeFile(path, encoder.encode(plaintext));
			open = false;
		} catch (e) {
			console.error('[ExportModal] Plain text export failed:', e);
			errorMessage = String(e);
		} finally {
			exportingPlaintext = false;
		}
	}

	async function handleFountainExport() {
		// Per-episode branch (#187): only available when the writer has a
		// Series open AND has opted into the per-episode toggle. Writes one
		// .fountain file per episode to a chosen directory.
		if (isSeriesProject && fountainPerEpisode) {
			await handleFountainExportPerEpisode();
			return;
		}

		const doc = buildDocumentForExport();
		if (!doc) return;
		exportingFountain = true;
		errorMessage = '';

		try {
			const fountainText = await invoke<string>('export_fountain', {
				document: doc
			});

			const path = await save({
				defaultPath: `${defaultExportName()}.fountain`,
				filters: [{ name: 'Fountain', extensions: ['fountain'] }]
			});

			if (!path) {
				exportingFountain = false;
				return;
			}

			// Write the Fountain text as UTF-8 bytes
			const encoder = new TextEncoder();
			await writeFile(path, encoder.encode(fountainText));
			open = false;
		} catch (e) {
			console.error('[ExportModal] Fountain export failed:', e);
			errorMessage = String(e);
		} finally {
			exportingFountain = false;
		}
	}

	/** Build a film-shaped ScreenplayDocument from a single episode so the
	 *  existing `export_fountain` command works without modification. The
	 *  series title is folded into the meta title so the resulting file
	 *  carries enough context to stand alone in a co-writer's hand-off. */
	function buildEpisodeFilmDocument(episodeIndex: number): ScreenplayDocument | null {
		const doc = documentStore.document;
		if (!doc || doc.type !== 'series' || !doc.series) return null;
		const ep = doc.series.episodes[episodeIndex];
		if (!ep) return null;
		const seriesTitle = doc.series.title ?? '';
		const epTitle = ep.title.trim();
		const composedTitle = epTitle
			? seriesTitle
				? `${seriesTitle} — Ep ${ep.number}: ${epTitle}`
				: `Ep ${ep.number}: ${epTitle}`
			: seriesTitle
				? `${seriesTitle} — Ep ${ep.number}`
				: `Episode ${ep.number}`;
		return {
			type: 'film',
			series: null,
			content: ep.content,
			meta: { ...ep.meta, title: ep.meta.title || composedTitle },
			settings: ep.settings,
			story: ep.story,
			scene_cards: ep.scene_cards
		};
	}

	/** Slugify an episode title for use in a filename. Conservative — keeps
	 *  Latin letters/digits/dashes and squashes everything else to `-`. We
	 *  fall back to `episode` if the slug is empty so we never write
	 *  ambiguous bare-number filenames like `01-.fountain`. */
	function slugForFilename(title: string): string {
		const slug = title
			.normalize('NFKD')
			.replace(/[̀-ͯ]/g, '') // strip combining marks
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '');
		return slug || 'episode';
	}

	async function handleFountainExportPerEpisode() {
		const doc = documentStore.document;
		if (!doc || doc.type !== 'series' || !doc.series) return;
		const episodes = doc.series.episodes;
		if (episodes.length === 0) return;

		exportingFountain = true;
		errorMessage = '';

		try {
			// Tauri's `open` dialog handles directory selection via
			// `directory: true`. Cancellation returns null.
			const dir = await openDialog({
				directory: true,
				multiple: false,
				title: 'Choose a folder for per-episode Fountain files'
			});
			if (typeof dir !== 'string') {
				exportingFountain = false;
				return;
			}

			const encoder = new TextEncoder();
			// Sequential — keeps disk traffic predictable and the error
			// message specific if a single file fails to write.
			for (let i = 0; i < episodes.length; i++) {
				const film = buildEpisodeFilmDocument(i);
				if (!film) continue;
				const ep = episodes[i];
				const text = await invoke<string>('export_fountain', { document: film });
				const filename = `${String(ep.number).padStart(2, '0')}-${slugForFilename(ep.title)}.fountain`;
				// Path separator is `/` on macOS/Linux, `\` on Windows. Tauri's
				// writeFile takes a string path and the OS handles separator
				// semantics, so a forward slash works on every platform Tauri
				// currently targets.
				const path = `${dir}/${filename}`;
				await writeFile(path, encoder.encode(text));
			}
			open = false;
		} catch (e) {
			console.error('[ExportModal] Per-episode Fountain export failed:', e);
			errorMessage = String(e);
		} finally {
			exportingFountain = false;
		}
	}

	async function handleExport() {
		const doc = buildDocumentForExport();
		if (!doc) return;
		exporting = true;
		errorMessage = '';

		try {
			const sceneCardsData = includeSceneCards ? buildSceneCardsData(doc) : [];
			const shootListData = includeShootList ? buildShootListData(doc) : [];

			const frontPage = includeTitlePage
				? await printFrontPage(
						doc.meta,
						doc.content,
						doc.settings.font,
						fontFamilyOf(doc.settings.font)
					)
				: null;
			const bytes = await invoke<number[]>('export_combined_pdf', {
				document: { ...doc, meta: { ...doc.meta, front_page: frontPage } },
				options: {
					include_title_page: includeTitlePage,
					include_synopsis: includeSynopsis,
					include_treatment: includeTreatment,
					include_screenplay: includeScreenplay,
					include_narrative: includeNarrative,
					include_scene_cards: includeSceneCards,
					compact_scene_cards: compactSceneCards,
					include_shoot_list: includeShootList,
					format,
					page_break_after_scene: pageBreakAfterScene,
					characters_below_heading: charactersBelowHeading,
					include_page_numbers: includePageNumbers,
					scene_cards_data: sceneCardsData,
					shoot_list_data: shootListData
				}
			});

			const path = await save({
				defaultPath: `${defaultExportName()}.pdf`,
				filters: [{ name: 'PDF', extensions: ['pdf'] }]
			});

			if (!path) {
				exporting = false;
				return;
			}

			await writeFile(path, new Uint8Array(bytes));
			open = false;
		} catch (e) {
			console.error('[ExportModal] Export failed:', e);
			errorMessage = String(e);
		} finally {
			exporting = false;
		}
	}

	// ─── What the window shows ───

	let wholeSeries = $derived(isSeriesProject && exportScope === 'series');
	/** The front page, from the same script that the PDF is made from */
	let front = $derived.by(() => {
		if (!open) return null;
		const doc = buildDocumentForExport();
		return doc && { meta: doc.meta, scenes: ribbonScenes(doc.content, doc.settings.font) };
	});
	let canPickScenes = $derived(
		sceneCount > 0 &&
			!wholeSeries &&
			!(fileType === 'fountain' && isSeriesProject && fountainPerEpisode) &&
			(fileType !== 'pdf' || includeScreenplay || includeSceneCards)
	);
	/** The parts of the PDF in the order they are printed */
	let parts = $derived<{ kind: PageKind; on: boolean }[]>([
		{ kind: 'title', on: includeTitlePage },
		{ kind: format, on: includeScreenplay },
		{ kind: 'synopsis', on: includeSynopsis },
		{ kind: 'treatment', on: includeTreatment },
		{ kind: 'narrative', on: includeNarrative },
		{ kind: compactSceneCards ? 'cards-compact' : 'cards', on: includeSceneCards },
		{ kind: 'shoot', on: includeShootList && hasScheduledScenes }
	]);
	let printed = $derived(parts.filter((part) => part.on));
	let previewTitle = $derived(
		(wholeSeries ? documentStore.document?.series?.title : documentStore.activeMeta?.title) ||
			'Untitled'
	);
	/** How long the screenplay part will be. Only the Hollywood layout can be
	 *  estimated. */
	let length = $derived.by(() => {
		if (!open || !includeScreenplay || format !== 'hollywood') return '';
		const doc = buildDocumentForExport();
		const nodes = (doc?.content as { content?: ScriptNode[] } | null)?.content ?? [];
		return describePages(pagesFor(nodes, documentStore.currentFont));
	});
	let nothingChosen = $derived(fileType === 'pdf' && printed.length === 0);

	function runExport() {
		if (fileType === 'pdf') return handleExport();
		if (fileType === 'fountain') return handleFountainExport();
		return handlePlaintextExport();
	}
</script>

{#snippet part(
	name: string,
	hint: string,
	icon: IconName,
	on: boolean,
	toggle: () => void,
	available = true
)}
	<button
		type="button"
		class="part"
		class:on
		disabled={!available || anyExporting}
		aria-pressed={on}
		onclick={toggle}
	>
		<span class="part-icon"><Icon name={icon} size={20} /></span>
		<span class="part-words"><span>{name}</span><small>{hint}</small></span>
		<span class="tick"
			>{#if on}<Icon name="check" size={12} />{/if}</span
		>
	</button>
{/snippet}

{#snippet option(name: string, hint: string, on: boolean, toggle: () => void)}
	<div class="option">
		<span class="option-words"><span>{name}</span><small>{hint}</small></span>
		<button
			type="button"
			class="switch"
			role="switch"
			aria-label={name}
			aria-checked={on}
			disabled={anyExporting}
			onclick={toggle}><span></span></button
		>
	</div>
{/snippet}

{#if open}
	<div
		class="modal-backdrop"
		onclick={handleBackdropClick}
		onkeydown={handleKeydown}
		role="dialog"
		aria-modal="true"
		aria-labelledby="export-title"
		tabindex="-1"
	>
		<div class="window" use:focusTrap>
			{#if anyExporting}
				<div class="progress" aria-hidden="true"><span></span></div>
			{/if}

			<div class="choices">
				<header>
					<h2 id="export-title" class="display-title">Export</h2>
					{#if isSeriesProject}
						<div class="scope" role="group" aria-label="Export scope">
							<button
								type="button"
								class:active={exportScope === 'episode'}
								aria-pressed={exportScope === 'episode'}
								onclick={() => (exportScope = 'episode')}>This episode</button
							>
							<button
								type="button"
								class:active={exportScope === 'series'}
								aria-pressed={exportScope === 'series'}
								onclick={() => (exportScope = 'series')}>Full series</button
							>
						</div>
					{/if}
				</header>

				<div class="types" role="radiogroup" aria-label="Kind of file">
					{#each FILE_TYPES as type (type.id)}
						<button
							type="button"
							class="type"
							class:on={fileType === type.id}
							role="radio"
							aria-checked={fileType === type.id}
							disabled={anyExporting}
							onclick={() => (fileType = type.id)}
						>
							<Icon name={type.icon} size={22} />
							<span>{type.name}</span>
							<small>{type.use}</small>
						</button>
					{/each}
				</div>

				{#if fileType === 'pdf'}
					<section>
						<div class="heading">
							<h3>What goes in</h3>
							<button type="button" class="link" onclick={selectAllSections} disabled={anyExporting}
								>Choose all</button
							>
							<button type="button" class="link" onclick={clearAllSections} disabled={anyExporting}
								>Clear</button
							>
							<button
								type="button"
								class="link last"
								onclick={onEditMetadata}
								disabled={anyExporting}><Icon name="pencil" size={14} />Edit title page</button
							>
						</div>
						<div class="parts">
							{@render part('Title page', 'Title, names, draft', 'page', includeTitlePage, () => {
								includeTitlePage = !includeTitlePage;
							})}
							{@render part(
								'Screenplay',
								`${sceneCount} ${sceneCount === 1 ? 'scene' : 'scenes'}`,
								'pencil',
								includeScreenplay,
								() => {
									includeScreenplay = !includeScreenplay;
								}
							)}
							{@render part(
								'Synopsis',
								hasSynopsis ? 'From Story' : 'Not written yet',
								'note',
								includeSynopsis,
								() => {
									includeSynopsis = !includeSynopsis;
								},
								hasSynopsis
							)}
							{@render part(
								'Treatment',
								hasTreatment ? 'From Story' : 'Not written yet',
								'steps',
								includeTreatment,
								() => {
									includeTreatment = !includeTreatment;
								},
								hasTreatment
							)}
							{@render part(
								'Narrative',
								hasNarrative ? 'From Story' : 'Not written yet',
								'book',
								includeNarrative,
								() => {
									includeNarrative = !includeNarrative;
								},
								hasNarrative
							)}
							{@render part(
								'Scene cards',
								'Notes for each scene',
								'grid',
								includeSceneCards,
								() => {
									includeSceneCards = !includeSceneCards;
								}
							)}
							{#if hasScheduledScenes}
								{@render part(
									'Daily shoot list',
									'A page for each day',
									'calendar',
									includeShootList,
									() => {
										includeShootList = !includeShootList;
									}
								)}
							{/if}
						</div>
					</section>

					{#if includeScreenplay}
						<section>
							<div class="heading"><h3>Screenplay layout</h3></div>
							<div class="layouts" role="radiogroup" aria-label="Screenplay layout">
								{#each [{ id: 'hollywood', name: 'Hollywood', about: 'One column down the page' }, { id: 'indian', name: 'Indian', about: 'Action left, dialogue right' }] as const as layout (layout.id)}
									<button
										type="button"
										class="layout"
										class:on={format === layout.id}
										role="radio"
										aria-checked={format === layout.id}
										disabled={anyExporting}
										onclick={() => (format = layout.id)}
									>
										<span class="layout-page"><ExportPage kind={layout.id} /></span>
										<span class="part-words"
											><span>{layout.name}</span><small>{layout.about}</small></span
										>
									</button>
								{/each}
							</div>
						</section>
					{/if}
				{:else if fileType === 'fountain'}
					<p class="about-type">
						Fountain is a plain file that Highland, Beat, WriterDuet, Slugline and Fade In can open.
						Your scene descriptions and notes go along.
					</p>
				{:else}
					<p class="about-type">
						The script as simple text, for a message, an email or an app that cannot open anything
						else.
					</p>
				{/if}

				{#if fileType === 'pdf' || canPickScenes || (fileType === 'fountain' && isSeriesProject)}
					<section>
						<div class="heading"><h3>Options</h3></div>
						{#if fileType === 'pdf'}
							{@render option(
								'Page numbers',
								'At the top right of each page',
								includePageNumbers,
								() => {
									includePageNumbers = !includePageNumbers;
								}
							)}
							{#if includeScreenplay}
								{@render option(
									'Characters under heading',
									'Lists who speaks in each scene',
									charactersBelowHeading,
									() => {
										charactersBelowHeading = !charactersBelowHeading;
									}
								)}
								{@render option(
									'Page break per scene',
									'Every scene starts on a new page',
									pageBreakAfterScene,
									() => {
										pageBreakAfterScene = !pageBreakAfterScene;
									}
								)}
							{/if}
							{#if includeSceneCards}
								{@render option(
									'Compact scene cards',
									'Only the heading and the cast, with more cards on a page',
									compactSceneCards,
									() => {
										compactSceneCards = !compactSceneCards;
									}
								)}
							{/if}
						{/if}
						{#if fileType === 'fountain' && isSeriesProject}
							{@render option(
								'One file per episode',
								'Saves every episode into a folder you choose',
								fountainPerEpisode,
								() => {
									fountainPerEpisode = !fountainPerEpisode;
								}
							)}
						{/if}
						{#if canPickScenes}
							{@render option(
								'Only some scenes',
								'For an actor, or one day of the shoot',
								sceneRangeEnabled,
								() => {
									sceneRangeEnabled = !sceneRangeEnabled;
								}
							)}
							{#if sceneRangeEnabled}
								<div class="range">
									Scene
									<input
										type="number"
										min={firstSceneNumber}
										max={lastSceneNumber}
										bind:value={sceneRangeFrom}
										aria-label="From scene number"
									/>
									to
									<input
										type="number"
										min={firstSceneNumber}
										max={lastSceneNumber}
										bind:value={sceneRangeTo}
										aria-label="To scene number"
									/>
									<small>This script has {firstSceneNumber} to {lastSceneNumber}</small>
								</div>
							{/if}
						{/if}
					</section>
				{/if}
			</div>

			<div class="result">
				<button
					type="button"
					class="close"
					onclick={() => {
						open = false;
					}}
					disabled={anyExporting}
					aria-label="Close export"><Icon name="close" /></button
				>

				<div class="desk" class:single={fileType !== 'pdf' || printed.length === 1}>
					{#if fileType !== 'pdf'}
						<div class="sheet"><ExportPage kind={fileType} title={previewTitle} /></div>
					{:else}
						{#each printed as p, i (p.kind)}
							<div class="sheet">
								{#if p.kind === 'title' && front}
									<TitlePage words={front.meta} art={artFor(front.meta)} scenes={front.scenes} />
								{:else}
									<ExportPage
										kind={p.kind}
										title={previewTitle}
										number={includePageNumbers && i > 0 ? i + 1 : undefined}
										cast={charactersBelowHeading}
									/>
								{/if}
							</div>
						{:else}
							<p class="empty">Choose at least one part to export.</p>
						{/each}
					{/if}
				</div>

				<div class="finish">
					{#if errorMessage}<p class="error" role="alert">{errorMessage}</p>{/if}
					<p class="file">
						<Icon name={chosenType.icon} />
						<span
							>{fileType === 'fountain' && isSeriesProject && fountainPerEpisode
								? 'One Fountain file for each episode'
								: `${defaultExportName()}.${chosenType.ext}`}</span
						>
					</p>
					{#if fileType === 'pdf' && length}<p class="length">Screenplay {length}</p>{/if}
					<button
						type="button"
						class="go"
						onclick={runExport}
						disabled={anyExporting || nothingChosen}
						aria-busy={anyExporting}
					>
						{#if anyExporting}
							<Spinner />Making the file
						{:else}
							<Icon name="share" size={18} />Export {fileType === 'text'
								? 'plain text'
								: chosenType.name}
						{/if}
					</button>
				</div>
			</div>
		</div>
	</div>
{/if}

<style>
	.modal-backdrop {
		position: fixed;
		inset: 0;
		z-index: var(--modal-z);
		display: grid;
		place-items: center;
		background: var(--backdrop);
		backdrop-filter: var(--backdrop-blur);
	}
	.window {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(300px, 40%);
		width: min(1080px, 100vw - 48px);
		height: min(780px, 100vh - 48px);
		overflow: hidden;
		border-radius: 20px;
		background: var(--surface-float);
		color: var(--text-primary);
		box-shadow: var(--modal-shadow);
		font-family: var(--ui-font);
		animation: arrive var(--modal-anim-duration) ease-out;
	}
	@keyframes arrive {
		from {
			opacity: 0;
			transform: scale(0.98);
		}
	}
	button {
		font-family: inherit;
		cursor: pointer;
	}
	button:disabled {
		cursor: default;
	}
	small {
		font-size: 12px;
		font-weight: 400;
		color: var(--text-secondary);
	}

	/* ─── Choices ─── */
	.choices {
		display: flex;
		flex-direction: column;
		gap: 28px;
		overflow-y: auto;
		padding: 32px 36px 36px;
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: 36px;
	}
	header .display-title {
		font-size: 30px;
	}
	.scope {
		display: flex;
		padding: 3px;
		border-radius: 10px;
		background: var(--surface-hover);
	}
	.scope button {
		height: 30px;
		padding: 0 14px;
		border: none;
		border-radius: 8px;
		background: none;
		color: var(--text-secondary);
		font-size: 13px;
		font-weight: 600;
	}
	.scope .active {
		background: var(--surface-float);
		color: var(--text-primary);
		box-shadow: 0 1px 3px var(--shadow-medium);
	}
	.types {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 12px;
	}
	.type {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		padding: 16px;
		border: 2px solid var(--border-subtle);
		border-radius: 14px;
		background: none;
		color: var(--text-primary);
		text-align: left;
	}
	.type span {
		margin-top: 10px;
		font-size: 15px;
		font-weight: 600;
	}
	.type:hover:not(:disabled),
	.layout:hover:not(:disabled) {
		border-color: var(--border-medium);
	}
	.type.on,
	.layout.on {
		border-color: var(--accent);
		background: var(--accent-muted);
	}
	.heading {
		display: flex;
		align-items: baseline;
		gap: 16px;
		margin-bottom: 12px;
	}
	h3 {
		font: 700 17px/1.4 var(--display-font);
	}
	.link {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 0;
		border: none;
		background: none;
		color: var(--accent);
		font-size: 13px;
		font-weight: 600;
	}
	.link:hover:not(:disabled) {
		text-decoration: underline;
	}
	.last {
		margin-left: auto;
	}
	.parts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 4px 12px;
		margin: 0 -10px;
	}
	.part {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 8px 10px;
		border: none;
		border-radius: 12px;
		background: none;
		color: var(--text-primary);
		text-align: left;
	}
	.part:hover:not(:disabled) {
		background: var(--surface-hover);
	}
	.part:disabled {
		opacity: 0.55;
	}
	.part-icon {
		display: grid;
		flex-shrink: 0;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 10px;
		background: var(--surface-hover);
		color: var(--text-secondary);
	}
	.part.on .part-icon {
		background: var(--accent-muted);
		color: var(--accent);
	}
	.part-words,
	.option-words {
		display: flex;
		flex: 1;
		flex-direction: column;
		font-size: 14px;
		font-weight: 600;
	}
	.tick {
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border: 1.5px solid var(--border-strong);
		border-radius: 6px;
	}
	.on .tick {
		border-color: var(--accent);
		background: var(--accent);
		color: var(--text-on-accent);
	}
	.layouts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.layout {
		display: flex;
		align-items: center;
		gap: 16px;
		padding: 12px;
		border: 2px solid var(--border-subtle);
		border-radius: 14px;
		background: none;
		color: var(--text-primary);
		text-align: left;
	}
	.layout-page {
		flex: 0 0 62px;
	}
	.about-type {
		max-width: 460px;
		font-size: 15px;
		line-height: 1.65;
		color: var(--text-secondary);
	}
	.option {
		display: flex;
		align-items: center;
		gap: 16px;
		min-height: 52px;
	}
	.switch {
		flex-shrink: 0;
		width: 42px;
		height: 24px;
		padding: 3px;
		border: none;
		border-radius: 12px;
		background: var(--border-strong);
	}
	.switch span {
		display: block;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		background: var(--surface-float);
		transition: transform var(--motion-base) ease;
	}
	.switch[aria-checked='true'] {
		background: var(--accent);
	}
	.switch[aria-checked='true'] span {
		transform: translateX(18px);
	}
	.range {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 4px 0 8px;
		font-size: 14px;
	}
	.range input {
		width: 72px;
		height: 36px;
		padding: 0 10px;
		border: 1px solid var(--border-medium);
		border-radius: 9px;
		background: var(--surface-base);
		color: var(--text-primary);
		font: 600 14px var(--ui-font);
	}

	/* ─── The file ─── */
	.result {
		position: relative;
		display: flex;
		flex-direction: column;
		min-height: 0;
		background: var(--sky);
		color: var(--line);
	}
	.close {
		position: absolute;
		top: 16px;
		right: 16px;
		z-index: 1;
		display: grid;
		place-items: center;
		width: 38px;
		height: 38px;
		border: none;
		border-radius: 10px;
		background: var(--surface-float);
		color: var(--text-secondary);
	}
	.close:hover:not(:disabled) {
		background: var(--surface-hover);
		color: var(--text-primary);
	}
	.desk {
		display: grid;
		flex: 1;
		grid-template-columns: repeat(2, minmax(0, 132px));
		align-content: center;
		justify-content: center;
		gap: 20px;
		min-height: 0;
		overflow-y: auto;
		padding: 64px 28px 24px;
	}
	.desk.single {
		grid-template-columns: minmax(0, 230px);
	}
	/* Many parts: make the pages smaller so they all fit */
	.desk:has(.sheet:nth-child(5)) {
		grid-template-columns: repeat(3, minmax(0, 100px));
		gap: 16px;
	}
	.sheet {
		border-radius: 2px;
		box-shadow: 0 6px 18px var(--shadow-medium);
		animation: arrive var(--motion-slow) ease-out;
	}
	.empty {
		grid-column: 1 / -1;
		text-align: center;
		font-size: 15px;
	}
	.finish {
		padding: 0 28px 28px;
	}
	.file {
		display: flex;
		gap: 8px;
		font-size: 13px;
		font-weight: 600;
		line-height: 1.4;
		overflow-wrap: anywhere;
	}
	.length {
		padding-left: 24px;
		font-size: 13px;
	}
	.go {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		width: 100%;
		height: 50px;
		margin-top: 16px;
		border: none;
		border-radius: 14px;
		background: var(--primary);
		color: var(--text-on-primary);
		font-size: 16px;
		font-weight: 700;
	}
	.go:hover:not(:disabled) {
		background: var(--primary-hover);
	}
	.go:disabled {
		opacity: 0.6;
	}
	.error {
		margin-bottom: 12px;
		padding: 10px 14px;
		border-radius: 10px;
		background: var(--surface-float);
		color: var(--error);
		font-size: 13px;
		overflow-wrap: anywhere;
	}
	.progress {
		position: absolute;
		inset: 0 0 auto;
		z-index: 2;
		height: 3px;
		overflow: hidden;
	}
	.progress span {
		display: block;
		width: 40%;
		height: 100%;
		background: var(--accent);
		animation: slide 1.2s ease-in-out infinite;
	}
	@keyframes slide {
		from {
			transform: translateX(-100%);
		}
		to {
			transform: translateX(350%);
		}
	}
</style>
