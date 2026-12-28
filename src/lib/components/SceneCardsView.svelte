<script lang="ts">
	import { describePages, describeScenePages, pagesFor, pagesForNode } from '$lib/screenplayLength';
	import { Fragment, type Node as PMNode } from 'prosemirror-model';
	import { tick, untrack } from 'svelte';
	import { moveScene, moveStep } from '$lib/editor/moveScene';
	import { duration, scrollBehavior } from '$lib/motion';
	import { flip } from 'svelte/animate';
	import { cubicInOut } from 'svelte/easing';
	import { confirm } from '@tauri-apps/plugin-dialog';
	import { documentStore } from '$lib/stores/documentStore.svelte';
	import { editorStore } from '$lib/stores/editorStore.svelte';

	import { screenplaySchema } from '$lib/editor/schema';
	import { typeMalayalam } from '$lib/editor/input/typeMalayalam';
	import EpisodeCardsView from '$lib/components/EpisodeCardsView.svelte';
	import DatePicker from '$lib/components/DatePicker.svelte';
	import EmptyState from '$lib/components/EmptyState.svelte';
	import ElementIcon from '$lib/components/ElementIcon.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import LightStrip from '$lib/components/LightStrip.svelte';
	import SceneFrame from '$lib/components/illustrations/SceneFrame.svelte';
	import { describeScene, parseSceneMetas, type SceneMeta } from '$lib/sceneMeta';

	// Map the font setting slug to a CSS font-family name
	let fontFamily = $derived(
		documentStore.currentFont === 'manjari' ? 'Manjari' : 'Noto Sans Malayalam'
	);

	// ─── Card view level (#134) ───────────────────────────────────────
	// For series projects, the Card View opens at the Episode level by
	// default — episodes-first matches how writers plan top-down. Clicking
	// an episode card drills into the per-episode scene grid; the
	// breadcrumb up top hands the writer back. For non-series projects we
	// skip the level entirely (always 'scenes').
	type CardLevel = 'episodes' | 'scenes';

	/** Storage key — per-project so each script remembers its own drill state.
	 *  Untitled docs share one key; that's a small UX compromise but avoids
	 *  losing state across launches for the dominant case. */
	function storageKey(): string {
		const path = documentStore.currentPath ?? '__untitled__';
		return `scriptty-card-level:${path}`;
	}

	function initialLevel(): CardLevel {
		if (!documentStore.isSeries) return 'scenes';
		// Single-episode series — skip the Episode level entirely (#140).
		// Drilling-into nothing is meaningless until the writer adds a
		// second episode; show scenes directly. The level switcher in the
		// hero header still works, so the writer can flip back to Episodes
		// and add a new one when they're ready.
		const epCount = documentStore.document?.series?.episodes?.length ?? 0;
		if (epCount <= 1) return 'scenes';
		if (typeof localStorage === 'undefined') return 'episodes';
		const stored = localStorage.getItem(storageKey());
		return stored === 'scenes' ? 'scenes' : 'episodes';
	}

	let cardLevel = $state<CardLevel>(initialLevel());

	// ─── Compact mode for the Scene grid (#159) ─────────────────────────
	// Mirror of EpisodeCardsView's compact toggle: collapses each scene
	// card to a single row (number · setting · heading · cast · pages).
	// Persisted to localStorage so the writer's choice sticks.
	const EPISODES_COMPACT_KEY = 'scriptty-episodes-compact';
	let episodesCompact = $state(
		typeof localStorage !== 'undefined' && localStorage.getItem(EPISODES_COMPACT_KEY) === '1'
	);
	$effect(() => {
		if (typeof localStorage === 'undefined') return;
		localStorage.setItem(EPISODES_COMPACT_KEY, episodesCompact ? '1' : '0');
	});
	const SCENE_COMPACT_KEY = 'scriptty-scenes-compact';
	let sceneCompact = $state(false);
	if (typeof localStorage !== 'undefined') {
		sceneCompact = localStorage.getItem(SCENE_COMPACT_KEY) === '1';
	}
	$effect(() => {
		if (typeof localStorage === 'undefined') return;
		localStorage.setItem(SCENE_COMPACT_KEY, sceneCompact ? '1' : '0');
	});

	/** Reset the level when the document changes (open / new). The path
	 *  changes on those flows, so re-seeding from localStorage gives the
	 *  newly-loaded project its own remembered drill state. */
	$effect(() => {
		// Reactive deps — read so $effect re-runs when either changes.
		// Leading-underscore name signals "value intentionally unread".
		const _path = documentStore.currentPath;
		const _isSeries = documentStore.isSeries;
		cardLevel = initialLevel();
	});

	/** Persist on change. */
	$effect(() => {
		if (typeof localStorage === 'undefined') return;
		if (documentStore.isSeries) {
			localStorage.setItem(storageKey(), cardLevel);
		}
	});

	function openEpisode(index: number) {
		documentStore.setActiveEpisode(index);
		cardLevel = 'scenes';
	}

	function backToEpisodes() {
		cardLevel = 'episodes';
	}

	// Hero context flags + count, derived once so the template stays
	// declarative.
	let heroIsEpisodesLevel = $derived(documentStore.isSeries && cardLevel === 'episodes');
	let heroIsSeriesScenes = $derived(documentStore.isSeries && cardLevel === 'scenes');

	/** Series-wide totals for the Episode-level hero (#140). Producers
	 *  scanning the series want scope at a glance — total scenes, total
	 *  pages — alongside the episode count. Cheap derived: walks every
	 *  episode's content once. */
	let seriesTotals = $derived.by<{ scenes: number; pages: number } | null>(() => {
		if (!documentStore.isSeries) return null;
		const _v = documentStore.contentVersionDebounced; // re-derive on edits
		const eps = documentStore.document?.series?.episodes ?? [];
		let scenes = 0;
		let pages = 0;
		for (const ep of eps) {
			const content = ep.content as {
				content?: Array<{ type?: string; content?: Array<{ text?: string }> }>;
			} | null;
			if (!content?.content) continue;
			for (const node of content.content) {
				if (node.type === 'scene_heading') scenes++;
			}
			pages += pagesFor(content.content, documentStore.currentFont);
		}
		return { scenes, pages };
	});

	/** Parsed scene data with auto-populated and manual fields */
	interface SceneCardData {
		sceneNumber: number;
		/** 0-based scene order for scene_cards lookup */
		sceneOrder: number;
		heading: string;
		/** Place, setting and time of day, read from the heading */
		meta: SceneMeta;
		characters: string[];
		/** Estimated length in pages */
		pages: number;
		/** Index into the top-level ProseMirror content array */
		contentIndex: number;
		/** Manually written description */
		description: string;
		/** Manually written shoot notes */
		shootNotes: string;
		/** Comma-separated non-speaking characters (extras present in the scene) */
		extraCharacters: string;
		/** Shoot date — ISO or free-form ("Day 3"). Empty = unscheduled (#124). */
		scheduledDate: string;
		/** Free-text grouping tag for shoot planning (#124). */
		locationGroup: string;
		/**
		 * Stable identity for {#each}/animate:flip. Derived from the heading text
		 * plus an occurrence counter so duplicate headings still get unique keys.
		 * Must NOT depend on sceneNumber or sceneOrder — those change on reorder,
		 * which would break FLIP tracking and skip the rearrangement animation.
		 */
		key: string;
	}

	// Drag state
	let dragFromScene = $state<number | null>(null);
	let dropTargetScene = $state<number | null>(null);
	let gridEl = $state<HTMLDivElement | null>(null);

	/** When true, render cards clustered by Location group → Shoot date so
	 *  the writer can see the shoot plan as a sequence rather than the
	 *  document's narrative order. Drag-to-reorder is disabled in this
	 *  mode (it would still mutate document order, which would be
	 *  surprising when the visual order is sorted). (#124) */
	let groupByLocation = $state(false);

	/** Cards in the order they should render — either the raw cards array
	 *  (document order, for normal editing) or grouped by location_group
	 *  with empty-group cards last and within-group sort by shoot date. */
	let displayCards = $derived.by(() => {
		if (!groupByLocation) return cards;
		return [...cards].sort((a, b) => {
			// Ungrouped cards (empty location_group) go to the end.
			const aGroup = a.locationGroup.trim();
			const bGroup = b.locationGroup.trim();
			if (!aGroup && bGroup) return 1;
			if (aGroup && !bGroup) return -1;
			if (aGroup !== bGroup) return aGroup.localeCompare(bGroup);
			// Same group — sort by shoot date (string compare works for ISO
			// dates and stays sensible-ish for free-form values like "Day 3").
			const aDate = a.scheduledDate.trim();
			const bDate = b.scheduledDate.trim();
			if (!aDate && bDate) return 1;
			if (aDate && !bDate) return -1;
			if (aDate !== bDate) return aDate.localeCompare(bDate);
			// Final tiebreaker — preserve document order so the writer's
			// intended sequence shows through within a group/date.
			return a.sceneNumber - b.sceneNumber;
		});
	});

	// Floating "ghost" card that follows the cursor while dragging. The original
	// card stays in its grid slot (dimmed) so the layout doesn't collapse; the
	// ghost is a cloned copy positioned with fixed coordinates.
	let ghostEl = $state<HTMLDivElement | null>(null);
	let ghostVisible = $state(false);
	let ghostX = $state(0);
	let ghostY = $state(0);
	let ghostW = $state(0);
	let ghostH = $state(0);
	// Cursor offset within the dragged card, so the ghost tracks the exact
	// pick-up point instead of snapping its top-left corner to the cursor.
	let ghostOffsetX = 0;
	let ghostOffsetY = 0;

	/** Build scene cards from the ProseMirror content and stored scene_cards data.
	 *
	 *  Perf (#99): tracks ONLY contentVersionDebounced — the actual content,
	 *  active settings, and stored scene_cards are read inside untrack() so the
	 *  walk runs once per typing burst (~200ms idle) instead of once per
	 *  keystroke. The view is only mounted when active, but the derive is also
	 *  needed for the editor view (Editor.svelte reads `documentStore
	 *  .activeSceneCards` for the gutter), so a real derive is still right —
	 *  just one that doesn't churn. */
	let cards = $derived.by((): SceneCardData[] => {
		const _v = documentStore.contentVersionDebounced;
		return untrack(() => computeCards());
	});

	function computeCards(): SceneCardData[] {
		const doc = documentStore.document;
		if (!doc) return [];
		const rawContent = documentStore.activeContent;
		if (!rawContent) return [];

		// Capture into a local const so the inner closure sees a stable value.
		const sceneCards = documentStore.activeSceneCards;

		const content = rawContent as {
			type?: string;
			content?: Array<{
				type?: string;
				content?: Array<{ text?: string }>;
			}>;
		};
		if (!content.content) return [];

		const result: Omit<SceneCardData, 'meta'>[] = [];
		const startNum = documentStore.activeSettings?.scene_number_start ?? 1;
		let sceneNumber = startNum - 1;
		let sceneOrder = -1; // 0-based scene index for scene_cards lookup
		let currentCharacters: string[] = [];
		let currentPages = 0;
		const font = documentStore.currentFont;
		let currentHeading = '';
		let currentContentIndex = -1;

		// Track occurrence counter per heading so duplicate headings still get
		// unique, position-independent keys (e.g. "INT. KITCHEN#0", "INT. KITCHEN#1").
		const headingCounts: Record<string, number> = {};

		function pushCurrentScene() {
			if (sceneNumber < startNum) return;
			const storedCard = sceneCards.find((c) => c.scene_index === sceneOrder);
			const occurrence = headingCounts[currentHeading] ?? 0;
			headingCounts[currentHeading] = occurrence + 1;
			result.push({
				sceneNumber,
				sceneOrder,
				heading: currentHeading,
				characters: [...currentCharacters],
				pages: currentPages,
				contentIndex: currentContentIndex,
				description: storedCard?.description ?? '',
				shootNotes: storedCard?.shoot_notes ?? '',
				extraCharacters: storedCard?.extra_characters ?? '',
				scheduledDate: storedCard?.scheduled_date ?? '',
				locationGroup: storedCard?.location_group ?? '',
				key: `${currentHeading}#${occurrence}`
			});
		}

		for (let i = 0; i < content.content.length; i++) {
			const node = content.content[i];

			if (node.type === 'scene_heading') {
				pushCurrentScene();
				sceneNumber++;
				sceneOrder++;
				currentCharacters = [];
				currentPages = 0;
				currentContentIndex = i;

				currentHeading = (node.content ?? []).map((c) => c.text ?? '').join('');
			} else if (node.type === 'character') {
				const name = (node.content ?? [])
					.map((c) => c.text ?? '')
					.join('')
					.trim();
				if (name && !currentCharacters.includes(name)) {
					currentCharacters.push(name);
				}
			}

			currentPages += pagesForNode(node, font);
		}

		pushCurrentScene();
		const metas = parseSceneMetas(result.map((card) => card.heading));
		return result.map((card, i) => ({ ...card, meta: metas[i] }));
	}

	let totalPages = $derived(cards.reduce((sum, card) => sum + card.pages, 0));

	/** Cards whose notes and shoot plan are open for editing. */
	let openDetails = $state<Record<string, boolean>>({});

	/** Scroll a card into view and light it up for a moment. */
	let spotlight = $state(-1);
	function goToCard(index: number) {
		const order = cards[index]?.sceneOrder ?? -1;
		gridEl
			?.querySelector(`[data-order="${order}"]`)
			?.scrollIntoView({ block: 'center', behavior: scrollBehavior() });
		spotlight = order;
		setTimeout(() => {
			if (spotlight === order) spotlight = -1;
		}, 1400);
	}

	/** Heading above a card when grouped: set on the first card of each group. */
	function groupStart(index: number): string | null {
		if (!groupByLocation) return null;
		const name = displayCards[index].locationGroup.trim();
		const before = index > 0 ? displayCards[index - 1].locationGroup.trim() : null;
		return name === before ? null : name || 'No location group';
	}

	/** "2027-02-03" as "3 Feb". Anything else is shown as the writer typed it. */
	function shortDate(value: string): string {
		if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
		const date = new Date(`${value}T00:00:00`);
		return Number.isNaN(date.getTime())
			? value
			: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
	}

	/** Grow a text box to fit what is in it. */
	function autoGrow(node: HTMLTextAreaElement, _value: string) {
		const fit = () => {
			node.style.height = 'auto';
			node.style.height = `${node.scrollHeight}px`;
		};
		queueMicrotask(fit);
		node.addEventListener('input', fit);
		return { update: fit, destroy: () => node.removeEventListener('input', fit) };
	}

	/** Defaults for a freshly-created SceneCard — keeps the create paths
	 *  in sync as the schema grows (#124 added two new optional fields). */
	function blankCard(sceneIndex: number) {
		return {
			scene_index: sceneIndex,
			description: '',
			shoot_notes: '',
			extra_characters: '',
			scheduled_date: '',
			location_group: ''
		};
	}

	/** Update the description for a scene card */
	function updateDescription(sceneIndex: number, value: string) {
		if (!documentStore.document) return;
		const existing = documentStore.activeSceneCards.find((c) => c.scene_index === sceneIndex);
		if (existing) {
			existing.description = value;
		} else {
			documentStore.activeSceneCards.push({ ...blankCard(sceneIndex), description: value });
		}
		documentStore.markDirty();
	}

	/** Update the shoot notes for a scene card */
	function updateShootNotes(sceneIndex: number, value: string) {
		if (!documentStore.document) return;
		const existing = documentStore.activeSceneCards.find((c) => c.scene_index === sceneIndex);
		if (existing) {
			existing.shoot_notes = value;
		} else {
			documentStore.activeSceneCards.push({ ...blankCard(sceneIndex), shoot_notes: value });
		}
		documentStore.markDirty();
	}

	/** Update the non-speaking characters list for a scene card */
	function updateExtraCharacters(sceneIndex: number, value: string) {
		if (!documentStore.document) return;
		const existing = documentStore.activeSceneCards.find((c) => c.scene_index === sceneIndex);
		if (existing) {
			existing.extra_characters = value;
		} else {
			documentStore.activeSceneCards.push({ ...blankCard(sceneIndex), extra_characters: value });
		}
		documentStore.markDirty();
	}

	/** Update the scheduled shoot date for a scene card (#124). */
	function updateScheduledDate(sceneIndex: number, value: string) {
		if (!documentStore.document) return;
		const existing = documentStore.activeSceneCards.find((c) => c.scene_index === sceneIndex);
		if (existing) {
			existing.scheduled_date = value;
		} else {
			documentStore.activeSceneCards.push({ ...blankCard(sceneIndex), scheduled_date: value });
		}
		documentStore.markDirty();
	}

	/** Update the free-text location group for a scene card (#124). */
	function updateLocationGroup(sceneIndex: number, value: string) {
		if (!documentStore.document) return;
		const existing = documentStore.activeSceneCards.find((c) => c.scene_index === sceneIndex);
		if (existing) {
			existing.location_group = value;
		} else {
			documentStore.activeSceneCards.push({ ...blankCard(sceneIndex), location_group: value });
		}
		documentStore.markDirty();
	}

	// --- Custom drag via mouse events ---
	// Same approach as SceneNavigator: mousedown/mousemove/mouseup
	// because HTML5 DnD is unreliable in Tauri's WebKit WebView.

	/**
	 * Given x/y coordinates, determine which card the cursor is over
	 * by checking the bounding rects of .card elements in the grid.
	 */
	function sceneNumberAtPoint(clientX: number, clientY: number): number | null {
		if (!gridEl) return null;
		const cardEls = gridEl.querySelectorAll('.scene-card');
		for (let i = 0; i < cardEls.length; i++) {
			const rect = cardEls[i].getBoundingClientRect();
			if (
				clientX >= rect.left &&
				clientX <= rect.right &&
				clientY >= rect.top &&
				clientY <= rect.bottom
			) {
				return i + 1; // scene numbers are 1-based
			}
		}
		return null;
	}

	function handleMouseMove(event: MouseEvent) {
		if (dragFromScene === null) return;
		event.preventDefault();
		// Move the floating ghost with the cursor
		ghostX = event.clientX - ghostOffsetX;
		ghostY = event.clientY - ghostOffsetY;

		const target = sceneNumberAtPoint(event.clientX, event.clientY);
		if (target !== null && target !== dragFromScene) {
			dropTargetScene = target;
		} else {
			dropTargetScene = null;
		}
	}

	function handleMouseUp() {
		if (dragFromScene === null) return;

		const from = dragFromScene;
		const to = dropTargetScene;

		// Reset state
		dragFromScene = null;
		dropTargetScene = null;

		// Tear down the ghost. Direct DOM manipulation is intentional —
		// the ghost is a drag-preview overlay that owns its own subtree.
		ghostVisible = false;
		// eslint-disable-next-line svelte/no-dom-manipulating
		if (ghostEl) ghostEl.replaceChildren();

		// Remove listeners
		window.removeEventListener('mousemove', handleMouseMove);
		window.removeEventListener('mouseup', handleMouseUp);

		if (to !== null && from !== to) {
			moveScene(from - 1, to - 1);
		}
	}

	function startDrag(event: MouseEvent, sceneNumber: number) {
		event.preventDefault();
		dragFromScene = sceneNumber;

		// Build the floating ghost from a deep clone of the source card so it
		// visually matches (avoids re-rendering the Svelte template inside a
		// portal). We strip state classes that would otherwise make the ghost
		// look semi-transparent or highlighted.
		const trigger = event.currentTarget as HTMLElement | null;
		const cardEl = trigger?.closest('.scene-card') as HTMLElement | null;
		if (cardEl && ghostEl) {
			const rect = cardEl.getBoundingClientRect();
			ghostOffsetX = event.clientX - rect.left;
			ghostOffsetY = event.clientY - rect.top;
			ghostW = rect.width;
			ghostH = rect.height;
			ghostX = event.clientX - ghostOffsetX;
			ghostY = event.clientY - ghostOffsetY;

			const clone = cardEl.cloneNode(true) as HTMLElement;
			clone.classList.remove('dragging', 'drop-target');
			clone.style.width = '100%';
			clone.style.height = '100%';
			clone.style.margin = '0';
			// Direct insertion is intentional — see top-of-file note.
			// eslint-disable-next-line svelte/no-dom-manipulating
			ghostEl.replaceChildren(clone);
			ghostVisible = true;
		}

		window.addEventListener('mousemove', handleMouseMove);
		window.addEventListener('mouseup', handleMouseUp);
	}

	/** Alt with an arrow moves the card, and focus goes along with it. */
	async function handleFrameKey(event: KeyboardEvent, order: number) {
		const step = moveStep(event);
		if (!step || groupByLocation) return;
		event.preventDefault();
		if (!moveScene(order, order + step)) return;
		await tick();
		gridEl?.querySelector<HTMLElement>(`[data-order="${order + step}"] .card-frame`)?.focus();
	}

	/** Duplicate a scene (#163). Clones the scene_heading + every
	 *  following top-level node until the next scene_heading, inserts
	 *  the clone immediately after the source, and copies the source
	 *  scene_card's authored fields onto the new card. All other cards
	 *  with scene_index > source shift up by one to track the new
	 *  ordering. */
	function duplicateScene(sceneOrder: number) {
		const view = editorStore.view;
		if (!view) return;
		const doc = view.state.doc;

		// Collect scene boundaries.
		const bounds: { childIndex: number; offset: number }[] = [];
		doc.forEach((node, offset, index) => {
			if (node.type.name === 'scene_heading') bounds.push({ childIndex: index, offset });
		});
		if (sceneOrder < 0 || sceneOrder >= bounds.length) return;
		const idx = sceneOrder;

		const childStart = bounds[idx].childIndex;
		const childEnd = idx + 1 < bounds.length ? bounds[idx + 1].childIndex : doc.childCount;
		const endPos = idx + 1 < bounds.length ? bounds[idx + 1].offset : doc.content.size;

		// Collect and copy the source scene's nodes. PMNode.copy() preserves
		// the node's content and marks; that's what we want for a true
		// duplicate (same heading text, same body lines).
		const sceneNodes: PMNode[] = [];
		for (let i = childStart; i < childEnd; i++) {
			sceneNodes.push(doc.child(i));
		}
		const fragment = Fragment.from(sceneNodes);

		const tr = view.state.tr.insert(endPos, fragment);
		tr.scrollIntoView();
		view.dispatch(tr);
		documentStore.setContent(view.state.doc.toJSON());

		// scene_cards: shift indices > source up by 1 so the slots for the
		// new duplicate fit, then push a copy of the source card at
		// sourceIndex + 1.
		const cards = documentStore.activeSceneCards;
		const source = cards.find((c) => c.scene_index === sceneOrder);
		for (const c of cards) {
			if (c.scene_index > sceneOrder) c.scene_index += 1;
		}
		if (source) {
			cards.push({
				...source,
				scene_index: sceneOrder + 1,
				// Reset shoot scheduling on the duplicate — same heading +
				// description make sense to clone, but two scenes shouldn't
				// share a shoot date by default (writer almost certainly wants
				// to re-schedule).
				scheduled_date: ''
			});
		}

		documentStore.markDirty();
	}

	// ─── Inline scene-heading edit ──────────────────────────────────────
	// Click the heading on a scene card to rename it without leaving the
	// grid. Commits on Enter / blur; Escape reverts. Writes the new text
	// back into the underlying scene_heading node so the editor view
	// sees the same value.
	// Scenes are found by their place in the script (1 for the first), not by
	// their printed number, which can start anywhere (scene_number_start).
	let editingHeadingFor = $state<number | null>(null);
	let headingDraft = $state('');

	function beginHeadingEdit(ordinal: number, current: string) {
		editingHeadingFor = ordinal;
		headingDraft = current;
	}

	function cancelHeadingEdit() {
		editingHeadingFor = null;
		headingDraft = '';
	}

	function commitHeadingEdit(ordinal: number) {
		if (editingHeadingFor !== ordinal) return;
		const next = headingDraft.trim().toUpperCase();
		writeSceneHeading(ordinal, next);
		editingHeadingFor = null;
		headingDraft = '';
	}

	/** Replace the Nth scene_heading's text content with `newText`.
	 *  Mirrors how the editor's autoUppercase plugin treats the heading
	 *  — uppercase on commit. Empty string is allowed (writer wants to
	 *  re-author it). */
	function writeSceneHeading(ordinal: number, newText: string) {
		const view = editorStore.view;
		if (!view) return;
		const doc = view.state.doc;
		let count = 0;
		let targetPos = -1;
		let targetSize = 0;
		doc.forEach((node, offset) => {
			if (node.type.name === 'scene_heading') {
				count++;
				if (count === ordinal) {
					targetPos = offset;
					targetSize = node.content.size;
				}
			}
		});
		if (targetPos < 0) return;
		const startPos = targetPos + 1; // inside the node
		const endPos = startPos + targetSize;
		const tr = view.state.tr;
		if (newText) {
			tr.replaceWith(startPos, endPos, view.state.schema.text(newText));
		} else {
			tr.delete(startPos, endPos);
		}
		view.dispatch(tr);
		documentStore.setContent(view.state.doc.toJSON());
		documentStore.markDirty();
	}

	function handleHeadingKeydown(event: KeyboardEvent, ordinal: number) {
		if (event.key === 'Enter') {
			event.preventDefault();
			commitHeadingEdit(ordinal);
		} else if (event.key === 'Escape') {
			event.preventDefault();
			cancelHeadingEdit();
		}
	}

	/** Add a new empty scene at the end of the ProseMirror document */
	function addScene() {
		const view = editorStore.view;
		if (!view) return;

		const doc = view.state.doc;
		const endPos = doc.content.size;
		const newHeading = screenplaySchema.node('scene_heading');
		const tr = view.state.tr.insert(endPos, newHeading);
		view.dispatch(tr);
		documentStore.setContent(view.state.doc.toJSON());
		documentStore.markDirty();
	}

	/**
	 * Delete a scene from the ProseMirror document.
	 *
	 * A "scene" is the scene_heading node plus every following top-level node
	 * until the next scene_heading (or end of document). We delete that range
	 * in a single transaction and then remap scene_cards indices so cards for
	 * later scenes shift up to match their new 0-based positions.
	 */
	async function deleteScene(sceneNumber: number, sceneOrder: number) {
		const view = editorStore.view;
		if (!view) return;

		let ok: boolean;
		try {
			ok = await confirm(
				`Delete scene ${sceneNumber} and its contents? This cannot be undone from the cards view.`,
				{ title: 'Delete scene', kind: 'warning', okLabel: 'Delete', cancelLabel: 'Cancel' }
			);
		} catch (err) {
			// Surface permission / plugin errors instead of silently dropping the click.
			console.error('Delete confirmation dialog failed', err);
			return;
		}
		if (!ok) return;

		const doc = view.state.doc;

		// Collect scene boundaries: { childIndex, offset } per scene_heading
		const sceneBounds: { childIndex: number; offset: number }[] = [];
		doc.forEach((node, offset, index) => {
			if (node.type.name === 'scene_heading') {
				sceneBounds.push({ childIndex: index, offset });
			}
		});

		if (sceneOrder < 0 || sceneOrder >= sceneBounds.length) return;

		const startPos = sceneBounds[sceneOrder].offset;
		const endPos =
			sceneOrder + 1 < sceneBounds.length ? sceneBounds[sceneOrder + 1].offset : doc.content.size;

		const tr = view.state.tr.delete(startPos, endPos);
		view.dispatch(tr);

		// If the doc is now empty (scene_heading was the only block), ProseMirror
		// enforces the `block+` rule on `doc` — we leave it as-is; next transaction
		// will add one. Actually: after deleting the only scene, doc.childCount === 0
		// which violates the schema. Insert an empty scene_heading placeholder.
		if (view.state.doc.childCount === 0) {
			const fillTr = view.state.tr.insert(0, screenplaySchema.node('scene_heading'));
			view.dispatch(fillTr);
		}

		// Remap scene_cards indices: drop the deleted one, shift later ones up
		if (documentStore.document) {
			documentStore.setActiveSceneCards(
				documentStore.activeSceneCards
					.filter((c) => c.scene_index !== sceneOrder)
					.map((c) => (c.scene_index > sceneOrder ? { ...c, scene_index: c.scene_index - 1 } : c))
			);
		}

		documentStore.setContent(view.state.doc.toJSON());
		documentStore.markDirty();
	}
