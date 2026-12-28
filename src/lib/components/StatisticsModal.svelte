<script lang="ts">
	import { parseSceneMetas, type SceneLight, type SceneMeta } from '$lib/sceneMeta';
	import { describeScenePages, nodeText, pagesForNode, toEighths } from '$lib/screenplayLength';
	import Icon, { type IconName } from './Icon.svelte';
	import SceneFrame from './illustrations/SceneFrame.svelte';
	import Spot from './illustrations/Spot.svelte';
	import { untrack } from 'svelte';
	import { save } from '@tauri-apps/plugin-dialog';
	import { writeFile } from '@tauri-apps/plugin-fs';
	import { documentStore } from '$lib/stores/documentStore.svelte';
	import { focusTrap } from '$lib/actions/focusTrap';

	let { open = $bindable(false), onWrite }: { open: boolean; onWrite?: () => void } = $props();

	interface CharacterStat {
		name: string;
		scenes: number;
		/** Where the character speaks, as places in the script from 0 */
		inScenes: Set<number>;
		dialogueBlocks: number;
		percentage: number;
	}

	/** One row in the Locations report — aggregated across the script. */
	interface LocationStat {
		name: string;
		scenes: number;
		/** From the headings that used this place */
		setting: 'Interior' | 'Exterior' | 'Both' | 'Not set';
		/** The first scene there, for the drawing */
		meta: SceneMeta;
	}

	/** One row in the Schedule report — listed in document order so the
	 *  writer can plan a sequence (or sort by location to group shoots).
	 *  `locationGroup` and `scheduledDate` come from the SceneCard (#124).
	 *  `eighths` is the same as in the PDF shoot list. */
	interface ScheduleEntry {
		sceneNumber: number;
		setting: string;
		location: string;
		time: string;
		characterCount: number;
		locationGroup: string;
		scheduledDate: string;
		eighths: number;
		/** The scene's place in the script, from 1 */
		order: number;
		pages: number;
		light: SceneLight;
	}

	interface Stats {
		pageCount: number;
		sceneCount: number;
		wordCount: number;
		dialogueLineCount: number;
		intCount: number;
		extCount: number;
		dayCount: number;
		nightCount: number;
		screenTimeMinutes: number;
		characters: CharacterStat[];
		locations: LocationStat[];
		schedule: ScheduleEntry[];
	}

	/** One row in the Episodes report (series only) — per-episode summary
	 *  numbers, used by the Episodes tab to give a season-at-a-glance view.
	 *  Mirrors the most useful fields from the Overview hero stats so a
	 *  showrunner can spot a too-short episode or an arc imbalance fast. */
	interface EpisodeStat {
		number: number;
		title: string;
		status: string;
		pageCount: number;
		sceneCount: number;
		wordCount: number;
		dialogueLineCount: number;
		screenTimeMinutes: number;
		intCount: number;
		extCount: number;
		characterCount: number;
	}

	type Tab = 'overview' | 'characters' | 'locations' | 'schedule' | 'episodes';
	let activeTab = $state<Tab>('overview');

	// ─── Scope (series only) ────────────────────────────────────────────
	// Default 'episode' preserves the legacy behaviour — stats reflect the
	// episode the writer is editing. 'series' aggregates every episode into
	// one merged document and runs the same stats math on it. The toggle
	// is hidden for film projects (no scope concept applies).
	let statsScope = $state<'episode' | 'series'>('episode');
	let isSeriesProject = $derived(documentStore.isSeries);

	// Reset scope to 'episode' whenever the modal opens — fresh session,
	// and a series writer who switched episodes between visits expects
	// the active-episode default each time.
	$effect(() => {
		if (open) statsScope = 'episode';
	});

	// ─── Per-table sort state (#135) ────────────────────────────────────
	// Each table starts in its computed default order (sortKey === null).
	// Clicking a header cycles: default → asc → desc → default. State is
	// session-only — reset every time the modal opens so the writer always
	// sees the recommended ordering first.
	type CharSortKey = 'name' | 'scenes' | 'dialogueBlocks' | 'percentage';
	type LocSortKey = 'name' | 'scenes' | 'setting';
	type SchedSortKey =
		| 'sceneNumber'
		| 'setting'
		| 'location'
		| 'time'
		| 'characterCount'
		| 'locationGroup'
		| 'scheduledDate';
	type SortDir = 'asc' | 'desc';

	type EpSortKey =
		| 'number'
		| 'title'
		| 'status'
		| 'pageCount'
		| 'sceneCount'
		| 'wordCount'
		| 'dialogueLineCount'
		| 'screenTimeMinutes'
		| 'characterCount';

	let charSortKey = $state<CharSortKey | null>(null);
	let charSortDir = $state<SortDir>('asc');
	let locSortKey = $state<LocSortKey | null>(null);
	let locSortDir = $state<SortDir>('asc');
	let schedSortKey = $state<SchedSortKey | null>(null);
	let schedSortDir = $state<SortDir>('asc');
	let epSortKey = $state<EpSortKey | null>(null);
	let epSortDir = $state<SortDir>('asc');

	function cycleCharSort(key: CharSortKey) {
		if (charSortKey !== key) {
			charSortKey = key;
			charSortDir = 'asc';
		} else if (charSortDir === 'asc') {
			charSortDir = 'desc';
		} else {
			charSortKey = null;
			charSortDir = 'asc';
		}
	}
	function cycleLocSort(key: LocSortKey) {
		if (locSortKey !== key) {
			locSortKey = key;
			locSortDir = 'asc';
		} else if (locSortDir === 'asc') {
			locSortDir = 'desc';
		} else {
			locSortKey = null;
			locSortDir = 'asc';
		}
	}
	function cycleSchedSort(key: SchedSortKey) {
		if (schedSortKey !== key) {
			schedSortKey = key;
			schedSortDir = 'asc';
		} else if (schedSortDir === 'asc') {
			schedSortDir = 'desc';
		} else {
			schedSortKey = null;
			schedSortDir = 'asc';
		}
	}
	function cycleEpSort(key: EpSortKey) {
		if (epSortKey !== key) {
			epSortKey = key;
			epSortDir = 'asc';
		} else if (epSortDir === 'asc') {
			epSortDir = 'desc';
		} else {
			epSortKey = null;
			epSortDir = 'asc';
		}
	}

	/** Stable comparator: numbers compared numerically, strings via
	 *  localeCompare. Returns -1/0/1 in the asc direction. */
	function cmp(a: string | number, b: string | number): number {
		if (typeof a === 'number' && typeof b === 'number') {
			return a < b ? -1 : a > b ? 1 : 0;
		}
		return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
	}

	/** The heading above the right-hand pane. */
	let activeTabLabel = $derived(
		{
			overview: 'Your script at a glance',
			characters: 'Who speaks',
			locations: 'Places in the story',
			schedule: 'Shoot schedule',
			episodes: 'Episodes side by side'
		}[activeTab]
	);

	let stats = $state<Stats>(untrack(() => computeStats()));
	let episodeStats = $state<EpisodeStat[]>(untrack(() => computeEpisodeStats()));

	// Recompute stats only when the modal opens — not on every keystroke while
	// it's open. The $effect previously read `documentStore.activeContent`
	// transitively through computeStats(), which tracked it as a dependency
	// and re-ran the full ~2000-node walk on every typed character. Wrapping
	// the call in untrack() ensures the only reactive dep is `open` (#100).
	// The Refresh button gives the writer an explicit way to re-snapshot.
	$effect(() => {
		if (open) {
			untrack(() => {
				stats = computeStats();
				episodeStats = computeEpisodeStats();
			});
		}
	});

	// Flipping the scope toggle is an explicit user action, so we *do*
	// want to recompute on change — but still wrap in untrack() so we
	// don't pull the document content into the reactive graph. We track
	// statsScope explicitly by referencing it before the untrack() call.
	$effect(() => {
		// eslint-disable-next-line @typescript-eslint/no-unused-expressions
		statsScope;
		if (open) {
			untrack(() => {
				stats = computeStats();
			});
		}
	});

	// Derived sorted views — the original arrays come back when sortKey
	// is null (default order from computeStats: characters by dialogue
	// desc, locations by scenes desc, schedule by document order).
	let sortedCharacters = $derived.by(() => {
		if (!charSortKey) return stats.characters;
		const arr = [...stats.characters];
		const key = charSortKey;
		const dir = charSortDir === 'asc' ? 1 : -1;
		arr.sort((a, b) => cmp(a[key], b[key]) * dir);
		return arr;
	});

	let sortedLocations = $derived.by(() => {
		if (!locSortKey) return stats.locations;
		const arr = [...stats.locations];
		const key = locSortKey;
		const dir = locSortDir === 'asc' ? 1 : -1;
		arr.sort((a, b) => cmp(a[key], b[key]) * dir);
		return arr;
	});

	let sortedSchedule = $derived.by(() => {
		if (!schedSortKey) return stats.schedule;
		const arr = [...stats.schedule];
		const key = schedSortKey;
		const dir = schedSortDir === 'asc' ? 1 : -1;
		arr.sort((a, b) => cmp(a[key], b[key]) * dir);
		return arr;
	});

	let sortedEpisodes = $derived.by(() => {
		if (!epSortKey) return episodeStats;
		const arr = [...episodeStats];
		const key = epSortKey;
		const dir = epSortDir === 'asc' ? 1 : -1;
		arr.sort((a, b) => cmp(a[key], b[key]) * dir);
		return arr;
	});

	/** Maps a sortKey + dir to the aria-sort value the table cell needs. */
	function ariaSortFor(active: boolean, dir: SortDir): 'none' | 'ascending' | 'descending' {
		if (!active) return 'none';
		return dir === 'asc' ? 'ascending' : 'descending';
	}

	// ─── Grouped schedule view (#136) ───────────────────────────────────
	// The Schedule tab's default render is grouped by shoot date — mirrors
	// the printed Daily Shoot List PDF (#124) so the writer can preview
	// the same structure. Once the writer activates a column sort the
	// table flips to a flat sorted view (grouping by date wouldn't
	// preserve the chosen ordering).
	interface ScheduleGroup {
		date: string;
		label: string;
		rows: ScheduleEntry[];
		totalEighths: number;
	}

	function formatDateLabel(iso: string): string {
		const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
		if (!m) return iso;
		const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
		if (Number.isNaN(d.getTime())) return iso;
		return d.toLocaleDateString(undefined, {
			weekday: 'short',
			day: 'numeric',
			month: 'long',
			year: 'numeric'
		});
	}

	function formatDayTotal(eighths: number): string {
		if (eighths === 0) return '';
		const pages = (eighths / 8).toFixed(1);
		return `${pages} pages (${eighths}/8)`;
	}

	// ─── CSV export (#137) ──────────────────────────────────────────────
	// RFC 4180-compliant: comma-separated, fields with commas/quotes/
	// newlines double-quoted, embedded quotes doubled. UTF-8 BOM prepended
	// so Excel decodes Malayalam columns correctly.
	function csvEscape(value: string | number): string {
		const s = String(value);
		if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
		return s;
	}

	function buildCsv(rows: Array<Array<string | number>>): string {
		return '﻿' + rows.map((r) => r.map(csvEscape).join(',')).join('\r\n');
	}

	/** Sanitize the project title into a filename-safe stem. Falls back
	 *  to "screenplay" if the title is empty. */
	function fileStem(): string {
		const t = (documentStore.activeMeta?.title ?? '').trim();
		if (!t) return 'screenplay';
		return (
			t
				.replace(/[\\/:*?"<>|]/g, '')
				.replace(/\s+/g, ' ')
				.trim() || 'screenplay'
		);
	}

	async function saveCsv(suffix: string, csv: string) {
		const path = await save({
			defaultPath: `${fileStem()}-${suffix}.csv`,
			filters: [{ name: 'CSV', extensions: ['csv'] }]
		});
		if (!path) return;
		const encoder = new TextEncoder();
		await writeFile(path, encoder.encode(csv));
	}

	async function exportCharactersCsv() {
		const rows: Array<Array<string | number>> = [
			['Rank', 'Character', 'Scenes', 'Dialogue', 'Share %']
		];
		sortedCharacters.forEach((c, i) => {
			rows.push([i + 1, c.name, c.scenes, c.dialogueBlocks, c.percentage]);
		});
		await saveCsv('characters', buildCsv(rows));
	}

	async function exportLocationsCsv() {
		const rows: Array<Array<string | number>> = [['Rank', 'Location', 'Scenes', 'Setting']];
		sortedLocations.forEach((l, i) => {
			rows.push([i + 1, l.name, l.scenes, l.setting]);
		});
		await saveCsv('locations', buildCsv(rows));
	}

	async function exportScheduleCsv() {
		const rows: Array<Array<string | number>> = [
			['#', 'Setting', 'Location', 'Time', 'Cast', 'Group', 'Day', 'Eighths']
		];
		// Mirror what's on screen: when sorting is active, export the
		// sorted view; otherwise export the grouped view in its rendered
		// order (date-grouped, with unscheduled last).
		const source = schedSortKey === null ? groupedSchedule.flatMap((g) => g.rows) : sortedSchedule;
		for (const r of source) {
			rows.push([
				r.sceneNumber,
				r.setting,
				r.location,
				r.time,
				r.characterCount,
				r.locationGroup,
				r.scheduledDate,
				r.eighths
			]);
		}
		await saveCsv('schedule', buildCsv(rows));
	}

	async function exportEpisodesCsv() {
		const rows: Array<Array<string | number>> = [
			[
				'#',
				'Title',
				'Status',
				'Pages',
				'Scenes',
				'Words',
				'Dialogue',
				'Screen time',
				'INT',
				'EXT',
				'Cast'
			]
		];
		sortedEpisodes.forEach((e) => {
			rows.push([
				e.number,
				e.title,
				e.status,
				e.pageCount,
				e.sceneCount,
				e.wordCount,
				e.dialogueLineCount,
				e.screenTimeMinutes,
				e.intCount,
				e.extCount,
				e.characterCount
			]);
		});
		await saveCsv('episodes', buildCsv(rows));
	}

	let canExportCsv = $derived(
		activeTab === 'characters' ||
			activeTab === 'locations' ||
			activeTab === 'schedule' ||
			activeTab === 'episodes'
	);

	async function exportActiveCsv() {
		if (activeTab === 'characters') await exportCharactersCsv();
		else if (activeTab === 'locations') await exportLocationsCsv();
		else if (activeTab === 'schedule') await exportScheduleCsv();
		else if (activeTab === 'episodes') await exportEpisodesCsv();
	}

	let groupedSchedule = $derived.by<ScheduleGroup[]>(() => {
		// Transient grouping map — built fresh per derive, never escapes.
		// Not reactive state; SvelteMap would be perf overhead for nothing.
		// eslint-disable-next-line svelte/prefer-svelte-reactivity
		const groups = new Map<string, ScheduleEntry[]>();
		for (const row of stats.schedule) {
			const key = row.scheduledDate || '';
			if (!groups.has(key)) groups.set(key, []);
			groups.get(key)!.push(row);
		}
		// Dated groups by ISO ascending, unscheduled last.
		const keys = Array.from(groups.keys()).sort((a, b) => {
			if (a === '' && b === '') return 0;
			if (a === '') return 1;
			if (b === '') return -1;
			return a.localeCompare(b);
		});
		return keys.map((k) => {
			const rows = groups.get(k)!;
			return {
				date: k,
				label: k ? formatDateLabel(k) : 'Unscheduled',
				rows,
				totalEighths: rows.reduce((s, r) => s + r.eighths, 0)
			};
		});
	});

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			open = false;
		}
	}

	function handleBackdropClick(event: MouseEvent) {
		if (event.target === event.currentTarget) {
			open = false;
		}
	}

	function refresh() {
		stats = computeStats();
		episodeStats = computeEpisodeStats();
	}

	/** INT./EXT. as it is written in a script, for the schedule */
	function settingOf(meta: SceneMeta): string {
		return meta.setting ? { INT: 'INT.', EXT: 'EXT.', INT_EXT: 'INT./EXT.' }[meta.setting] : '';
	}

	/** Build the inputs (content + scene-cards) for the current scope.
	 *  - episode scope (or film): the active episode's content + cards.
	 *  - series scope: every episode's content nodes concatenated, with
	 *    each episode's scene_cards rebased so scene_index points to the
	 *    correct position in the merged document. */
	function buildScopeInputs(): {
		content: { content?: Array<{ type?: string; content?: Array<{ text?: string }> }> } | null;
		cards: Array<{ scene_index: number; scheduled_date?: string; location_group?: string }>;
	} {
		if (isSeriesProject && statsScope === 'series') {
			const eps = documentStore.document?.series?.episodes ?? [];
			const merged: Array<{ type?: string; content?: Array<{ text?: string }> }> = [];
			const cards: Array<{
				scene_index: number;
				scheduled_date?: string;
				location_group?: string;
			}> = [];
			let sceneOffset = 0;
			for (const ep of eps) {
				const c = ep.content as {
					content?: Array<{ type?: string; content?: Array<{ text?: string }> }>;
				} | null;
				const nodes = c?.content ?? [];
				merged.push(...nodes);
				// Rebase each card's scene_index against the merged doc.
				for (const card of ep.scene_cards) {
					cards.push({
						scene_index: card.scene_index + sceneOffset,
						scheduled_date: card.scheduled_date,
						location_group: card.location_group
					});
				}
				// Count scene_headings in this episode so the next one's cards
				// get the right offset.
				for (const n of nodes) if (n.type === 'scene_heading') sceneOffset++;
			}
			return { content: { content: merged }, cards };
		}

		// Default — episode (series) or film. Use the active content.
		const activeContent = documentStore.activeContent;
		return {
			content: activeContent as {
				content?: Array<{ type?: string; content?: Array<{ text?: string }> }>;
			} | null,
			cards: documentStore.activeSceneCards.map((c) => ({
				scene_index: c.scene_index,
				scheduled_date: c.scheduled_date,
				location_group: c.location_group
			}))
		};
	}

	function computeStats(): Stats {
		const { content, cards } = buildScopeInputs();
		return computeStatsFor(content, cards);
	}

	/** Per-episode summary table (series only). For films, returns an
	 *  empty array — the Episodes tab is hidden in that case anyway. */
	function computeEpisodeStats(): EpisodeStat[] {
		if (!isSeriesProject) return [];
		const eps = documentStore.document?.series?.episodes ?? [];
		return eps.map((ep): EpisodeStat => {
			const epContent = ep.content as {
				content?: Array<{ type?: string; content?: Array<{ text?: string }> }>;
			} | null;
			const epCards = ep.scene_cards.map((c) => ({
				scene_index: c.scene_index,
				scheduled_date: c.scheduled_date,
				location_group: c.location_group
			}));
			const s = computeStatsFor(epContent, epCards);
			return {
				number: ep.number,
				title: ep.title?.trim() || '',
				status: ep.status ?? 'draft',
				pageCount: s.pageCount,
				sceneCount: s.sceneCount,
				wordCount: s.wordCount,
				dialogueLineCount: s.dialogueLineCount,
				screenTimeMinutes: s.screenTimeMinutes,
				intCount: s.intCount,
				extCount: s.extCount,
				characterCount: s.characters.length
			};
		});
	}

	/** Pure stats walker — runs against any (content, cards) pair. The
	 *  scope-aware wrapper computeStats() chooses what to feed in based on
	 *  the current statsScope; the Episodes tab calls this in a loop with
	 *  one episode's content at a time. */
	function computeStatsFor(
		content: { content?: Array<{ type?: string; content?: Array<{ text?: string }> }> } | null,
		sceneCards: Array<{ scene_index: number; scheduled_date?: string; location_group?: string }>
	): Stats {
		const empty: Stats = {
			pageCount: 0,
			sceneCount: 0,
			wordCount: 0,
			dialogueLineCount: 0,
			intCount: 0,
			extCount: 0,
			dayCount: 0,
			nightCount: 0,
			screenTimeMinutes: 0,
			characters: [],
			locations: [],
			schedule: []
		};

		if (!content?.content) return empty;

		const nodes = content.content;

		let totalPages = 0;
		const font = documentStore.currentFont;
		let sceneCount = 0;
		let wordCount = 0;
		let dialogueLineCount = 0;
		let intCount = 0;
		let extCount = 0;
		let dayCount = 0;
		let nightCount = 0;

		// Per-character tracking. Transient compute maps — see top of
		// `groupedSchedule` for the rationale; the same applies to every
		// Map / Set in this $derived.by block.
		/* eslint-disable svelte/prefer-svelte-reactivity */
		const charDialogueCount = new Map<string, number>();
		const charScenes = new Map<string, Set<number>>();
		let currentScene = 0;

		// Per-location tracking for the Locations report (#119).
		// Key: location name (case-preserved as written, but compared
		// case-insensitively so "ROOM" and "Room" merge). Value: scene
		// count + a Set of settings ("INT.", "EXT.") that location appeared in.
		interface LocationAcc {
			displayName: string;
			scenes: number;
			settings: Set<string>;
			meta: SceneMeta;
		}
		const locationAccs = new Map<string, LocationAcc>();

		// Per-scene character tracking — needed for the Schedule report's
		// characterCount column. We can't reuse charScenes because that one
		// is keyed by character.
		const sceneCharacters = new Map<number, Set<string>>();
		// Length of each scene, as in buildShootListData in ExportModal
		const scenePages = new Map<number, number>();
		const schedule: ScheduleEntry[] = [];

		// Pull SceneCard scheduling fields up-front so the per-scene loop
		// can attach them by 0-based index. sceneCards is small (≤ scene
		// count); a Map is cheaper to look up per scene than a linear find. (#124)
		const cardsByIndex = new Map<number, { scheduled_date: string; location_group: string }>();
		for (const c of sceneCards) {
			cardsByIndex.set(c.scene_index, {
				scheduled_date: c.scheduled_date ?? '',
				location_group: c.location_group ?? ''
			});
		}

		const metas = parseSceneMetas(nodes.filter((n) => n.type === 'scene_heading').map(nodeText));
		// Number scenes as the script does. A whole series simply counts up.
		const firstNumber =
			isSeriesProject && statsScope === 'series'
				? 1
				: (documentStore.activeSettings?.scene_number_start ?? 1);

		for (const node of nodes) {
			const type = node.type;
			const text = (node.content ?? []).map((c) => c.text ?? '').join('');

			const pages = pagesForNode(node, font);
			totalPages += pages;

			// Count words — split on whitespace, filter empty
			if (text.trim().length > 0) {
				wordCount += text.trim().split(/\s+/).length;
			}

			if (type === 'scene_heading') {
				sceneCount++;
				currentScene = sceneCount;

				const meta = metas[sceneCount - 1];
				if (meta.setting === 'INT' || meta.setting === 'INT_EXT') intCount++;
				if (meta.setting === 'EXT' || meta.setting === 'INT_EXT') extCount++;
				if (meta.light === 'day' || meta.light === 'dawn') dayCount++;
				if (meta.light === 'night' || meta.light === 'dusk') nightCount++;

				// Locations + Schedule — parse the heading once and feed both reports.
				const parsed = { setting: settingOf(meta), location: meta.place, time: meta.time };
				if (parsed.location.length > 0) {
					const key = parsed.location.toLowerCase();
					let acc = locationAccs.get(key);
					if (!acc) {
						acc = { displayName: parsed.location, scenes: 0, settings: new Set(), meta };
						locationAccs.set(key, acc);
					}
					acc.scenes++;
					if (parsed.setting) acc.settings.add(parsed.setting);
				}
				const card = cardsByIndex.get(sceneCount - 1);
				schedule.push({
					sceneNumber: firstNumber + sceneCount - 1,
					order: sceneCount,
					pages: 0, // filled below from scenePages
					light: meta.light,
					setting: parsed.setting,
					location: parsed.location,
					time: parsed.time,
					characterCount: 0, // filled below from sceneCharacters
					locationGroup: card?.location_group ?? '',
					scheduledDate: card?.scheduled_date ?? '',
					eighths: 0 // filled below from scenePages
				});
				scenePages.set(currentScene, pages);
			} else if (currentScene > 0) {
				scenePages.set(currentScene, (scenePages.get(currentScene) ?? 0) + pages);
			}

			if (type === 'character') {
				const name = text.trim();
				if (name.length > 0) {
					// Track dialogue blocks per character
					charDialogueCount.set(name, (charDialogueCount.get(name) ?? 0) + 1);

					// Track scenes per character
					if (!charScenes.has(name)) {
						charScenes.set(name, new Set());
					}
					charScenes.get(name)!.add(currentScene);

					// Track per-scene speakers (for the Schedule report's count).
					if (!sceneCharacters.has(currentScene)) {
						sceneCharacters.set(currentScene, new Set());
					}
					sceneCharacters.get(currentScene)!.add(name);
				}
			}

			if (type === 'dialogue') {
				dialogueLineCount++;
			}
		}

		// Backfill characterCount + eighths per schedule row now that the
		// walk is done.
		for (const row of schedule) {
			row.characterCount = sceneCharacters.get(row.order)?.size ?? 0;
			row.pages = scenePages.get(row.order) ?? 0;
			row.eighths = toEighths(row.pages);
		}

		// Build per-character stats sorted by dialogue count descending
		const totalDialogue = dialogueLineCount || 1; // avoid division by zero
		const characters: CharacterStat[] = Array.from(charDialogueCount.entries())
			.map(([name, dialogueBlocks]) => ({
				name,
				scenes: charScenes.get(name)?.size ?? 0,
				inScenes: charScenes.get(name) ?? new Set(),
				dialogueBlocks,
				percentage: Math.round((dialogueBlocks / totalDialogue) * 100)
			}))
			.sort((a, b) => b.dialogueBlocks - a.dialogueBlocks);

		const pageCount = Math.max(1, Math.round(totalPages));

		// Sort locations by scene count desc — most-shot locations first,
		// which is what a producer scanning for scheduling priorities wants.
		const locations: LocationStat[] = Array.from(locationAccs.values())
			.map((a): LocationStat => {
				const setting: LocationStat['setting'] =
					a.settings.size === 0
						? 'Not set'
						: a.settings.has('INT./EXT.') || (a.settings.has('INT.') && a.settings.has('EXT.'))
							? 'Both'
							: a.settings.has('EXT.')
								? 'Exterior'
								: 'Interior';
				return { name: a.displayName, scenes: a.scenes, setting, meta: a.meta };
			})
			.sort((a, b) => b.scenes - a.scenes);

		return {
			pageCount,
			sceneCount,
			wordCount,
			dialogueLineCount,
			intCount,
			extCount,
			dayCount,
			nightCount,
			screenTimeMinutes: pageCount,
			characters,
			locations,
			schedule
		};
		/* eslint-enable svelte/prefer-svelte-reactivity */
	}

	// ─── Overview ───
	const LIGHTS = [
		{ light: 'dawn', name: 'Dawn' },
		{ light: 'day', name: 'Day' },
		{ light: 'dusk', name: 'Dusk' },
		{ light: 'night', name: 'Night' },
		{ light: null, name: 'No time given' }
	] as const;
	let lights = $derived(
		LIGHTS.map((l) => ({
			...l,
			count: stats.schedule.filter((scene) => scene.light === l.light).length
		})).filter((l) => l.count > 0)
	);
	let longest = $derived(
		stats.schedule.reduce<ScheduleEntry | null>(
			(best, scene) => (best && best.pages >= scene.pages ? best : scene),
			null
		)
	);
	/** "2 h 5 min". A page of script is about a minute of film. */
	let runningTime = $derived.by(() => {
		const hours = Math.floor(stats.screenTimeMinutes / 60);
		const minutes = stats.screenTimeMinutes % 60;
		if (!hours) return `${minutes} min`;
		return minutes ? `${hours} h ${minutes} min` : `${hours} h`;
	});

	let tabs = $derived<{ id: Tab; name: string; icon: IconName; count?: number }[]>([
		{ id: 'overview', name: 'Overview', icon: 'bars' },
		{ id: 'characters', name: 'Characters', icon: 'people', count: stats.characters.length },
		{ id: 'locations', name: 'Locations', icon: 'pin', count: stats.locations.length },
		{ id: 'schedule', name: 'Schedule', icon: 'calendar', count: stats.schedule.length },
		...(isSeriesProject
			? [
					{
						id: 'episodes' as const,
						name: 'Episodes',
						icon: 'grid' as const,
						count: episodeStats.length
					}
				]
			: [])
	]);
	const STATUS_NAMES: Record<string, string> = {
		outline: 'Outline',
		draft: 'Draft',
		revision: 'Revision',
		final: 'Final'
	};
