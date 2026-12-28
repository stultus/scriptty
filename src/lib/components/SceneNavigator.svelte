<script lang="ts">
	import { describePages, describeScenePages, nodeText, pagesForNode } from '$lib/screenplayLength';
	import Icon from './Icon.svelte';
	import SceneFrame from './illustrations/SceneFrame.svelte';
	import EmptyState from './EmptyState.svelte';
	import TimeGlyph from './TimeGlyph.svelte';
	import { describeScene, parseSceneMetas, type SceneMeta } from '$lib/sceneMeta';
	import { typeMalayalam } from '$lib/editor/input/typeMalayalam';
	import { untrack } from 'svelte';
	import { moveScene, moveStep } from '$lib/editor/moveScene';
	import { TextSelection } from 'prosemirror-state';
	import { documentStore } from '$lib/stores/documentStore.svelte';
	import { editorStore } from '$lib/stores/editorStore.svelte';
	import { screenplaySchema } from '$lib/editor/schema';

	// For series projects in IDE-explorer mode (#156), one SceneNavigator
	// can be rendered per *expanded* episode — including episodes that
	// aren't currently active. Pass the episode's index via this prop and
	// the navigator reads its content directly. Omit the prop and it
	// behaves as before, reading the active episode (or top-level film
	// content). Add-scene and drag-reorder are disabled for non-active
	// episodes (they need editorStore.view); click-to-jump still works
	// and triggers an episode switch.
	let { episodeIndex }: { episodeIndex?: number } = $props();

	let isActiveEpisode = $derived(
		episodeIndex === undefined || episodeIndex === documentStore.activeEpisodeIndex
	);

	// Scene heading extracted from ProseMirror JSON content
	interface SceneEntry {
		number: number;
		text: string;
		// Index of this scene_heading in the top-level content array
		index: number;
		meta: SceneMeta;
		/** Estimated length in pages */
		pages: number;
	}

	// Drag state — managed via mousedown/mousemove/mouseup on the drag handle
	let dragFromScene = $state<number | null>(null);
	let dropTargetScene = $state<number | null>(null);
	let listEl = $state<HTMLUListElement | null>(null);

	// ─── Keyboard navigation (#139) ─────────────────────────────────────
	// Roving tabindex over the scene items: only one .scene-item button is
	// Tab-reachable at a time. ArrowUp/Down move focus by one row,
	// Home/End jump to first/last. Enter activates (the button's own
	// click handler).
	//
	// `focusedSceneIdx === -1` means the writer hasn't started keyboarding
	// yet — we fall back to the editor's currentSceneIndex (or 0) so Tab
	// into the list lands on the active scene by default.
	let focusedSceneIdx = $state(-1);

	function handleListKey(event: KeyboardEvent) {
		const total = visible.length;
		if (total === 0) return;
		// Alt with an arrow moves the scene itself. Focus stays on it.
		const step = moveStep(event);
		if (step && isActiveEpisode && !finding) {
			event.preventDefault();
			const from = visible[effectiveFocused].order;
			if (moveScene(from, from + step)) focusedSceneIdx = from + step;
			return;
		}
		switch (event.key) {
			case 'ArrowDown':
				event.preventDefault();
				focusedSceneIdx = Math.min(total - 1, effectiveFocused + 1);
				break;
			case 'ArrowUp':
				event.preventDefault();
				focusedSceneIdx = Math.max(0, effectiveFocused - 1);
				break;
			case 'Home':
				event.preventDefault();
				focusedSceneIdx = 0;
				break;
			case 'End':
				event.preventDefault();
				focusedSceneIdx = total - 1;
				break;
			case 'Escape':
				event.preventDefault();
				editorStore.view?.focus();
				break;
		}
	}

	// After focusedSceneIdx changes, move DOM focus to the corresponding
	// .scene-item button — but only if focus is already inside the list
	// (so we don't steal focus from elsewhere when the editor's active
	// scene changes).
	$effect(() => {
		if (focusedSceneIdx < 0) return;
		const active = document.activeElement;
		const insideList = !!(active && listEl?.contains(active));
		if (!insideList) return;
		const items = listEl?.querySelectorAll<HTMLButtonElement>('.scene-item');
		items?.[focusedSceneIdx]?.focus();
	});

	// Reset focusedSceneIdx if the scenes list shrinks past the focused
	// index (e.g. scene deleted in the editor).
	$effect(() => {
		if (focusedSceneIdx >= visible.length) {
			focusedSceneIdx = visible.length > 0 ? visible.length - 1 : -1;
		}
	});

	// Extract scene headings from the ProseMirror JSON document.
	// Reads the *active* content — top-level for films, active episode for series —
	// so this component works for both project shapes without branching.
	//
	// Perf: We track ONLY `contentVersionDebounced` (#98). The actual content
	// is read inside `untrack()` so we don't subscribe to per-keystroke
	// mutations of `activeContent` — the navigator catches up ~200ms after the
	// last edit, which is invisible to the user but skips ~90% of the
	// recompute storm during active typing on a long screenplay.
	let scenes = $derived.by(() => {
		const _v = documentStore.contentVersionDebounced;
		return untrack(() => computeScenes());
	});

	// ─── Find a scene ───────────────────────────────────────────────────
	// Only offered once the list is too long to take in at a glance.
	const FIND_FROM = 9;
	let query = $state('');
	let canFind = $derived(scenes.length >= FIND_FROM);
	let finding = $derived(canFind && query.trim() !== '');
	/** The rows on screen, each with its 0-based place in the script. */
	let visible = $derived.by(() => {
		const all = scenes.map((scene, order) => ({ scene, order }));
		if (!finding) return all;
		const wanted = query.normalize('NFC').trim().toLowerCase();
		return all.filter(
			({ scene }) =>
				String(scene.number) === wanted ||
				scene.text.normalize('NFC').toLowerCase().includes(wanted)
		);
	});
	let effectiveFocused = $derived(
		focusedSceneIdx >= 0
			? focusedSceneIdx
			: Math.max(
					0,
					visible.findIndex((v) => v.order === editorStore.currentSceneIndex)
				)
	);

	let totalPages = $derived(scenes.reduce((sum, scene) => sum + scene.pages, 0));

	// Keep the scene being written in sight. Only the list moves, never focus.
	let scrollEl = $state<HTMLDivElement | null>(null);
	$effect(() => {
		const order = editorStore.currentSceneIndex;
		if (!isActiveEpisode || order < 0 || !scrollEl || !listEl) return;
		const row = listEl.querySelector<HTMLElement>(`[data-order="${order}"]`);
		if (!row) return;
		const view = scrollEl.getBoundingClientRect();
		const at = row.getBoundingClientRect();
		const top = listEl.getBoundingClientRect().top - view.top + scrollEl.scrollTop;
		const headerHeight = Math.min(top, 110);
		if (at.top < view.top + headerHeight) {
			scrollEl.scrollTop -= view.top + headerHeight - at.top;
		} else if (at.bottom > view.bottom) {
			scrollEl.scrollTop += at.bottom - view.bottom + 8;
		}
	});

	function computeScenes(): SceneEntry[] {
		const doc = documentStore.document;
		if (!doc) return [];

		// When `episodeIndex` is set we're rendering a non-active episode's
		// scene list; pull content + scene_number_start from that episode
		// directly. Falls back to the active accessors otherwise.
		let rawContent: unknown;
		let startNum: number;
		if (episodeIndex !== undefined) {
			const ep = doc.series?.episodes?.[episodeIndex];
			rawContent = ep?.content ?? null;
			startNum = ep?.settings?.scene_number_start ?? 1;
		} else {
			rawContent = documentStore.activeContent;
			startNum = documentStore.activeSettings?.scene_number_start ?? 1;
		}
		if (!rawContent) return [];

		const content = rawContent as {
			type?: string;
			content?: Array<{ type?: string; content?: Array<{ text?: string }> }>;
		};
		if (!content.content) return [];

		const entries: Omit<SceneEntry, 'meta'>[] = [];
		let sceneNumber = startNum - 1;

		let currentEntry: Omit<SceneEntry, 'meta'> | null = null;
		let currentPages = 0;
		const font = documentStore.currentFont;

		const finalize = () => {
			if (currentEntry) {
				currentEntry.pages = currentPages;
			}
		};

		content.content.forEach((node, index) => {
			if (node.type === 'scene_heading') {
				finalize();
				sceneNumber++;
				const text = nodeText(node);
				currentEntry = {
					number: sceneNumber,
					text,
					index,
					pages: 0.1
				};
				entries.push(currentEntry);
				currentPages = pagesForNode(node, font);
			} else if (currentEntry) {
				currentPages += pagesForNode(node, font);
			}
		});
		finalize();

		const metas = parseSceneMetas(entries.map((entry) => entry.text));
		return entries.map((entry, i) => ({ ...entry, meta: metas[i] }));
	}

	// Add a blank scene heading at the end of the document and focus it.
	// Mirrors the Cards view's "Add Scene" behavior so both entry points
	// stay in sync. Only the active episode's navigator can add scenes —
	// editorStore.view points at the active episode's content. (#156)
	function addScene() {
		if (!isActiveEpisode) return;
		const view = editorStore.view;
		if (!view) return;

		const doc = view.state.doc;
		const endPos = doc.content.size;
		const newHeading = screenplaySchema.node('scene_heading');
		const tr = view.state.tr.insert(endPos, newHeading);
		// Place cursor inside the new heading so the user can start typing
		// immediately (endPos + 1 lands inside the newly inserted node).
		tr.setSelection(TextSelection.create(tr.doc, endPos + 1));
		tr.scrollIntoView();
		view.dispatch(tr);
		documentStore.setContent(view.state.doc.toJSON());
		documentStore.markDirty();
		view.focus();
	}

	// Navigate to a scene heading in the editor. For non-active episodes,
	// switch active first so the editor renders the right content, then
	// poll for the new view and apply the scroll. (#156)
	function scrollToScene(sceneIndex: number) {
		if (episodeIndex !== undefined && episodeIndex !== documentStore.activeEpisodeIndex) {
			documentStore.setActiveEpisode(episodeIndex);
			// Wait for the editor to remount on the new episode's content.
			// rAF loop with a short ceiling — usually resolves within 1–2
			// frames; if anything's wrong we don't want to spin forever.
			const start = performance.now();
			const tick = () => {
				if (editorStore.view && documentStore.activeEpisodeIndex === episodeIndex) {
					doScrollToScene(sceneIndex);
					return;
				}
				if (performance.now() - start > 1000) return;
				requestAnimationFrame(tick);
			};
			requestAnimationFrame(tick);
			return;
		}
		doScrollToScene(sceneIndex);
	}

	function doScrollToScene(sceneIndex: number) {
		const view = editorStore.view;
		if (!view) return;

		// Find the document position for cursor placement
		let targetPos = -1;
		const doc = view.state.doc;
		doc.forEach((_node, offset, index) => {
			if (index === sceneIndex) {
				targetPos = offset + 1;
			}
		});

		if (targetPos === -1) return;

		// Set the cursor on the target scene heading — do NOT call
		// scrollIntoView() on the transaction so it doesn't fight
		// with our manual scroll below.
		const tr = view.state.tr.setSelection(TextSelection.create(view.state.doc, targetPos));
		view.dispatch(tr);
		view.focus();

		// Defer the scroll to the next frame so the DOM has settled
		// after the dispatch. Without this, getBoundingClientRect()
		// can return stale positions, causing the scroll to land wrong
		// or not fire at all on rapid clicks.
		requestAnimationFrame(() => {
			// Find the scene heading DOM elements after DOM has updated
			const headings = view.dom.querySelectorAll('.scene-heading');

			// Map the document node index to scene heading index
			let sceneCount = -1;
			let targetHeadingIndex = -1;
			view.state.doc.forEach((node, _offset, index) => {
				if (node.type.name === 'scene_heading') {
					sceneCount++;
					if (index === sceneIndex) {
						targetHeadingIndex = sceneCount;
					}
				}
			});

			const sceneEl = targetHeadingIndex >= 0 ? headings[targetHeadingIndex] : null;
			const scrollContainer =
				view.dom.closest('.editor-scroll') ?? view.dom.parentElement?.parentElement;

			if (scrollContainer && sceneEl) {
				const sceneRect = sceneEl.getBoundingClientRect();
				const containerRect = scrollContainer.getBoundingClientRect();
				const targetScroll = scrollContainer.scrollTop + (sceneRect.top - containerRect.top) - 20;
				scrollContainer.scrollTo({ top: Math.max(0, targetScroll), behavior: 'instant' });
			}
		});
	}

	// --- Custom drag via mouse events ---
	// HTML5 Drag and Drop doesn't work reliably in Tauri's WebKit WebView,
	// so we implement dragging with mousedown/mousemove/mouseup instead.

	/**
	 * Given a Y coordinate, determine which scene the cursor is over
	 * by checking the bounding rects of .scene-li elements.
	 */
	function sceneNumberAtY(clientY: number): number | null {
		if (!listEl) return null;
		const items = listEl.querySelectorAll('.scene-li');
		for (let i = 0; i < items.length; i++) {
			const rect = items[i].getBoundingClientRect();
			if (clientY >= rect.top && clientY <= rect.bottom) {
				return i + 1; // scene numbers are 1-based
			}
		}
		return null;
	}

	function handleMouseMove(event: MouseEvent) {
		if (dragFromScene === null) return;
		event.preventDefault();
		const target = sceneNumberAtY(event.clientY);
		if (target !== null && target !== dragFromScene) {
			dropTargetScene = target;
		} else {
			dropTargetScene = null;
		}
	}

	function handleMouseUp(_event: MouseEvent) {
		if (dragFromScene === null) return;

		const from = dragFromScene;
		const to = dropTargetScene;

		// Reset state
		dragFromScene = null;
		dropTargetScene = null;

		// Remove listeners
		window.removeEventListener('mousemove', handleMouseMove);
		window.removeEventListener('mouseup', handleMouseUp);

		if (to !== null && from !== to) {
			reorderScene(from, to);
		}
	}

	function startDrag(event: MouseEvent, sceneNumber: number) {
		event.preventDefault();
		dragFromScene = sceneNumber;

		// Attach window-level listeners so dragging works even if cursor
		// leaves the list area — cleanup happens in mouseup.
		window.addEventListener('mousemove', handleMouseMove);
		window.addEventListener('mouseup', handleMouseUp);
	}

	/** Move a dragged scene and carry on writing at its heading. Counts from 1. */
	function reorderScene(fromNumber: number, toNumber: number) {
		if (!moveScene(fromNumber - 1, toNumber - 1)) return;
		const heading = computeScenes()[toNumber - 1];
		if (heading) doScrollToScene(heading.index);
	}
