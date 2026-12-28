<script lang="ts">
	import { describePages, pagesFor, type ScriptNode } from '$lib/screenplayLength';
	import Icon from './Icon.svelte';
	import SceneFrame from './illustrations/SceneFrame.svelte';
	import { parseSceneMetas } from '$lib/sceneMeta';
	import { typeMalayalam } from '$lib/editor/input/typeMalayalam';
	// Episode-level Card View for series projects (#134).
	//
	// Sister component to SceneCardsView's scene-level grid. Renders the
	// series' episodes as cards — each one shows number, title, a synopsis
	// teaser, and aggregate metrics (scenes / pages). Clicking a card hands
	// off to the parent (SceneCardsView), which sets the active episode and
	// drills down into the per-episode scene grid.
	//
	// Episode CRUD reuses the existing documentStore methods
	// (addEpisode / removeEpisode / renameEpisode / reorderEpisode), so this
	// view shares state with SeriesEpisodeList — a rename here updates the
	// sidebar there immediately.

	import { tick } from 'svelte';
	import { moveStep } from '$lib/editor/moveScene';
	import { duration } from '$lib/motion';
	import { flip } from 'svelte/animate';
	import { cubicInOut } from 'svelte/easing';
	import { confirm } from '@tauri-apps/plugin-dialog';
	import {
		documentStore,
		type Episode,
		type EpisodeStatus
	} from '$lib/stores/documentStore.svelte';

	/** Ordered cycle for the status pill — clicking the pill walks
	 *  Outline → Draft → Revision → Final → Outline … (#141). */
	const STATUS_CYCLE: EpisodeStatus[] = ['outline', 'draft', 'revision', 'final'];

	function statusLabel(s: EpisodeStatus): string {
		return s.charAt(0).toUpperCase() + s.slice(1);
	}

	function nextStatus(current: EpisodeStatus): EpisodeStatus {
		const i = STATUS_CYCLE.indexOf(current);
		return STATUS_CYCLE[(i + 1) % STATUS_CYCLE.length];
	}

	function cycleStatus(index: number, current: EpisodeStatus) {
		documentStore.setEpisodeStatus(index, nextStatus(current));
	}

	let {
		onOpenEpisode,
		compact
	}: {
		onOpenEpisode: (index: number) => void;
		/** One line for each episode, for planning a long series (#153) */
		compact: boolean;
	} = $props();

	/** Live snapshot of the series episodes — reactive via documentStore.
	 *  Empty array for non-series (the parent guards against rendering us
	 *  in that case, but we double-check to be defensive). */
	let episodes = $derived<Episode[]>(documentStore.document?.series?.episodes ?? []);

	/** Aggregate scene count for an episode by counting `scene_heading`
	 *  nodes in its content. Cheap enough to compute per render — episode
	 *  count is small (single digits typically). */
	function sceneCountFor(ep: Episode): number {
		const content = ep.content as { content?: Array<{ type?: string }> } | null;
		if (!content?.content) return 0;
		let n = 0;
		for (const node of content.content) {
			if (node.type === 'scene_heading') n++;
		}
		return n;
	}

	/** First N scene headings as plain strings. Renders into the card's
	 *  scene-peek list so the writer can scan what's inside each episode
	 *  without drilling in (#152). */
	function sceneHeadingsFor(ep: Episode, limit: number): string[] {
		const content = ep.content as {
			content?: Array<{ type?: string; content?: Array<{ text?: string }> }>;
		} | null;
		if (!content?.content) return [];
		const out: string[] = [];
		for (const node of content.content) {
			if (node.type !== 'scene_heading') continue;
			const text = (node.content ?? [])
				.map((c) => c.text ?? '')
				.join('')
				.trim();
			out.push(text);
			if (out.length >= limit) break;
		}
		return out;
	}

	/** Length of an episode, in words */
	function lengthOf(ep: Episode): string {
		const content = ep.content as { content?: ScriptNode[] } | null;
		return describePages(pagesFor(content?.content ?? [], documentStore.currentFont));
	}

	// ─── Inline rename state ───────────────────────────────────────────
	let editingIndex = $state<number>(-1);
	let editingText = $state('');
	/** The episode whose new name was just kept, for a moment */
	let renamed = $state('');

	function beginRename(index: number, currentTitle: string) {
		editingIndex = index;
		editingText = currentTitle;
	}

	function commitRename() {
		if (editingIndex >= 0 && episodes[editingIndex]?.title !== editingText.trim()) {
			documentStore.renameEpisode(editingIndex, editingText.trim());
			renamed = episodes[editingIndex].id;
			setTimeout(() => (renamed = ''), 1600);
		}
		editingIndex = -1;
		editingText = '';
	}

	function cancelRename() {
		editingIndex = -1;
		editingText = '';
	}

	function handleRenameKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter') {
			event.preventDefault();
			commitRename();
		} else if (event.key === 'Escape') {
			event.preventDefault();
			cancelRename();
		}
	}

	// ─── Inline synopsis (story.idea) editor ───────────────────────────
	function updateIdea(index: number, value: string) {
		const ep = episodes[index];
		if (!ep) return;
		if (!ep.story) {
			// Defensive — older series files may have an empty episode without
			// the story object initialized; create it so the writer's edit lands.
			ep.story = { idea: '', synopsis: '', treatment: '', narrative: '' };
		}
		ep.story.idea = value;
		documentStore.markDirty();
	}

	// ─── Drag-to-reorder ───────────────────────────────────────────────
	let dragFrom = $state<number | null>(null);
	let dropTarget = $state<number | null>(null);
	let gridEl = $state<HTMLDivElement | null>(null);

	function cardIndexAt(x: number, y: number): number | null {
		if (!gridEl) return null;
		const cards = gridEl.querySelectorAll<HTMLElement>('.ep-card');
		for (let i = 0; i < cards.length; i++) {
			const r = cards[i].getBoundingClientRect();
			if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return i;
		}
		return null;
	}

	function startDrag(event: MouseEvent, index: number) {
		event.preventDefault();
		dragFrom = index;
		dropTarget = index;

		const onMove = (e: MouseEvent) => {
			const i = cardIndexAt(e.clientX, e.clientY);
			if (i !== null) dropTarget = i;
		};
		const onUp = () => {
			window.removeEventListener('mousemove', onMove);
			window.removeEventListener('mouseup', onUp);
			if (dragFrom !== null && dropTarget !== null && dragFrom !== dropTarget) {
				documentStore.reorderEpisode(dragFrom, dropTarget);
			}
			dragFrom = null;
			dropTarget = null;
		};
		window.addEventListener('mousemove', onMove);
		window.addEventListener('mouseup', onUp);
	}

	/** Alt with an arrow moves the episode, and focus goes along with it. */
	async function handleFrameKey(event: KeyboardEvent, index: number) {
		const step = moveStep(event);
		if (!step) return;
		event.preventDefault();
		const to = index + step;
		if (to < 0 || to >= episodes.length) return;
		documentStore.reorderEpisode(index, to);
		await tick();
		gridEl?.querySelectorAll<HTMLElement>('.ep-frames')[to]?.focus();
	}

	// ─── CRUD ──────────────────────────────────────────────────────────
	async function addEpisode() {
		await documentStore.addEpisode('');
	}

	async function removeEpisode(index: number) {
		if (episodes.length <= 1) return;
		const ep = episodes[index];
		const label = ep.title.trim() ? `"${ep.title}"` : `Episode ${ep.number}`;
		const ok = await confirm(`Delete ${label}? This cannot be undone.`, {
			title: 'Delete episode',
			kind: 'warning'
		});
		if (ok) documentStore.removeEpisode(index);
	}

	function openEpisode(index: number) {
		onOpenEpisode(index);
	}