</script>

{#snippet density(compact: boolean, set: (on: boolean) => void)}
	<div class="segmented" role="group" aria-label="Card size">
		<button type="button" class:on={!compact} aria-pressed={!compact} onclick={() => set(false)}
			><Icon name="grid" size={14} />Storyboard</button
		>
		<button
			type="button"
			class:on={compact}
			aria-pressed={compact}
			title="One line for each card"
			onclick={() => set(true)}><Icon name="rows" size={14} />Compact</button
		>
	</div>
{/snippet}

<div class="scene-cards-view" style="--editor-font-ml: '{fontFamily}'">
	<header class="cards-hero">
		<div class="hero-row">
			<div class="hero-text">
				{#if heroIsSeriesScenes}
					<button type="button" class="hero-back" onclick={backToEpisodes}>
						<Icon name="left" size={14} />All episodes
					</button>
				{/if}
				<h1 class="display-title">
					{#if heroIsEpisodesLevel}
						{documentStore.document?.series?.title || 'Untitled series'}
					{:else if heroIsSeriesScenes}
						{documentStore.activeEpisode?.title?.trim() || 'Untitled episode'}
					{:else}
						{documentStore.activeMeta?.title?.trim() || 'Untitled screenplay'}
					{/if}
				</h1>
				<p class="hero-facts">
					{#if heroIsEpisodesLevel}
						{@const count = documentStore.document?.series?.episodes?.length ?? 0}
						{count}
						{count === 1 ? 'episode' : 'episodes'}{#if seriesTotals}, {seriesTotals.scenes}
							{seriesTotals.scenes === 1 ? 'scene' : 'scenes'}, {describePages(
								seriesTotals.pages
							)}{/if}
					{:else}
						{#if heroIsSeriesScenes}Episode {documentStore.activeEpisode?.number ?? 1},
						{/if}{cards.length}
						{cards.length === 1 ? 'scene' : 'scenes'}, {describePages(totalPages)}
					{/if}
				</p>
			</div>

			<div class="hero-tools">
				{#if heroIsEpisodesLevel}
					{@render density(episodesCompact, (on) => (episodesCompact = on))}
				{:else}
					<button
						type="button"
						class="tool"
						class:on={groupByLocation}
						aria-pressed={groupByLocation}
						title="Put scenes with the same location group together, then sort them by shoot date"
						onclick={() => (groupByLocation = !groupByLocation)}
						><Icon name="pin" size={14} />Group by location</button
					>
					{@render density(sceneCompact, (on) => (sceneCompact = on))}
				{/if}
			</div>
		</div>

		{#if !heroIsEpisodesLevel}
			<LightStrip
				scenes={cards.map((card) => ({
					key: card.key,
					number: card.sceneNumber,
					label: card.heading || 'Untitled scene',
					light: card.meta.light,
					pages: card.pages
				}))}
				onpick={goToCard}
			/>
		{/if}
	</header>

	{#if heroIsEpisodesLevel}
		<EpisodeCardsView onOpenEpisode={openEpisode} compact={episodesCompact} />
	{:else if cards.length === 0}
		<EmptyState
			art="cards"
			title="No scenes yet"
			action="Add a scene"
			onAction={addScene}
			width={220}
		>
			Every scene in the script gets a card here, with room for what happens, who is there and the
			plan for the shoot.
		</EmptyState>
	{:else}
		<div class="cards-grid" class:compact={sceneCompact} bind:this={gridEl}>
			{#each displayCards as card, index (card.key)}
				{@const ordinal = card.sceneOrder + 1}
				{@const group = groupStart(index)}
				{@const isSkeleton =
					!card.description.trim() &&
					!card.shootNotes.trim() &&
					!card.extraCharacters.trim() &&
					!card.scheduledDate.trim() &&
					!card.locationGroup.trim()}
				{@const hasPlan = !!(
					card.shootNotes.trim() ||
					card.extraCharacters.trim() ||
					card.scheduledDate.trim() ||
					card.locationGroup.trim()
				)}
				{@const detailsOpen = openDetails[card.key] ?? false}
				<div
					class="cell"
					class:starts-group={group !== null}
					animate:flip={{ duration: duration(450), easing: cubicInOut }}
				>
					{#if groupByLocation}
						<p class="group-name">{group ?? ''}</p>
					{/if}
					<article
						class="scene-card"
						class:dragging={dragFromScene === ordinal}
						class:drop-target={dropTargetScene === ordinal}
						class:skeleton={isSkeleton}
						class:spotlight={spotlight === card.sceneOrder}
						data-order={card.sceneOrder}
					>
						<div
							class="card-frame"
							class:fixed={groupByLocation}
							data-light={card.meta.light ?? 'none'}
							onmousedown={(e: MouseEvent) => {
								if (!groupByLocation) startDrag(e, ordinal);
							}}
							onkeydown={(e) => handleFrameKey(e, card.sceneOrder)}
							role="button"
							tabindex={groupByLocation ? -1 : 0}
							aria-disabled={groupByLocation}
							aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight"
							aria-label={groupByLocation
								? `Scene ${card.sceneNumber}`
								: `Scene ${card.sceneNumber}, ${card.meta.place || 'untitled'}. Press Alt with an arrow key to move it.`}
							title={groupByLocation
								? 'Switch off "Group by location" to reorder scenes'
								: 'Drag to reorder, or press Alt with an arrow key'}
						>
							<SceneFrame meta={card.meta} />
							<span class="card-number">{card.sceneNumber}</span>
							{#if !groupByLocation}<span class="card-grip"><Icon name="grip" /></span>{/if}
						</div>
						<div class="card-actions">
							<button
								type="button"
								onclick={() => duplicateScene(card.sceneOrder)}
								aria-label="Duplicate scene {card.sceneNumber}"
								title="Duplicate scene"><Icon name="copy" size={14} /></button
							>
							<button
								type="button"
								class="danger"
								onclick={() => deleteScene(card.sceneNumber, card.sceneOrder)}
								aria-label="Delete scene {card.sceneNumber}"
								title="Delete scene"><Icon name="trash" size={14} /></button
							>
						</div>

						<div class="card-body">
							{#if editingHeadingFor === ordinal}
								<!-- svelte-ignore a11y_autofocus -->
								<input
									class="card-heading-input"
									bind:value={headingDraft}
									onblur={() => commitHeadingEdit(ordinal)}
									onkeydown={(e) => handleHeadingKeydown(e, ordinal)}
									placeholder="INT. LOCATION - TIME"
									aria-label="Scene heading"
									autofocus
								/>
							{:else}
								<button
									class="card-heading"
									type="button"
									onclick={() => beginHeadingEdit(ordinal, card.heading)}
									title="{card.heading.toUpperCase() || 'Untitled scene'} (click to rename)"
								>
									<span class="card-place">{card.meta.place.toUpperCase() || 'Untitled scene'}</span
									>
									<span class="card-when">
										<span>{describeScene(card.meta) || 'No setting or time yet'}</span>
										<span>{describeScenePages(card.pages)}</span>
									</span>
								</button>
							{/if}

							<textarea
								class="card-text"
								rows="2"
								placeholder="What happens here?"
								aria-label="Scene description"
								value={card.description}
								use:autoGrow={card.description}
								oninput={(e) =>
									updateDescription(card.sceneOrder, (e.target as HTMLTextAreaElement).value)}
								onkeydown={typeMalayalam}></textarea>

							{#if card.characters.length > 0}
								<ul class="card-cast" aria-label="Characters">
									{#each card.characters as name (name)}<li>{name}</li>{/each}
								</ul>
							{/if}

							{#if detailsOpen}
								<div class="details">
									<label class="field">
										<span><Icon name="note" size={14} />Notes for the shoot</span>
										<textarea
											class="field-input"
											rows="2"
											placeholder="Props, sound, light"
											aria-label="Scene notes"
											value={card.shootNotes}
											use:autoGrow={card.shootNotes}
											oninput={(e) =>
												updateShootNotes(card.sceneOrder, (e.target as HTMLTextAreaElement).value)}
											onkeydown={typeMalayalam}></textarea>
									</label>
									<label class="field">
										<span><Icon name="people" size={14} />Extras</span>
										<input
											class="field-input"
											type="text"
											placeholder="Guard, passengers"
											value={card.extraCharacters}
											oninput={(e) =>
												updateExtraCharacters(
													card.sceneOrder,
													(e.target as HTMLInputElement).value
												)}
											onkeydown={typeMalayalam}
										/>
									</label>
									<div class="field-pair">
										<label class="field">
											<span><Icon name="pin" size={14} />Location group</span>
											<input
												class="field-input"
												type="text"
												placeholder="Main house"
												value={card.locationGroup}
												oninput={(e) =>
													updateLocationGroup(
														card.sceneOrder,
														(e.target as HTMLInputElement).value
													)}
												onkeydown={typeMalayalam}
											/>
										</label>
										<div class="field">
											<span><Icon name="calendar" size={14} />Shoot date</span>
											<DatePicker
												value={card.scheduledDate}
												onChange={(v: string) => updateScheduledDate(card.sceneOrder, v)}
												placeholder="Pick a date"
												compact={true}
											/>
										</div>
									</div>
								</div>
							{/if}

							<footer class="card-footer">
								<button
									type="button"
									class="plan"
									aria-expanded={detailsOpen}
									title={detailsOpen ? 'Close notes and shoot plan' : 'Edit notes and shoot plan'}
									onclick={() => (openDetails[card.key] = !detailsOpen)}
								>
									{#if detailsOpen}
										<Icon name="check" size={14} />Done
									{:else if hasPlan}
										{#if card.scheduledDate.trim()}
											<span><Icon name="calendar" size={14} />{shortDate(card.scheduledDate)}</span>
										{/if}
										{#if card.locationGroup.trim()}
											<span><Icon name="pin" size={14} />{card.locationGroup}</span>
										{/if}
										{#if card.extraCharacters.trim()}
											<span title={card.extraCharacters}
												><Icon name="people" size={14} />Extras</span
											>
										{/if}
										{#if card.shootNotes.trim()}
											<span title={card.shootNotes}><Icon name="note" size={14} />Notes</span>
										{/if}
									{:else}
										<Icon name="plus" size={14} />Notes and shoot plan
									{/if}
								</button>
							</footer>
						</div>
					</article>
				</div>
			{/each}

			<button class="add-scene" type="button" onclick={addScene}>
				<ElementIcon type="scene_heading" size={sceneCompact ? 18 : 36} />
				<span>Add a scene</span>
			</button>
		</div>

		<!-- The picture that follows the pointer while a card is dragged. It is a
		     copy of the card, put here by startDrag. -->
		<div
			class="drag-ghost"
			class:visible={ghostVisible}
			class:compact={sceneCompact}
			bind:this={ghostEl}
			style="width: {ghostW}px; height: {ghostH}px; transform: translate({ghostX}px, {ghostY}px);"
			aria-hidden="true"
		></div>
	{/if}
</div>

<style>
	.scene-cards-view {
		width: 100%;
		height: 100%;
		overflow-y: auto;
		background: var(--surface-base);
		padding: 40px clamp(24px, 4vw, 56px) 80px;
	}

	/* ─── Heading ─── */
	.cards-hero {
		display: flex;
		flex-direction: column;
		gap: 24px;
		margin-bottom: 36px;
	}
	.hero-row {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 16px 32px;
	}
	.hero-text {
		min-width: 0;
	}
	.hero-text .display-title {
		font-size: 34px;
		overflow-wrap: anywhere;
	}
	.hero-facts {
		margin-top: 4px;
		font-size: 14px;
		color: var(--text-secondary);
	}
	.hero-back {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		margin: 0 0 8px -6px;
		padding: 4px 8px 4px 4px;
		border: none;
		border-radius: var(--radius-sm);
		background: none;
		color: var(--accent);
		font: 600 13px var(--ui-font);
		cursor: pointer;
	}
	.hero-back:hover {
		background: var(--accent-muted);
	}
	.hero-tools {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	.tool,
	.segmented button {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 30px;
		padding: 0 12px;
		border: none;
		border-radius: var(--radius);
		background: none;
		color: var(--text-secondary);
		font: 500 13px var(--ui-font);
		cursor: pointer;
		transition:
			background var(--motion-fast) ease,
			color var(--motion-fast) ease;
	}
	.tool:hover,
	.segmented button:hover {
		color: var(--text-primary);
	}
	.tool:hover {
		background: var(--surface-hover);
	}
	.tool.on {
		background: var(--accent-muted);
		color: var(--accent);
	}
	.segmented {
		display: flex;
		gap: 2px;
		padding: 2px;
		border-radius: 10px;
		background: var(--surface-hover);
	}
	.segmented button {
		height: 26px;
	}
	.segmented button.on {
		background: var(--surface-float);
		color: var(--text-primary);
		box-shadow: 0 1px 3px var(--shadow-soft);
	}

	/* ─── Grid ─── */
	.cards-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
		gap: 28px 24px;
		align-items: start;
	}
	.cell {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.cell.starts-group {
		grid-column-start: 1;
	}
	.group-name {
		min-height: 26px;
		margin-bottom: 10px;
		font-family: var(--display-font);
		font-size: 19px;
		font-weight: 700;
		line-height: 26px;
		color: var(--text-primary);
	}

	/* ─── One scene ───
	   No transform on hover: a transform would trap the date picker, which is
	   placed against the window. */
	.scene-card {
		position: relative;
		min-height: 330px;
		display: flex;
		flex-direction: column;
		border-radius: 14px;
		background: var(--surface-float);
		box-shadow: 0 1px 2px var(--shadow-soft);
		transition:
			box-shadow var(--motion-slow) ease,
			opacity var(--motion-base) ease;
	}
	.scene-card:hover {
		box-shadow: 0 10px 28px var(--shadow-medium);
	}
	.scene-card:focus-within {
		box-shadow:
			0 0 0 2px var(--accent-muted),
			0 10px 28px var(--shadow-medium);
	}
	.scene-card.dragging {
		opacity: 0.3;
	}
	.scene-card.drop-target,
	.scene-card.spotlight {
		box-shadow: 0 0 0 3px var(--accent);
	}
	.card-frame {
		position: relative;
		/* The shape of the drawing, so a wide card never cuts off the moon */
		aspect-ratio: 8 / 3;
		overflow: hidden;
		border-radius: 14px 14px 0 0;
		cursor: grab;
		user-select: none;
	}
	.card-frame:active {
		cursor: grabbing;
	}
	.card-frame.fixed {
		cursor: default;
	}
	.card-frame:focus-visible {
		outline-offset: -3px;
	}
	/* Shows that the picture is the handle */
	.card-grip {
		position: absolute;
		top: 10px;
		left: 50%;
		display: grid;
		padding: 2px 8px;
		border-radius: 8px;
		background: var(--surface-float);
		color: var(--text-secondary);
		opacity: 0;
		transform: translateX(-50%);
		transition: opacity var(--motion-fast) ease;
	}
	.card-frame:hover .card-grip,
	.card-frame:focus-visible .card-grip {
		opacity: 1;
	}
	.compact .card-grip {
		top: 14px;
	}
	.card-number {
		position: absolute;
		top: 8px;
		left: 14px;
		font-family: var(--display-font);
		font-size: 24px;
		font-weight: 700;
		line-height: 1.2;
		color: var(--frame-line);
	}
	.card-frame[data-light='night'] .card-number {
		color: #ffffff;
	}
	/* A scene with nothing written yet waits quietly */
	.skeleton .card-frame {
		filter: saturate(0.5);
		opacity: 0.8;
	}
	.skeleton:hover .card-frame,
	.skeleton:focus-within .card-frame {
		filter: none;
		opacity: 1;
	}

	.card-actions {
		position: absolute;
		top: 10px;
		right: 10px;
		display: flex;
		gap: 4px;
		opacity: 0;
		transition: opacity var(--motion-fast) ease;
	}
	.scene-card:hover .card-actions,
	.card-actions:focus-within {
		opacity: 1;
	}
	.card-actions button {
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border: none;
		border-radius: var(--radius);
		background: var(--surface-float);
		color: var(--text-secondary);
		box-shadow: 0 1px 4px var(--shadow-medium);
		cursor: pointer;
	}
	.card-actions button:hover {
		color: var(--accent);
	}
	.card-actions button.danger:hover {
		color: var(--error);
	}

	.card-body {
		flex: 1;
		display: flex;
		flex-direction: column;
		padding: 14px 18px 12px;
	}
	.card-heading {
		display: flex;
		flex-direction: column;
		gap: 2px;
		margin: 0 -8px 10px;
		padding: 4px 8px;
		border: none;
		border-radius: var(--radius-sm);
		background: none;
		text-align: left;
		cursor: text;
	}
	.card-heading:hover {
		background: var(--surface-elevated);
	}
	.card-place {
		font-family: var(--display-font);
		font-size: 17px;
		font-weight: 700;
		line-height: 1.35;
		color: var(--text-primary);
		overflow-wrap: anywhere;
	}
	.card-when {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		font: 400 13px var(--ui-font);
		color: var(--text-muted);
	}
	.card-heading-input {
		width: calc(100% + 16px);
		margin: 0 -8px 10px;
		padding: 12px 8px;
		border: 1.5px solid var(--accent);
		border-radius: var(--radius-sm);
		outline: none;
		background: var(--surface-elevated);
		color: var(--text-primary);
		font-family: var(--editor-font-en), var(--editor-font-ml), monospace;
		font-size: 14px;
		font-weight: 700;
		text-transform: uppercase;
	}
	.card-text {
		width: 100%;
		min-height: 44px;
		border: none;
		outline: none;
		resize: none;
		overflow: hidden;
		background: none;
		color: var(--text-secondary);
		font: 400 14px/1.55 var(--ui-font);
	}
	.card-text:focus {
		color: var(--text-primary);
	}
	.card-cast {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: 12px;
		list-style: none;
	}
	.card-cast li {
		padding: 2px 10px;
		border-radius: 20px;
		background: var(--accent-muted);
		color: var(--text-secondary);
		font-size: 12px;
		line-height: 1.6;
	}

	.details {
		display: flex;
		flex-direction: column;
		gap: 14px;
		margin-top: 16px;
		padding: 14px;
		border-radius: 10px;
		background: var(--surface-elevated);
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
	}
	.field > span {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 12px;
		font-weight: 600;
		color: var(--text-secondary);
	}
	.field-pair {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.field-input {
		width: 100%;
		min-height: 32px;
		padding: 6px 10px;
		border: 1px solid var(--border-medium);
		border-radius: var(--radius-sm);
		outline: none;
		resize: none;
		overflow: hidden;
		background: var(--surface-float);
		color: var(--text-primary);
		font: 400 13px/1.45 var(--ui-font);
	}
	.field-input:focus {
		border-color: var(--accent);
	}

	.card-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		margin-top: auto;
		padding-top: 14px;
	}
	.plan {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 4px 12px;
		min-width: 0;
		margin-left: -8px;
		padding: 4px 8px;
		border: none;
		border-radius: var(--radius-sm);
		background: none;
		color: var(--text-secondary);
		font: 400 12px var(--ui-font);
		text-align: left;
		cursor: pointer;
	}
	.plan span {
		display: inline-flex;
		align-items: center;
		gap: 5px;
	}
	.plan:hover {
		background: var(--accent-muted);
		color: var(--accent);
	}
	.skeleton .plan {
		color: var(--text-muted);
	}

	.add-scene {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 12px;
		min-height: 330px;
		border: 2px dashed var(--border-medium);
		border-radius: 14px;
		background: none;
		color: var(--text-muted);
		font: 600 14px var(--ui-font);
		cursor: pointer;
		transition:
			color var(--motion-base) ease,
			border-color var(--motion-base) ease;
	}
	.add-scene:hover {
		border-color: var(--accent);
		color: var(--accent);
	}

	/* ─── Compact: one line for each scene ─── */
	.compact.cards-grid {
		grid-template-columns: 1fr;
		gap: 6px;
	}
	.compact .group-name {
		margin: 14px 0 8px;
	}
	.compact .cell:not(.starts-group) .group-name {
		display: none;
	}
	.compact :global(.scene-card) {
		min-height: 0;
		flex-direction: row;
		align-items: center;
		border-radius: 10px;
	}
	.compact :global(.card-frame) {
		flex: 0 0 132px;
		aspect-ratio: auto;
		height: 50px;
		border-radius: 10px 0 0 10px;
	}
	.compact :global(.card-number) {
		top: 10px;
		font-size: 20px;
	}
	.compact :global(.card-body) {
		flex-direction: row;
		align-items: center;
		gap: 16px;
		min-width: 0;
		padding: 0 16px;
	}
	.compact :global(.card-heading) {
		flex: 1;
		flex-direction: row;
		align-items: baseline;
		gap: 12px;
		min-width: 0;
		margin: 0;
	}
	.compact :global(.card-heading-input) {
		flex: 1;
		margin: 0;
		padding: 6px 8px;
	}
	.compact :global(.card-place) {
		font-size: 16px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.compact :global(.card-when) {
		flex: 1 0 auto;
	}
	.compact :global(.card-text),
	.compact :global(.card-cast),
	.compact :global(.details),
	.compact :global(.plan) {
		display: none;
	}
	.compact :global(.card-footer) {
		display: none;
	}
	.compact :global(.card-actions) {
		position: static;
		order: 2;
		padding-right: 12px;
	}
	.compact :global(.card-actions button) {
		box-shadow: none;
	}
	.compact .add-scene {
		flex-direction: row;
		min-height: 50px;
		border-radius: 10px;
	}

	.drag-ghost {
		position: fixed;
		top: 0;
		left: 0;
		z-index: 1000;
		opacity: 0;
		pointer-events: none;
	}
	.drag-ghost.visible {
		opacity: 1;
	}
	.drag-ghost :global(.scene-card) {
		box-shadow: 0 20px 48px var(--shadow-heavy);
		rotate: 1.5deg;
	}
	.drag-ghost :global(.card-actions) {
		opacity: 0;
	}
</style>