</script>

{#snippet head(name: string, active: boolean, dir: SortDir, sort: () => void, kind: string)}
	<th class={kind} aria-sort={ariaSortFor(active, dir)}>
		<button type="button" class="sort" class:active data-dir={active ? dir : ''} onclick={sort}
			>{name}<Icon name="down" size={12} /></button
		>
	</th>
{/snippet}

{#snippet scheduleRow(row: ScheduleEntry)}
	<tr>
		<td class="num">{row.sceneNumber}</td>
		<td>{row.setting}</td>
		<td class="name">{row.location || 'Untitled scene'}</td>
		<td>
			{#if row.light}<i class="dot" data-light={row.light}></i>{/if}{row.time}
		</td>
		<td class="num">{row.characterCount}</td>
		<td>{row.locationGroup}</td>
		<td>{row.scheduledDate ? formatDateLabel(row.scheduledDate) : ''}</td>
	</tr>
{/snippet}

{#snippet empty(art: 'people' | 'place' | 'calendar' | 'episodes', text: string)}
	<div class="empty">
		<Spot name={art} />
		<p>{text}</p>
	</div>
{/snippet}

{#if open}
	<div
		class="modal-backdrop"
		onclick={handleBackdropClick}
		onkeydown={handleKeydown}
		role="dialog"
		aria-modal="true"
		aria-labelledby="stats-title"
		tabindex="-1"
	>
		<div class="window" use:focusTrap>
			<aside>
				<h2 class="display-title">Statistics</h2>
				{#if isSeriesProject}
					<div class="scope" role="group" aria-label="Statistics scope">
						<button
							type="button"
							class:active={statsScope === 'episode'}
							aria-pressed={statsScope === 'episode'}
							onclick={() => (statsScope = 'episode')}
							title="Only the open episode">Episode</button
						>
						<button
							type="button"
							class:active={statsScope === 'series'}
							aria-pressed={statsScope === 'series'}
							onclick={() => (statsScope = 'series')}
							title="Every episode together">Series</button
						>
					</div>
				{/if}
				<div class="tabs" role="tablist" aria-label="Statistics views" aria-orientation="vertical">
					{#each tabs as tab (tab.id)}
						<button
							type="button"
							role="tab"
							class:active={activeTab === tab.id}
							aria-selected={activeTab === tab.id}
							onclick={() => (activeTab = tab.id)}
						>
							<Icon name={tab.icon} size={18} />{tab.name}
							{#if tab.count !== undefined}<small>{tab.count}</small>{/if}
						</button>
					{/each}
				</div>
				<button type="button" class="refresh" onclick={refresh} title="Count again"
					><Icon name="refresh" />Refresh</button
				>
			</aside>

			<section class="pane">
				<header>
					<h3 id="stats-title" class="display-title">{activeTabLabel}</h3>
					{#if canExportCsv}
						<button
							type="button"
							class="csv"
							onclick={exportActiveCsv}
							title="Save this table for a spreadsheet"><Icon name="share" />Export CSV</button
						>
					{/if}
					<button
						type="button"
						class="close"
						onclick={() => {
							open = false;
						}}
						aria-label="Close statistics"><Icon name="close" /></button
					>
				</header>

				<div class="content">
					{#if activeTab === 'overview'}
						<dl class="figures">
							<div class="main">
								<dt>{stats.pageCount === 1 ? 'Page' : 'Pages'}</dt>
								<dd class="hero-value">{stats.pageCount}</dd>
							</div>
							<div class="main">
								<dt>On screen, about</dt>
								<dd>{runningTime}</dd>
							</div>
							<div>
								<dt>{stats.sceneCount === 1 ? 'Scene' : 'Scenes'}</dt>
								<dd>{stats.sceneCount}</dd>
							</div>
							<div>
								<dt>Words</dt>
								<dd>{stats.wordCount.toLocaleString()}</dd>
							</div>
							<div>
								<dt>Speeches</dt>
								<dd>{stats.dialogueLineCount}</dd>
							</div>
						</dl>

						{#if longest}
							<h4>The shape of the story</h4>
							<p class="about">
								Each bar is a scene. A taller bar is a longer scene, and the colour is the time of
								day.
							</p>
							<div class="shape" class:many={stats.schedule.length > 60}>
								{#each stats.schedule as scene (scene.order)}
									<div
										class="bar"
										title="{scene.sceneNumber}. {scene.location ||
											'Untitled scene'}, {describeScenePages(scene.pages)}"
									>
										<span
											data-light={scene.light ?? 'none'}
											style:height="{Math.max(4, (scene.pages / longest.pages) * 100)}%"
										></span>
									</div>
								{/each}
							</div>
							<div class="under">
								<span>Scene {stats.schedule[0].sceneNumber}</span>
								<ul>
									{#each lights as l (l.name)}
										<li>
											<i class="dot" data-light={l.light ?? 'none'}></i>{l.count}
											{l.name.toLowerCase()}
										</li>
									{/each}
								</ul>
								<span>{stats.schedule[stats.schedule.length - 1].sceneNumber}</span>
							</div>

							<div class="pair">
								<div>
									<h4>Inside and outside</h4>
									<div class="split" aria-hidden="true">
										{#if stats.intCount}<span style:flex-grow={stats.intCount}></span>{/if}
										{#if stats.extCount}<span class="out" style:flex-grow={stats.extCount}
											></span>{/if}
									</div>
									<ul class="split-key">
										<li><strong>{stats.intCount}</strong> interior</li>
										<li><strong>{stats.extCount}</strong> exterior</li>
									</ul>
									<p class="about longest">
										The longest scene is {longest.sceneNumber}, {longest.location ||
											'Untitled scene'}, at {describeScenePages(longest.pages)}.
									</p>
								</div>
								<div>
									<h4>Who speaks most</h4>
									{#each stats.characters.slice(0, 4) as char (char.name)}
										<div class="speaker">
											<span class="speaker-name">{char.name}</span>
											<span class="meter"
												><span
													style:width="{(char.dialogueBlocks / stats.characters[0].dialogueBlocks) *
														100}%"
												></span></span
											>
											<span>{char.percentage}%</span>
										</div>
									{:else}
										<p class="about">No one speaks yet.</p>
									{/each}
									{#if stats.characters.length > 4}
										<button type="button" class="more" onclick={() => (activeTab = 'characters')}
											>See all {stats.characters.length}<Icon name="right" size={12} /></button
										>
									{/if}
								</div>
							</div>
						{:else}
							{@render empty('episodes', 'Write a scene and the numbers appear here.')}
							<button
								type="button"
								class="start"
								onclick={() => {
									open = false;
									onWrite?.();
								}}>Start writing</button
							>
						{/if}
					{:else if activeTab === 'characters'}
						{#if stats.characters.length > 0}
							<table>
								<thead
									><tr>
										{@render head(
											'Character',
											charSortKey === 'name',
											charSortDir,
											() => cycleCharSort('name'),
											''
										)}
										<th class="where">Where they speak</th>
										{@render head(
											'Scenes',
											charSortKey === 'scenes',
											charSortDir,
											() => cycleCharSort('scenes'),
											'num'
										)}
										{@render head(
											'Speeches',
											charSortKey === 'dialogueBlocks',
											charSortDir,
											() => cycleCharSort('dialogueBlocks'),
											'num'
										)}
										{@render head(
											'Share',
											charSortKey === 'percentage',
											charSortDir,
											() => cycleCharSort('percentage'),
											'num'
										)}
									</tr></thead
								>
								<tbody>
									{#each sortedCharacters as char (char.name)}
										<tr>
											<td class="name">{char.name}</td>
											<td class="where">
												<div class="presence" aria-hidden="true">
													{#each stats.schedule as scene (scene.order)}
														<i
															class:in={char.inScenes.has(scene.order)}
															title="Scene {scene.sceneNumber}"
														></i>
													{/each}
												</div>
											</td>
											<td class="num">{char.scenes}</td>
											<td class="num">{char.dialogueBlocks}</td>
											<td class="num strong">{char.percentage}%</td>
										</tr>
									{/each}
								</tbody>
							</table>
						{:else}
							{@render empty('people', 'Characters appear here once someone speaks.')}
						{/if}
					{:else if activeTab === 'locations'}
						{#if stats.locations.length > 0}
							<table>
								<thead
									><tr>
										{@render head(
											'Location',
											locSortKey === 'name',
											locSortDir,
											() => cycleLocSort('name'),
											''
										)}
										{@render head(
											'Setting',
											locSortKey === 'setting',
											locSortDir,
											() => cycleLocSort('setting'),
											''
										)}
										{@render head(
											'Scenes',
											locSortKey === 'scenes',
											locSortDir,
											() => cycleLocSort('scenes'),
											'num'
										)}
									</tr></thead
								>
								<tbody>
									{#each sortedLocations as loc (loc.name)}
										<tr>
											<td class="name">
												<span class="place"
													><span class="thumb"><SceneFrame meta={loc.meta} small /></span
													>{loc.name}</span
												>
											</td>
											<td>{loc.setting}</td>
											<td class="num strong">{loc.scenes}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						{:else}
							{@render empty('place', 'Places appear here once you write a scene heading.')}
						{/if}
					{:else if activeTab === 'schedule'}
						{#if stats.schedule.length > 0}
							<table class="schedule">
								<thead
									><tr>
										{@render head(
											'Scene',
											schedSortKey === 'sceneNumber',
											schedSortDir,
											() => cycleSchedSort('sceneNumber'),
											'num'
										)}
										{@render head(
											'Setting',
											schedSortKey === 'setting',
											schedSortDir,
											() => cycleSchedSort('setting'),
											''
										)}
										{@render head(
											'Location',
											schedSortKey === 'location',
											schedSortDir,
											() => cycleSchedSort('location'),
											''
										)}
										{@render head(
											'Time',
											schedSortKey === 'time',
											schedSortDir,
											() => cycleSchedSort('time'),
											''
										)}
										{@render head(
											'Cast',
											schedSortKey === 'characterCount',
											schedSortDir,
											() => cycleSchedSort('characterCount'),
											'num'
										)}
										{@render head(
											'Group',
											schedSortKey === 'locationGroup',
											schedSortDir,
											() => cycleSchedSort('locationGroup'),
											''
										)}
										{@render head(
											'Shoot date',
											schedSortKey === 'scheduledDate',
											schedSortDir,
											() => cycleSchedSort('scheduledDate'),
											''
										)}
									</tr></thead
								>
								{#if schedSortKey === null}
									{#each groupedSchedule as group (group.date || 'unscheduled')}
										<tbody>
											<tr class="day">
												<th colspan="7" scope="rowgroup">
													<span>{group.date ? group.label : 'No date yet'}</span>
													<small
														>{group.rows.length}
														{group.rows.length === 1 ? 'scene' : 'scenes'}, {formatDayTotal(
															group.totalEighths
														)}</small
													>
												</th>
											</tr>
											{#each group.rows as row (row.order)}{@render scheduleRow(row)}{/each}
										</tbody>
									{/each}
								{:else}
									<tbody>
										{#each sortedSchedule as row (row.order)}{@render scheduleRow(row)}{/each}
									</tbody>
								{/if}
							</table>
						{:else}
							{@render empty('calendar', 'Scenes appear here as you write them.')}
						{/if}
					{:else if episodeStats.length > 0}
						<table>
							<thead
								><tr>
									{@render head(
										'No.',
										epSortKey === 'number',
										epSortDir,
										() => cycleEpSort('number'),
										'num'
									)}
									{@render head(
										'Title',
										epSortKey === 'title',
										epSortDir,
										() => cycleEpSort('title'),
										''
									)}
									{@render head(
										'Status',
										epSortKey === 'status',
										epSortDir,
										() => cycleEpSort('status'),
										''
									)}
									{@render head(
										'Pages',
										epSortKey === 'pageCount',
										epSortDir,
										() => cycleEpSort('pageCount'),
										'num'
									)}
									{@render head(
										'Scenes',
										epSortKey === 'sceneCount',
										epSortDir,
										() => cycleEpSort('sceneCount'),
										'num'
									)}
									{@render head(
										'Words',
										epSortKey === 'wordCount',
										epSortDir,
										() => cycleEpSort('wordCount'),
										'num'
									)}
									{@render head(
										'Speeches',
										epSortKey === 'dialogueLineCount',
										epSortDir,
										() => cycleEpSort('dialogueLineCount'),
										'num'
									)}
									{@render head(
										'Minutes',
										epSortKey === 'screenTimeMinutes',
										epSortDir,
										() => cycleEpSort('screenTimeMinutes'),
										'num'
									)}
									{@render head(
										'Cast',
										epSortKey === 'characterCount',
										epSortDir,
										() => cycleEpSort('characterCount'),
										'num'
									)}
								</tr></thead
							>
							<tbody>
								{#each sortedEpisodes as ep (ep.number)}
									<tr>
										<td class="num">{ep.number}</td>
										<td class="name">{ep.title || 'Untitled'}</td>
										<td>{STATUS_NAMES[ep.status] ?? ep.status}</td>
										<td class="num strong">{ep.pageCount}</td>
										<td class="num">{ep.sceneCount}</td>
										<td class="num">{ep.wordCount.toLocaleString()}</td>
										<td class="num">{ep.dialogueLineCount}</td>
										<td class="num">{ep.screenTimeMinutes}</td>
										<td class="num">{ep.characterCount}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					{:else}
						{@render empty('episodes', 'No episodes yet.')}
					{/if}
				</div>
			</section>
		</div>
	</div>
{/if}

<style>
	.start {
		align-self: center;
		display: block;
		height: 42px;
		margin: 0 auto;
		padding: 0 20px;
		border: none;
		border-radius: 11px;
		background: var(--primary);
		color: var(--text-on-primary);
		font: 600 14px var(--ui-font);
		cursor: pointer;
	}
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
		display: grid;
		grid-template-columns: 224px minmax(0, 1fr);
		width: min(1160px, 100vw - 48px);
		height: min(800px, 100vh - 48px);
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
		border: none;
		background: none;
		color: inherit;
		font-family: inherit;
		cursor: pointer;
	}

	/* ─── Left side ─── */
	aside {
		display: flex;
		flex-direction: column;
		padding: 30px 16px 16px;
		background: var(--sky);
		color: var(--line);
	}
	aside .display-title {
		padding: 0 12px;
		color: var(--line);
	}
	.scope {
		display: grid;
		grid-template-columns: 1fr 1fr;
		margin: 18px 4px 0;
		padding: 3px;
		border-radius: 10px;
		background: var(--surface-hover);
		color: var(--text-secondary);
	}
	.scope button {
		height: 30px;
		border-radius: 8px;
		font-size: 13px;
		font-weight: 600;
	}
	.scope .active {
		background: var(--surface-float);
		color: var(--text-primary);
		box-shadow: 0 1px 3px var(--shadow-medium);
	}
	.tabs {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin-top: 22px;
	}
	.tabs button,
	.refresh {
		display: flex;
		align-items: center;
		gap: 12px;
		height: 42px;
		padding: 0 12px;
		border-radius: 11px;
		font-size: 14px;
		font-weight: 600;
	}
	.tabs small {
		margin-left: auto;
		font-size: 12px;
		font-weight: 400;
	}
	.tabs button:hover,
	.refresh:hover {
		background: var(--accent-muted);
	}
	.tabs .active,
	.tabs .active:hover {
		background: var(--surface-float);
		color: var(--text-primary);
		box-shadow: 0 2px 8px var(--shadow-soft);
	}
	.refresh {
		margin-top: auto;
		font-size: 13px;
	}

	/* ─── Right side ─── */
	.pane {
		display: flex;
		flex-direction: column;
		min-height: 0;
	}
	header {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 24px 24px 12px 40px;
	}
	header .display-title {
		margin-right: auto;
		font-size: 28px;
	}
	.csv {
		display: flex;
		align-items: center;
		gap: 8px;
		height: 38px;
		padding: 0 14px;
		border-radius: 10px;
		color: var(--accent);
		font-size: 13px;
		font-weight: 600;
	}
	.close {
		display: grid;
		place-items: center;
		width: 38px;
		height: 38px;
		border-radius: 10px;
		color: var(--text-secondary);
	}
	.csv:hover,
	.close:hover {
		background: var(--surface-hover);
	}
	.content {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		padding: 12px 40px 40px;
	}

	/* ─── Overview ─── */
	.figures {
		display: flex;
		align-items: flex-end;
		gap: 20px 44px;
		flex-wrap: wrap;
	}
	.figures div {
		display: flex;
		flex-direction: column;
	}
	dt {
		font-size: 13px;
		color: var(--text-secondary);
	}
	dd {
		font: 700 28px/1.5 var(--display-font);
		font-variant-numeric: tabular-nums;
	}
	.main dd {
		font-size: 52px;
		line-height: 1.2;
	}
	h4 {
		margin-top: 36px;
		font: 700 18px/1.4 var(--display-font);
	}
	.about {
		font-size: 13px;
		line-height: 1.6;
		color: var(--text-secondary);
	}
	.shape {
		display: flex;
		gap: 4px;
		height: 150px;
		margin-top: 16px;
		border-bottom: 2px solid var(--border-medium);
	}
	.shape.many {
		gap: 1px;
	}
	.bar {
		display: flex;
		flex: 1 1 0;
		align-items: flex-end;
		min-width: 2px;
	}
	.bar span {
		width: 100%;
		border-radius: 5px 5px 0 0;
	}
	.many .bar span {
		border-radius: 1px 1px 0 0;
	}
	.bar:hover span {
		filter: brightness(1.15);
	}
	.under {
		display: flex;
		justify-content: space-between;
		margin-top: 8px;
		font-size: 12px;
		color: var(--text-secondary);
	}
	.under ul,
	.split-key {
		display: flex;
		gap: 18px;
		list-style: none;
	}
	.dot {
		display: inline-block;
		width: 9px;
		height: 9px;
		margin-right: 7px;
		border-radius: 50%;
	}
	[data-light='dawn'] {
		background: var(--light-dawn);
	}
	[data-light='day'] {
		background: var(--light-day);
	}
	[data-light='dusk'] {
		background: var(--light-dusk);
	}
	[data-light='night'] {
		background: var(--light-night);
	}
	[data-light='none'] {
		background: var(--border-strong);
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0 56px;
	}
	.split {
		display: flex;
		gap: 3px;
		height: 18px;
		margin: 14px 0 10px;
	}
	.split span {
		border-radius: 5px;
		background: var(--accent);
	}
	.split .out {
		background: var(--border-strong);
	}
	.split-key {
		justify-content: space-between;
		font-size: 13px;
		color: var(--text-secondary);
	}
	.split-key strong {
		color: var(--text-primary);
	}
	.longest {
		margin-top: 16px;
	}
	.speaker {
		display: grid;
		grid-template-columns: minmax(0, 104px) 1fr 38px;
		align-items: center;
		gap: 14px;
		height: 30px;
		font-size: 13px;
		text-align: right;
		color: var(--text-secondary);
	}
	.pair h4 + .speaker {
		margin-top: 8px;
	}
	.speaker-name {
		overflow: hidden;
		font: 700 14px var(--display-font);
		text-align: left;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--text-primary);
	}
	.meter {
		height: 8px;
		border-radius: 4px;
		background: var(--surface-hover);
	}
	.meter span {
		display: block;
		height: 100%;
		border-radius: 4px;
		background: var(--accent);
	}
	.more {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		margin-top: 8px;
		padding: 0;
		color: var(--accent);
		font-size: 13px;
		font-weight: 600;
	}

	/* ─── Tables ─── */
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 14px;
	}
	thead th {
		position: sticky;
		top: -12px;
		z-index: 1;
		padding: 10px 12px;
		background: var(--surface-float);
		font-size: 13px;
		font-weight: 400;
		text-align: left;
		white-space: nowrap;
		color: var(--text-secondary);
	}
	td {
		height: 48px;
		padding: 4px 12px;
		border-top: 1px solid var(--border-subtle);
		color: var(--text-secondary);
	}
	th:first-child,
	td:first-child {
		padding-left: 0;
	}
	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.strong {
		font-weight: 700;
		color: var(--text-primary);
	}
	.name {
		font: 700 15px var(--display-font);
		color: var(--text-primary);
	}
	.sort {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 0;
		font-size: 13px;
	}
	.sort :global(svg) {
		opacity: 0;
	}
	.sort:hover,
	.sort.active {
		color: var(--text-primary);
	}
	.sort.active {
		font-weight: 600;
	}
	.sort:hover :global(svg) {
		opacity: 0.5;
	}
	.sort.active :global(svg) {
		opacity: 1;
	}
	.sort[data-dir='asc'] :global(svg) {
		transform: rotate(180deg);
	}
	.where {
		width: 38%;
	}
	.presence {
		display: flex;
		gap: 2px;
	}
	.presence i {
		flex: 1 1 0;
		max-width: 26px;
		height: 14px;
		border-radius: 3px;
		background: var(--surface-hover);
	}
	.presence .in {
		background: var(--accent);
	}
	.place {
		display: flex;
		align-items: center;
		gap: 14px;
	}
	.thumb {
		width: 52px;
		height: 34px;
		overflow: hidden;
		border-radius: 7px;
	}
	.schedule td {
		height: 42px;
		font-size: 13px;
	}
	.schedule .name {
		font-size: 14px;
	}
	.day th {
		padding: 26px 0 8px;
		text-align: left;
	}
	.day span {
		margin-right: 12px;
		font: 700 16px var(--display-font);
	}
	.day small {
		font-size: 13px;
		font-weight: 400;
		color: var(--text-secondary);
	}
	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 18px;
		padding-top: 90px;
		font-size: 15px;
		color: var(--text-secondary);
	}
	@media (max-width: 1000px) {
		.window {
			grid-template-columns: 190px minmax(0, 1fr);
		}
		header {
			padding-left: 28px;
		}
		.content {
			padding-inline: 28px;
		}
		.pair {
			grid-template-columns: 1fr;
		}
	}
</style>