</script>

<div class="navigator-content" bind:this={scrollEl}>
	<header class="nav-header">
		<div class="nav-title-row">
			<div>
				<h2 class="nav-title">Scenes</h2>
				{#if scenes.length > 0}
					<p class="nav-facts">
						{scenes.length}
						{scenes.length === 1 ? 'scene' : 'scenes'}, {describePages(totalPages)}
					</p>
				{/if}
			</div>
			{#if scenes.length > 0 && isActiveEpisode}
				<button
					class="nav-add"
					onclick={addScene}
					title="Add a new scene at the end"
					aria-label="Add scene"><Icon name="plus" /></button
				>
			{/if}
		</div>
		{#if canFind}
			<label class="find">
				<Icon name="search" size={14} />
				<input
					type="text"
					placeholder="Find a scene"
					aria-label="Find a scene"
					bind:value={query}
					onkeydown={(e) => {
						if (e.key === 'Escape' && query) {
							e.stopPropagation();
							query = '';
						} else typeMalayalam(e);
					}}
				/>
				{#if query}
					<button type="button" aria-label="Clear" onclick={() => (query = '')}
						><Icon name="close" size={12} /></button
					>
				{/if}
			</label>
		{/if}
	</header>

	{#if scenes.length === 0}
		<EmptyState
			art="pages"
			title="No scenes yet"
			action={isActiveEpisode ? 'Add a scene' : undefined}
			onAction={addScene}
		>
			Every scene starts with a heading that says where and when, such as INT. ചായക്കട - NIGHT.
		</EmptyState>
	{:else if visible.length === 0}
		<p class="no-match">No scene heading contains “{query.trim()}”.</p>
	{:else}
		<ul
			class="scene-list"
			bind:this={listEl}
			onkeydown={handleListKey}
			role="listbox"
			aria-label={episodeIndex === undefined ? 'Scenes' : `Scenes in episode ${episodeIndex + 1}`}
		>
			{#each visible as { scene, order }, row (order)}
				{@const isActive = isActiveEpisode && order === editorStore.currentSceneIndex}
				<li
					class="scene-li"
					class:active={isActive}
					class:drop-above={dropTargetScene === order + 1 &&
						dragFromScene !== null &&
						dragFromScene > order + 1}
					class:drop-below={dropTargetScene === order + 1 &&
						dragFromScene !== null &&
						dragFromScene < order + 1}
					class:dragging={dragFromScene === order + 1}
					data-order={order}
				>
					{#if isActiveEpisode && !finding}
						<!-- Dragging works on the scene's place in the script (1 for the
						     first), not its printed number, which can start anywhere.
						     Off while searching, when rows are missing in between, and in
						     episodes that are not open in the editor. (#156) -->
						<span
							class="drag-handle"
							onmousedown={(e: MouseEvent) => startDrag(e, order + 1)}
							role="button"
							tabindex="-1"
							title="Drag to reorder, or press Alt with an arrow key"
							aria-label="Drag to reorder scene {scene.number}"
						>
							<svg width="8" height="14" viewBox="0 0 8 14" fill="currentColor" aria-hidden="true">
								<path
									d="M1 3a1 1 0 1 0 2 0a1 1 0 1 0-2 0M5 3a1 1 0 1 0 2 0a1 1 0 1 0-2 0M1 7a1 1 0 1 0 2 0a1 1 0 1 0-2 0M5 7a1 1 0 1 0 2 0a1 1 0 1 0-2 0M1 11a1 1 0 1 0 2 0a1 1 0 1 0-2 0M5 11a1 1 0 1 0 2 0a1 1 0 1 0-2 0"
								/>
							</svg>
						</span>
					{/if}
					<button
						class="scene-item"
						role="option"
						tabindex={row === effectiveFocused ? 0 : -1}
						aria-keyshortcuts={isActiveEpisode && !finding
							? 'Alt+ArrowUp Alt+ArrowDown'
							: undefined}
						aria-selected={isActive}
						aria-posinset={row + 1}
						aria-setsize={visible.length}
						onclick={() => scrollToScene(scene.index)}
						onfocus={() => {
							focusedSceneIdx = row;
						}}
						title="Scene {scene.number}: {scene.text.toUpperCase() ||
							'no heading yet'}, {describeScenePages(scene.pages)}"
					>
						<span class="scene-number">{scene.number}</span>
						<span class="scene-thumb"><SceneFrame meta={scene.meta} small /></span>
						<span class="scene-words">
							<span class="scene-text">{scene.meta.place.toUpperCase() || 'Untitled scene'}</span>
							<span class="scene-when">{describeScene(scene.meta) || 'No setting or time yet'}</span
							>
						</span>
						<span class="scene-time"
							><TimeGlyph moment={scene.meta.moment} light={scene.meta.light} /></span
						>
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.navigator-content {
		display: flex;
		flex-direction: column;
		height: 100%;
		overflow-y: auto;
		background: var(--surface-base);
	}

	.nav-header {
		position: sticky;
		top: 0;
		z-index: 2;
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 20px 16px 12px 20px;
		background: var(--surface-base);
	}
	.nav-title-row {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
	}
	.nav-title {
		font-family: var(--display-font);
		font-size: 20px;
		font-weight: 700;
		line-height: 1.3;
		color: var(--text-primary);
	}
	.nav-facts {
		font-size: 12px;
		color: var(--text-muted);
	}
	.nav-add {
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border: none;
		border-radius: var(--radius);
		background: var(--accent-muted);
		color: var(--accent);
		cursor: pointer;
	}
	.nav-add:hover {
		background: var(--accent);
		color: var(--text-on-accent);
	}
	.find {
		display: flex;
		align-items: center;
		gap: 8px;
		height: 32px;
		padding: 0 10px;
		border-radius: var(--radius);
		background: var(--surface-hover);
		color: var(--text-muted);
	}
	.find:focus-within {
		box-shadow: 0 0 0 2px var(--accent);
	}
	.find input {
		flex: 1;
		min-width: 0;
		border: none;
		outline: none;
		background: none;
		color: var(--text-primary);
		font: 400 13px var(--ui-font);
	}
	.find button {
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border: none;
		border-radius: 50%;
		background: none;
		color: inherit;
		cursor: pointer;
	}
	.find button:hover {
		color: var(--text-primary);
	}
	.no-match {
		padding: 16px 20px;
		font-size: 13px;
		color: var(--text-muted);
	}

	/* ─── Scenes ─── */
	.scene-list {
		display: flex;
		flex-direction: column;
		gap: 2px;
		margin: 0;
		padding: 2px 8px 20px;
		list-style: none;
	}
	.scene-li {
		position: relative;
	}
	.scene-li.dragging {
		opacity: 0.4;
	}
	.scene-li.drop-above::before,
	.scene-li.drop-below::after {
		content: '';
		position: absolute;
		left: 8px;
		right: 8px;
		z-index: 1;
		height: 2px;
		border-radius: 1px;
		background: var(--accent);
	}
	.scene-li.drop-above::before {
		top: -2px;
	}
	.scene-li.drop-below::after {
		bottom: -2px;
	}

	/* Takes the place of the scene number while the pointer is on the row */
	.drag-handle {
		position: absolute;
		inset: 0 auto 0 0;
		z-index: 1;
		display: grid;
		place-items: center;
		width: 34px;
		color: var(--text-secondary);
		opacity: 0;
		cursor: grab;
		user-select: none;
	}
	.drag-handle:active {
		cursor: grabbing;
	}
	.scene-li:hover .drag-handle {
		opacity: 1;
	}
	.scene-li:hover .drag-handle + .scene-item .scene-number {
		visibility: hidden;
	}

	.scene-item {
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		padding: 6px 10px 6px 4px;
		border: none;
		border-radius: 10px;
		background: none;
		color: var(--text-secondary);
		font-family: var(--ui-font);
		text-align: left;
		cursor: pointer;
	}
	.scene-item:hover {
		background: var(--surface-hover);
	}
	.scene-item:focus-visible {
		outline: none;
		box-shadow: inset 0 0 0 2px var(--accent);
	}
	.scene-li.active .scene-item {
		background: var(--surface-float);
		box-shadow: 0 1px 4px var(--shadow-soft);
	}
	.scene-li.active .scene-item:focus-visible {
		box-shadow: inset 0 0 0 2px var(--accent);
	}
	.scene-number {
		flex: 0 0 26px;
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		text-align: right;
		color: var(--text-muted);
	}
	.scene-li.active .scene-number {
		font-weight: 700;
		color: var(--accent);
	}
	.scene-thumb {
		flex: 0 0 52px;
		height: 36px;
		overflow: hidden;
		border-radius: 7px;
	}
	.scene-li.active .scene-thumb {
		box-shadow: 0 0 0 2px var(--accent);
	}
	.scene-words {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}
	.scene-time {
		flex: 0 0 16px;
	}
	.scene-text {
		overflow: hidden;
		font-family: var(--display-font);
		font-size: 14px;
		line-height: 1.45;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--text-primary);
	}
	.scene-li.active .scene-text {
		font-weight: 700;
	}
	.scene-when {
		overflow: hidden;
		font-size: 12px;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--text-muted);
	}
</style>