</script>

<div class="episodes-grid" class:compact bind:this={gridEl}>
	{#each episodes as ep, index (ep.id)}
		{@const sceneCount = sceneCountFor(ep)}
		{@const opening = parseSceneMetas(sceneHeadingsFor(ep, 4))}
		{@const status = ep.status ?? 'outline'}
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<article
			class="ep-card"
			class:active={index === documentStore.activeEpisodeIndex}
			class:dragging={dragFrom === index}
			class:drop-target={dropTarget === index && dragFrom !== null && dragFrom !== index}
			animate:flip={{ duration: duration(350), easing: cubicInOut }}
			onclick={(e) => {
				// A click anywhere but on a control opens the episode (#154)
				const t = e.target as HTMLElement;
				if (t.closest('input, textarea, button, [role="button"]')) return;
				openEpisode(index);
			}}
		>
			<div
				class="ep-frames"
				onmousedown={(e: MouseEvent) => startDrag(e, index)}
				onkeydown={(e) => handleFrameKey(e, index)}
				role="button"
				tabindex="0"
				aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight"
				aria-label="Episode {ep.number}. Press Alt with an arrow key to move it."
				title="Drag to reorder, or press Alt with an arrow key"
			>
				<!-- The first four scenes, like a strip of film -->
				{#each opening as meta, i (i)}
					<span class="ep-frame"><SceneFrame {meta} small={opening.length > 1} /></span>
				{:else}
					<span class="ep-frame blank"></span>
				{/each}
				<span class="ep-number">{ep.number}</span>
			</div>

			<div class="ep-body">
				<div class="ep-head">
					{#if editingIndex === index}
						<!-- svelte-ignore a11y_autofocus -->
						<input
							class="ep-title-input"
							bind:value={editingText}
							onblur={commitRename}
							onkeydown={(e) => {
								typeMalayalam(e);
								handleRenameKeydown(e);
							}}
							placeholder="Episode title"
							aria-label="Episode title"
							autofocus
						/>
					{:else}
						<button
							class="ep-title"
							class:untitled={!ep.title.trim()}
							onclick={() => beginRename(index, ep.title)}
							title="Click to rename"
							>{ep.title.trim() || 'Untitled'}{#if renamed === ep.id}<span
									class="kept"
									role="status"
									><Icon name="check" size={14} /><span class="heard-only">Renamed</span></span
								>{/if}</button
						>
					{/if}
					<button
						class="ep-delete"
						type="button"
						disabled={episodes.length <= 1}
						onclick={() => removeEpisode(index)}
						aria-label="Delete Episode {ep.number}"
						title={episodes.length <= 1 ? 'Cannot delete the last episode' : 'Delete episode'}
						><Icon name="trash" size={14} /></button
					>
				</div>
				<p class="ep-facts">
					{sceneCount}
					{sceneCount === 1 ? 'scene' : 'scenes'}, {lengthOf(ep)}
				</p>

				<textarea
					class="ep-textarea"
					rows="3"
					placeholder="What is this episode about?"
					aria-label="Logline for Episode {ep.number}"
					value={ep.story?.idea ?? ''}
					oninput={(e) => updateIdea(index, e.currentTarget.value)}
					onkeydown={typeMalayalam}></textarea>

				<footer class="ep-footer">
					<button
						type="button"
						class="ep-status"
						onclick={() => cycleStatus(index, status)}
						title="Click for the next stage: Outline, Draft, Revision, Final"
						aria-label="Episode status: {statusLabel(status)}"
					>
						<span class="steps" aria-hidden="true">
							{#each STATUS_CYCLE as step, i (step)}
								<span class:done={i <= STATUS_CYCLE.indexOf(status)}></span>
							{/each}
						</span>
						{statusLabel(status)}
					</button>
					<button
						class="ep-open"
						type="button"
						onclick={() => openEpisode(index)}
						aria-label="Open Episode {ep.number} scenes">Open<Icon name="right" size={14} /></button
					>
				</footer>
			</div>
		</article>
	{/each}

	<button class="ep-add-card" type="button" onclick={addEpisode}>
		<Icon name="plus" size={compact ? 16 : 28} />
		<span>Add an episode</span>
	</button>
</div>

<style>
	.episodes-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
		gap: 28px 24px;
	}
	.ep-card {
		display: flex;
		flex-direction: column;
		border-radius: 14px;
		background: var(--surface-float);
		box-shadow: 0 1px 2px var(--shadow-soft);
		cursor: pointer;
		transition: box-shadow var(--motion-slow) ease;
	}
	.ep-card:hover {
		box-shadow: 0 10px 28px var(--shadow-medium);
	}
	.ep-card.dragging {
		opacity: 0.4;
	}
	.ep-card.drop-target {
		box-shadow: 0 0 0 3px var(--accent);
	}

	.ep-frames {
		position: relative;
		display: flex;
		gap: 3px;
		height: 128px;
		overflow: hidden;
		border-radius: 14px 14px 0 0;
		cursor: grab;
		user-select: none;
	}
	.ep-frames:active {
		cursor: grabbing;
	}
	.ep-frame {
		flex: 1;
		min-width: 0;
	}
	.ep-frame.blank {
		background: var(--accent-muted);
	}
	.ep-number {
		position: absolute;
		top: 10px;
		left: 10px;
		display: grid;
		place-items: center;
		min-width: 34px;
		height: 34px;
		padding: 0 8px;
		border-radius: 10px;
		background: var(--surface-float);
		color: var(--text-primary);
		font-family: var(--display-font);
		font-size: 18px;
		font-weight: 700;
		line-height: 1;
	}
	.ep-card.active .ep-number {
		background: var(--accent);
		color: var(--text-on-accent);
	}

	.ep-body {
		flex: 1;
		display: flex;
		flex-direction: column;
		padding: 16px 20px 14px;
	}
	.ep-head {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.ep-title,
	.ep-title-input {
		flex: 1;
		min-width: 0;
		margin-left: -8px;
		padding: 3px 8px;
		border: 1.5px solid transparent;
		border-radius: var(--radius-sm);
		background: none;
		color: var(--text-primary);
		font-family: var(--display-font);
		font-size: 19px;
		font-weight: 700;
		line-height: 1.35;
		text-align: left;
		overflow-wrap: anywhere;
	}
	.ep-title {
		cursor: text;
	}
	.ep-title:hover {
		background: var(--surface-elevated);
	}
	.ep-title.untitled {
		color: var(--text-muted);
	}
	.ep-title-input {
		border-color: var(--accent);
		outline: none;
	}
	.ep-delete {
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border: none;
		border-radius: var(--radius);
		background: none;
		color: var(--text-muted);
		cursor: pointer;
	}
	.kept {
		margin-left: 8px;
		color: var(--success);
	}
	.ep-delete:hover:not(:disabled) {
		color: var(--error);
	}
	.ep-delete:disabled {
		opacity: 0.35;
		cursor: not-allowed;
	}
	.ep-facts {
		font-size: 13px;
		color: var(--text-muted);
	}
	.ep-textarea {
		width: 100%;
		margin: 12px 0;
		border: none;
		outline: none;
		resize: none;
		background: none;
		color: var(--text-secondary);
		font: 400 14px/1.55 var(--ui-font);
	}
	.ep-textarea:focus {
		color: var(--text-primary);
	}

	.ep-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: auto;
	}
	.ep-status,
	.ep-open {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 28px;
		padding: 0 8px;
		border: none;
		border-radius: var(--radius-sm);
		background: none;
		color: var(--text-secondary);
		font: 500 13px var(--ui-font);
		cursor: pointer;
	}
	.ep-status {
		margin-left: -8px;
	}
	.ep-open {
		gap: 4px;
		margin-right: -8px;
		color: var(--accent);
		font-weight: 600;
	}
	.ep-status:hover,
	.ep-open:hover {
		background: var(--accent-muted);
	}
	.steps {
		display: flex;
		gap: 3px;
	}
	.steps span {
		width: 12px;
		height: 5px;
		border-radius: 3px;
		background: var(--border-medium);
	}
	.steps .done {
		background: var(--accent);
	}

	.ep-add-card {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 12px;
		min-height: 320px;
		border: 2px dashed var(--border-medium);
		border-radius: 14px;
		background: none;
		color: var(--text-muted);
		font: 600 14px var(--ui-font);
		cursor: pointer;
	}
	.ep-add-card:hover {
		border-color: var(--accent);
		color: var(--accent);
	}

	/* ─── Compact: one line for each episode ─── */
	.compact.episodes-grid {
		grid-template-columns: 1fr;
		gap: 6px;
	}
	.compact .ep-card {
		flex-direction: row;
		border-radius: 10px;
	}
	.compact .ep-frames {
		flex: 0 0 200px;
		height: 54px;
		border-radius: 10px 0 0 10px;
	}
	.compact .ep-body {
		flex-direction: row;
		align-items: center;
		gap: 16px;
		min-width: 0;
		padding: 0 20px;
	}
	.compact .ep-head {
		flex: 1;
		min-width: 0;
	}
	.compact .ep-title {
		font-size: 16px;
	}
	.compact .ep-facts {
		flex-shrink: 0;
	}
	.compact .ep-textarea {
		display: none;
	}
	.compact .ep-footer {
		gap: 16px;
		margin: 0;
	}
	.compact .ep-status {
		width: 122px;
	}
	.compact .ep-add-card {
		flex-direction: row;
		min-height: 54px;
		border-radius: 10px;
	}
</style>
