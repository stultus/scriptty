<script lang="ts">
	import Icon from './Icon.svelte';
	import { documentStore } from '$lib/stores/documentStore.svelte';
	import EmptyState from './EmptyState.svelte';
	import { moveStep } from '$lib/editor/moveScene';
	import { duration } from '$lib/motion';
	import { editorStore } from '$lib/stores/editorStore.svelte';
	import { typeMalayalam } from '$lib/editor/input/typeMalayalam';
	import SceneNavigator from './SceneNavigator.svelte';
	import { tick } from 'svelte';
	import { slide } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';

	let expanded = $state<Record<string, boolean>>({});
	let editingIndex = $state<number>(-1);
	let editingText = $state('');
	let editingSeries = $state(false);
	let seriesDraft = $state('');

	// ─── Per-project expansion persistence (#156) ──────────────────────
	// Keyed by current file path so each project's IDE-explorer state
	// is remembered across sessions (mirrors VSCode's per-workspace
	// explorer state). When the project changes (open another file),
	// load that file's state — clearing the previous project's state
	// from the in-memory map but leaving the localStorage entry alone.
	function expandedKey(): string | null {
		const p = documentStore.currentPath;
		return p ? `scriptty:expanded-episodes:${p}` : null;
	}

	$effect(() => {
		// Track the current path so reloads (open another project) trigger
		// a re-load of expansion state.
		const key = expandedKey();
		if (typeof localStorage === 'undefined') return;
		if (!key) {
			expanded = {};
			return;
		}
		try {
			const raw = localStorage.getItem(key);
			expanded = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
		} catch {
			expanded = {};
		}
	});

	// Persist on every change. Idempotent and cheap — the map is at
	// most ~12 entries for a typical series.
	$effect(() => {
		const key = expandedKey();
		if (!key || typeof localStorage === 'undefined') return;
		localStorage.setItem(key, JSON.stringify(expanded));
	});

	// ─── Drag-to-reorder (#144) ────────────────────────────────────────
	// HTML5 DnD is unreliable in Tauri's WebKit, so the same custom
	// mousedown/mousemove/mouseup pattern from SceneNavigator and
	// EpisodeCardsView. Tracks the source index and the current target
	// by hit-testing each .episode-row's bounding rect.
	let dragFromIndex = $state<number | null>(null);
	let dropTargetIndex = $state<number | null>(null);
	let listEl = $state<HTMLUListElement | null>(null);

	function rowIndexAtY(clientY: number): number | null {
		if (!listEl) return null;
		const rows = listEl.querySelectorAll<HTMLElement>('.episode-row');
		for (let i = 0; i < rows.length; i++) {
			const r = rows[i].getBoundingClientRect();
			if (clientY >= r.top && clientY <= r.bottom) return i;
		}
		return null;
	}

	function startDrag(event: MouseEvent, index: number) {
		event.preventDefault();
		dragFromIndex = index;
		dropTargetIndex = index;

		const onMove = (e: MouseEvent) => {
			const i = rowIndexAtY(e.clientY);
			if (i !== null) dropTargetIndex = i;
		};
		const onUp = () => {
			window.removeEventListener('mousemove', onMove);
			window.removeEventListener('mouseup', onUp);
			if (dragFromIndex !== null && dropTargetIndex !== null && dragFromIndex !== dropTargetIndex) {
				documentStore.reorderEpisode(dragFromIndex, dropTargetIndex);
			}
			dragFromIndex = null;
			dropTargetIndex = null;
		};
		window.addEventListener('mousemove', onMove);
		window.addEventListener('mouseup', onUp);
	}

	// Episode list is a reactive snapshot of the series' episodes array.
	let episodes = $derived(documentStore.document?.series?.episodes ?? []);
	let seriesTitle = $derived(documentStore.document?.series?.title ?? '');

	/** Bilingual titles use a " / " separator (e.g. "പഴയ മുറിവുകൾ /
	 *  Old Wounds"). Splitting them lets us render the two halves on
	 *  separate lines so neither one is the truncation casualty. (#148) */
	function splitBilingualTitle(title: string): { primary: string; secondary: string } {
		const idx = title.indexOf(' / ');
		if (idx > 0) {
			return {
				primary: title.slice(0, idx).trim(),
				secondary: title.slice(idx + 3).trim()
			};
		}
		return { primary: title, secondary: '' };
	}

	// First-activation auto-expand: when the writer activates an episode
	// that has never had an explicit expansion state, default it to open
	// so they see the scenes inside. Subsequent manual collapses are
	// honored — `undefined` means "never decided"; `false` means
	// "explicitly collapsed". (#156)
	$effect(() => {
		const active = documentStore.activeEpisode;
		if (active && expanded[active.id] === undefined) {
			expanded[active.id] = true;
		}
	});

	/** Arrow keys on an episode: up and down go through the list, left and right
	 *  close and open it, and Alt with up or down moves it. */
	async function handleEpisodeKey(event: KeyboardEvent, index: number) {
		const step = moveStep(event);
		let to = index;
		if (step && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
			to = index + step;
			if (to < 0 || to >= episodes.length) return;
			documentStore.reorderEpisode(index, to);
		} else if (event.altKey || event.metaKey || event.ctrlKey) return;
		else if (event.key === 'ArrowDown') to = Math.min(episodes.length - 1, index + 1);
		else if (event.key === 'ArrowUp') to = Math.max(0, index - 1);
		else if (event.key === 'Home') to = 0;
		else if (event.key === 'End') to = episodes.length - 1;
		else if (event.key === 'ArrowRight') expanded[episodes[index].id] = true;
		else if (event.key === 'ArrowLeft') expanded[episodes[index].id] = false;
		else if (event.key === 'F2') beginRename(index, episodes[index].title);
		else if (event.key === 'Escape') editorStore.view?.focus();
		else return;
		event.preventDefault();
		if (to === index) return;
		await tick();
		listEl?.querySelectorAll<HTMLElement>('.episode-label')[to]?.focus();
	}

	async function focusEpisode(index: number) {
		await tick();
		listEl?.querySelectorAll<HTMLElement>('.episode-label')[index]?.focus();
	}

	function toggleExpanded(id: string) {
		expanded[id] = !expanded[id];
	}

	function activate(index: number) {
		// Activation no longer force-expands. The first-activation effect
		// above seeds the expansion if the writer's never made a choice;
		// afterward, expansion is decoupled from activation. (#156)
		documentStore.setActiveEpisode(index);
	}

	async function addEpisode() {
		await documentStore.addEpisode('');
	}

	function beginRename(index: number, currentTitle: string) {
		editingIndex = index;
		editingText = currentTitle;
	}

	function commitRename() {
		if (editingIndex >= 0) {
			documentStore.renameEpisode(editingIndex, editingText.trim());
		}
		editingIndex = -1;
		editingText = '';
	}

	function cancelRename() {
		editingIndex = -1;
		editingText = '';
	}

	function handleRenameKeydown(event: KeyboardEvent) {
		const index = editingIndex;
		if (event.key === 'Enter') {
			event.preventDefault();
			commitRename();
			focusEpisode(index);
		} else if (event.key === 'Escape') {
			event.preventDefault();
			cancelRename();
			focusEpisode(index);
		}
	}

	function removeEpisode(index: number) {
		if (episodes.length <= 1) return;
		const ep = episodes[index];
		const label = ep.title.trim() ? `"${ep.title}"` : `Episode ${ep.number}`;
		if (!confirm(`Delete ${label}? This cannot be undone.`)) return;
		documentStore.removeEpisode(index);
	}

	function beginSeriesRename() {
		seriesDraft = seriesTitle;
		editingSeries = true;
	}

	function commitSeriesRename() {
		// Escape has already closed the box; closing it also takes its focus
		if (!editingSeries) return;
		const trimmed = seriesDraft.trim() || 'Untitled Series';
		documentStore.renameSeries(trimmed);
		editingSeries = false;
	}

	function cancelSeriesRename() {
		editingSeries = false;
		seriesDraft = '';
	}

	function handleSeriesKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter') {
			event.preventDefault();
			commitSeriesRename();
		} else if (event.key === 'Escape') {
			event.preventDefault();
			cancelSeriesRename();
		}
	}
</script>

<div class="series-panel">
	<header class="series-header">
		<div class="series-header-text">
			{#if editingSeries}
				<!-- svelte-ignore a11y_autofocus -->
				<input
					class="series-title-input"
					bind:value={seriesDraft}
					onblur={commitSeriesRename}
					onkeydown={(e) => {
						typeMalayalam(e);
						handleSeriesKeydown(e);
					}}
					aria-label="Series name"
					autofocus
				/>
			{:else}
				<button
					class="series-title"
					onclick={beginSeriesRename}
					title="Click to rename series"
					aria-label="Rename series"
				>
					<span class="series-title-text">{seriesTitle || 'Untitled Series'}</span>
					<svg
						class="series-rename-glyph"
						width="11"
						height="11"
						viewBox="0 0 16 16"
						fill="none"
						stroke="currentColor"
						stroke-width="1.6"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<path d="M12 2 L14 4 L5 13 L2 14 L3 11 Z" />
					</svg>
				</button>
			{/if}
			<span class="series-count"
				>{episodes.length} {episodes.length === 1 ? 'episode' : 'episodes'}</span
			>
		</div>
		<button class="icon-btn" onclick={addEpisode} title="Add episode" aria-label="Add episode"
			><Icon name="plus" /></button
		>
	</header>

	<ul class="episode-list" bind:this={listEl}>
		{#each episodes as ep, index (ep.id)}
			{@const isActive = index === documentStore.activeEpisodeIndex}
			{@const isOpen = expanded[ep.id] ?? false}
			<li
				class="episode-li"
				class:active={isActive}
				class:dragging={dragFromIndex === index}
				class:drop-above={dropTargetIndex === index &&
					dragFromIndex !== null &&
					dragFromIndex > index}
				class:drop-below={dropTargetIndex === index &&
					dragFromIndex !== null &&
					dragFromIndex < index}
			>
				<div class="episode-row">
					<span
						class="drag-handle"
						onmousedown={(e: MouseEvent) => startDrag(e, index)}
						role="button"
						tabindex="-1"
						aria-label={`Drag to reorder Episode ${ep.number}`}
						title="Drag to reorder, or press Alt with an arrow key"
					>
						<svg width="8" height="14" viewBox="0 0 8 14" fill="currentColor" aria-hidden="true">
							<circle cx="2" cy="3" r="1" />
							<circle cx="6" cy="3" r="1" />
							<circle cx="2" cy="7" r="1" />
							<circle cx="6" cy="7" r="1" />
							<circle cx="2" cy="11" r="1" />
							<circle cx="6" cy="11" r="1" />
						</svg>
					</span>
					<button
						class="disclosure"
						onclick={() => toggleExpanded(ep.id)}
						aria-expanded={isOpen}
						aria-label="Scenes in episode {ep.number}"
					>
						<svg
							width="10"
							height="10"
							viewBox="0 0 10 10"
							fill="currentColor"
							style:transform={isOpen ? 'rotate(90deg)' : 'rotate(0deg)'}
						>
							<path d="M3 2 L7 5 L3 8 Z" />
						</svg>
					</button>
					{#if editingIndex === index}
						<!-- svelte-ignore a11y_autofocus -->
						<input
							class="episode-title-input"
							bind:value={editingText}
							onblur={commitRename}
							onkeydown={(e) => {
								typeMalayalam(e);
								handleRenameKeydown(e);
							}}
							aria-label="Episode name"
							autofocus
						/>
					{:else}
						{@const halves = splitBilingualTitle(ep.title)}
						<button
							class="episode-label"
							class:bilingual={halves.secondary !== ''}
							onclick={() => activate(index)}
							ondblclick={() => beginRename(index, ep.title)}
							onkeydown={(e) => handleEpisodeKey(e, index)}
							tabindex={isActive ? 0 : -1}
							aria-current={isActive ? 'true' : undefined}
							aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown F2"
							title={ep.title ? `Episode ${ep.number}: ${ep.title}` : `Episode ${ep.number}`}
						>
							<span class="episode-number">{ep.number}</span>
							{#if halves.secondary}
								<span class="episode-title-stack">
									<span class="episode-title primary">{halves.primary}</span>
									<span class="episode-title secondary">{halves.secondary}</span>
								</span>
							{:else}
								<span class="episode-title">{ep.title || 'Untitled'}</span>
							{/if}
						</button>
						<div class="episode-actions">
							<button
								class="tiny-btn"
								onclick={() => beginRename(index, ep.title)}
								title="Rename"
								aria-label={`Rename Episode ${ep.number}`}
							>
								<svg
									width="10"
									height="10"
									viewBox="0 0 16 16"
									fill="none"
									stroke="currentColor"
									stroke-width="1.8"
									stroke-linecap="round"
									stroke-linejoin="round"
								>
									<path d="M12 2 L14 4 L5 13 L2 14 L3 11 Z" />
								</svg>
							</button>
							<button
								class="tiny-btn danger"
								onclick={() => removeEpisode(index)}
								disabled={episodes.length <= 1}
								title={episodes.length <= 1 ? 'Cannot delete the last episode' : 'Delete episode'}
								aria-label={`Delete Episode ${ep.number}`}
							>
								<svg
									width="10"
									height="10"
									viewBox="0 0 16 16"
									fill="none"
									stroke="currentColor"
									stroke-width="1.8"
									stroke-linecap="round"
									stroke-linejoin="round"
								>
									<path d="M3 4 L13 4 M6 4 V2 H10 V4 M5 4 L6 14 H10 L11 4" />
								</svg>
							</button>
						</div>
					{/if}
				</div>

				{#if isOpen}
					<!-- Multi-expand IDE explorer (#156): every expanded episode
               renders its own scene tree, even when not active. The
               active episode's tree shows its current-scene highlight;
               other expanded trees show no active row (the cursor
               isn't in them). -->
					<div
						class="episode-scenes"
						class:non-active={!isActive}
						transition:slide={{ duration: duration(180), easing: cubicOut }}
					>
						<SceneNavigator episodeIndex={index} />
					</div>
				{/if}
			</li>
		{/each}
	</ul>
	{#if episodes.length === 1}
		<EmptyState
			art="reel"
			title="One episode so far"
			action="Add an episode"
			onAction={addEpisode}
			width={150}
		>
			Each episode is a script of its own, and all of them stay in this one file.
		</EmptyState>
	{/if}
</div>

<style>
	.series-panel {
		display: flex;
		flex-direction: column;
		height: 100%;
		font-family: var(--ui-font);
	}

	.series-header {
		position: sticky;
		top: 0;
		z-index: 2;
		display: flex;
		align-items: flex-start;
		gap: 8px;
		padding: 18px 16px 12px 20px;
	}

	.series-header-text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	/* Title is interactive — click to rename. Hover reveals a small
     pencil glyph so the rename affordance is discoverable. */
	.series-title {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		max-width: 100%;
		padding: 2px 6px 2px 4px;
		margin-left: -4px;
		background: transparent;
		border: 1px solid transparent;
		border-radius: var(--radius-sm);
		font-family: var(--display-font);
		font-size: 20px;
		font-weight: 700;
		color: var(--text-primary);
		text-align: left;
		cursor: pointer;
		transition: background var(--motion-fast) ease;
	}

	.series-title-text {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.series-rename-glyph {
		color: var(--text-muted);
		opacity: 0;
		transition: opacity var(--motion-fast) ease;
		flex-shrink: 0;
	}

	.series-title:hover {
		background: var(--surface-hover);
	}

	.series-title:hover .series-rename-glyph {
		opacity: 1;
	}

	.series-title-input {
		width: 100%;
		padding: 2px 6px;
		height: 32px;
		background: var(--surface-float);
		border: 1px solid var(--accent);
		border-radius: var(--radius-sm);
		font-size: 18px;
		font-weight: 700;
		color: var(--text-primary);
		font-family: inherit;
		outline: none;
	}

	/* Episode count pill — same shape and tone as SceneNavigator's
     scenes count and the Statistics rail counts. */
	.series-count {
		font-size: 12px;
		color: var(--text-muted);
	}

	.icon-btn {
		flex-shrink: 0;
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

	.icon-btn:hover {
		background: var(--accent);
		color: var(--text-on-accent);
	}

	.episode-list {
		list-style: none;
		margin: 0;
		padding: 8px 6px 12px;
		overflow-y: auto;
	}

	.episode-li {
		position: relative;
		margin-bottom: 1px;
	}

	.episode-li + .episode-li:not(.active) > .episode-row {
		margin-top: 2px;
	}

	.episode-li.dragging {
		opacity: 0.45;
	}

	/* Drop indicators — accent line above or below the target row.
     Mirrors the SceneNavigator pattern (#144) so the two reorder
     gestures look the same. */
	.episode-li.drop-above::before {
		content: '';
		position: absolute;
		top: -1px;
		left: 22px;
		right: 6px;
		height: 2px;
		background: var(--accent);
		border-radius: 1px;
		z-index: 1;
		pointer-events: none;
	}

	.episode-li.drop-below::after {
		content: '';
		position: absolute;
		bottom: -1px;
		left: 22px;
		right: 6px;
		height: 2px;
		background: var(--accent);
		border-radius: 1px;
		z-index: 1;
		pointer-events: none;
	}

	.episode-row {
		display: flex;
		align-items: center;
		gap: 2px;
		padding: 5px 6px 5px 2px;
		border-radius: 10px;
	}

	.episode-li.active .episode-row {
		font-weight: 700;
	}

	.episode-li:not(.active) .episode-row:hover {
		background: var(--surface-hover);
	}

	/* 6-dot drag handle on the left edge — matches SceneNavigator
     (#144). Subtler at rest, full opacity on hover. */
	.drag-handle {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 14px;
		flex-shrink: 0;
		color: var(--text-muted);
		cursor: grab;
		opacity: 0;
		transition: opacity var(--motion-fast) ease;
		user-select: none;
	}

	.drag-handle:active {
		cursor: grabbing;
	}

	.episode-row:hover .drag-handle,
	.episode-li.active .drag-handle {
		opacity: 0.6;
	}

	.drag-handle:hover {
		opacity: 1 !important;
		color: var(--text-secondary);
	}

	.disclosure {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 16px;
		height: 22px;
		background: transparent;
		border: none;
		color: var(--text-muted);
		cursor: pointer;
	}

	.disclosure svg {
		transition: transform var(--motion-fast) ease;
	}

	.episode-label {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
		gap: 10px;
		height: 26px;
		padding: 0 4px;
		background: transparent;
		border: none;
		border-radius: var(--radius-sm);
		color: var(--text-primary);
		font-family: var(--display-font);
		font-size: 14px;
		text-align: left;
		cursor: pointer;
		overflow: hidden;
	}

	.episode-label.bilingual {
		align-items: center;
		height: auto;
		min-height: 38px;
		padding: 4px;
	}

	/* Zero-padded Courier chip — same identifier system EpisodeCardsView
     uses (#145). Active episode's badge picks up the accent fill. */
	.episode-number {
		flex-shrink: 0;
		display: grid;
		place-items: center;
		min-width: 26px;
		height: 26px;
		padding: 0 6px;
		border-radius: 8px;
		background: var(--accent-muted);
		color: var(--text-secondary);
		font: 600 12px var(--ui-font);
		font-variant-numeric: tabular-nums;
	}

	.episode-li.active .episode-number {
		background: var(--accent);
		color: var(--text-on-accent);
	}

	.episode-title {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		flex: 1;
		min-width: 0;
	}

	.episode-title-stack {
		display: flex;
		flex-direction: column;
		gap: 1px;
		min-width: 0;
		flex: 1;
	}

	.episode-title.primary {
		font-weight: 600;
		line-height: 1.2;
	}

	.episode-title.secondary {
		font-size: 11px;
		color: var(--text-muted);
		line-height: 1.2;
	}

	.episode-li.active .episode-title.secondary {
		color: var(--accent);
		opacity: 0.85;
	}

	.episode-title-input {
		flex: 1;
		min-width: 0;
		padding: 0 6px;
		height: 26px;
		background: var(--surface-base);
		border: 1px solid var(--accent);
		border-radius: var(--radius-sm);
		color: var(--text-primary);
		font-family: inherit;
		font-size: 12px;
		outline: none;
	}

	/* Actions stay visible at low opacity at rest so keyboard users can
     see them without hovering — full opacity on hover or any descendant
     focus (#113). The active row also surfaces them at full opacity
     since it's the row the writer is acting on. */
	.episode-actions {
		display: flex;
		align-items: center;
		gap: 1px;
		opacity: 0.75;
		transition: opacity var(--motion-fast) ease;
	}

	.episode-li:hover .episode-actions,
	.episode-li.active .episode-actions,
	.episode-actions:focus-within {
		opacity: 1;
	}

	.tiny-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 24px;
		height: 24px;
		background: transparent;
		border: none;
		border-radius: var(--radius-sm);
		color: var(--text-muted);
		cursor: pointer;
		transition:
			background var(--motion-fast) ease,
			color var(--motion-fast) ease;
	}

	.tiny-btn:hover:not(:disabled) {
		background: var(--surface-float);
		color: var(--text-primary);
	}

	.tiny-btn.danger:hover:not(:disabled) {
		background: var(--error-muted, var(--accent-muted));
		color: var(--error);
	}

	.tiny-btn:disabled {
		opacity: 0.3;
		cursor: not-allowed;
	}

	/* Scene list nested inside an expanded episode — full width, so
     the drawings and place names keep their room. (#149)

     Non-active expanded episodes pick up a slightly muted treatment
     so the active episode's tree remains the primary focus — the
     "where am I" answer stays single-valued. (#156) */
	.episode-scenes {
		margin: 4px 0 10px;
		padding: 0;
	}

	.episode-scenes.non-active {
		opacity: 0.78;
	}

	.episode-scenes.non-active:hover {
		opacity: 1;
	}

	.episode-scenes :global(.navigator-content) {
		height: auto;
		overflow: visible;
		background: transparent;
	}

	/* Hide the nested navigator's sticky "Scenes" header — the parent
     episode row already provides the section heading. (#156) */
	.episode-scenes :global(.nav-header) {
		display: none;
	}
</style>
