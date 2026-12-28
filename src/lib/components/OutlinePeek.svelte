<script lang="ts">
	import { untrack } from 'svelte';
	import { TextSelection } from 'prosemirror-state';
	import { documentStore } from '$lib/stores/documentStore.svelte';
	import { editorStore } from '$lib/stores/editorStore.svelte';

	// A thin always-visible strip showing the writer's position in the
	// document: "Scene N of M" + a segmented mini timeline with one segment
	// per scene, widths proportional to estimated scene length. Clicking
	// a segment jumps the editor to that scene. (#75)

	interface OutlineScene {
		number: number;
		heading: string;
		childIndex: number;
	}

	let scenes = $derived.by<OutlineScene[]>(() => {
		// Drive the outline from the active episode (series) or top-level doc
		// (film) — reading doc.content directly would pin the strip to the
		// film-placeholder content in series mode.
		const _v = documentStore.contentVersionDebounced;
		const activeContent = untrack(() => documentStore.activeContent);
		if (!activeContent) return [];
		const content = activeContent as {
			content?: Array<{ type?: string; content?: Array<{ text?: string }> }>;
		};
		const children = content.content ?? [];

		const out: OutlineScene[] = [];
		const startNum = documentStore.activeSettings?.scene_number_start ?? 1;
		let sceneNumber = startNum - 1;

		const nodeText = (n: { content?: Array<{ text?: string }> }): string =>
			(n.content ?? []).map((c) => c.text ?? '').join('');

		children.forEach((node, childIndex) => {
			if (node.type !== 'scene_heading') return;
			sceneNumber++;
			const text = nodeText(node) || 'Untitled';
			out.push({ number: sceneNumber, heading: text, childIndex });
		});
		return out;
	});

	let currentIndex = $derived(editorStore.currentSceneIndex);

	function jumpToScene(sc: OutlineScene) {
		const view = editorStore.view;
		if (!view) return;

		// Walk the doc once, capturing both pieces of information we need:
		//   - position of the target scene heading (for selection)
		//   - heading-only index of the target (for DOM querySelector lookup)
		// Previously we did two `doc.forEach()` walks for these (#104). One
		// single-pass loop runs them both in a single O(n) traversal.
		let targetPos = -1;
		let sceneCount = -1;
		let targetHeadingIdx = -1;
		const doc = view.state.doc;
		let offset = 0;
		for (let i = 0; i <= sc.childIndex && i < doc.childCount; i++) {
			const node = doc.maybeChild(i);
			if (!node) break;
			if (node.type.name === 'scene_heading') sceneCount++;
			if (i === sc.childIndex) {
				targetPos = offset + 1;
				if (node.type.name === 'scene_heading') {
					targetHeadingIdx = sceneCount;
				}
			}
			offset += node.nodeSize;
		}
		if (targetPos === -1) return;

		const tr = view.state.tr.setSelection(TextSelection.create(view.state.doc, targetPos));
		view.dispatch(tr);
		view.focus();

		// Defer the scroll so the DOM settles after the selection update,
		// otherwise getBoundingClientRect can return stale positions.
		requestAnimationFrame(() => {
			const headings = view.dom.querySelectorAll('.scene-heading');
			const sceneEl = targetHeadingIdx >= 0 ? headings[targetHeadingIdx] : null;
			const scrollContainer = view.dom.closest('.editor-scroll');
			if (scrollContainer && sceneEl) {
				const sceneRect = sceneEl.getBoundingClientRect();
				const containerRect = scrollContainer.getBoundingClientRect();
				const targetScroll = scrollContainer.scrollTop + (sceneRect.top - containerRect.top) - 20;
				scrollContainer.scrollTo({ top: Math.max(0, targetScroll), behavior: 'instant' });
			}
		});
	}

	let hoverIdx = $state<number>(-1);

	function handleKey(event: KeyboardEvent) {
		const buttons = [...(event.currentTarget as HTMLElement).querySelectorAll('button')];
		const at = buttons.indexOf(event.target as HTMLButtonElement);
		const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: buttons.length - 1 }[
			event.key
		];
		if (to === undefined) return;
		event.preventDefault();
		buttons[to]?.focus();
	}
</script>

{#if scenes.length > 0}
	<div class="outline-peek" role="group" aria-label="Scene outline">
		<span class="position" aria-live="polite">
			{#if currentIndex >= 0}
				Scene <strong>{scenes[currentIndex]?.number ?? currentIndex + 1}</strong>
				of {scenes[scenes.length - 1].number}
			{:else}
				{scenes.length} scene{scenes.length === 1 ? '' : 's'}
			{/if}
		</span>
		<!-- One stop for Tab; the arrow keys go along the scenes -->
		<div
			class="timeline"
			role="toolbar"
			tabindex="-1"
			aria-label="Scenes"
			class:dense={scenes.length > 150}
			onkeydown={handleKey}
		>
			{#each scenes as sc, i (sc.childIndex)}
				<button
					type="button"
					class="seg"
					class:active={i === currentIndex}
					class:hovered={i === hoverIdx}
					tabindex={i === Math.max(0, currentIndex) ? 0 : -1}
					aria-current={i === currentIndex ? 'true' : undefined}
					onclick={() => jumpToScene(sc)}
					onmouseenter={() => {
						hoverIdx = i;
					}}
					onfocus={() => {
						hoverIdx = i;
					}}
					onblur={() => {
						if (hoverIdx === i) hoverIdx = -1;
					}}
					onmouseleave={() => {
						if (hoverIdx === i) hoverIdx = -1;
					}}
					title={`${sc.number}. ${sc.heading.toUpperCase()}`}
					aria-label={`Jump to scene ${sc.number}: ${sc.heading}`}
				></button>
			{/each}
		</div>
		<span class="peek-heading" aria-hidden="true">
			{#if hoverIdx >= 0}
				{scenes[hoverIdx].number}. {scenes[hoverIdx].heading.toUpperCase()}
			{:else if currentIndex >= 0 && scenes[currentIndex]}
				{scenes[currentIndex].heading.toUpperCase()}
			{/if}
		</span>
	</div>
{/if}

<style>
	/* Sits over the editor canvas (--surface-base) without its own
     border-top, so OutlinePeek reads as part of the editor area rather
     than as a duplicate chrome strip stacked on the StatusBar (#111).
     The StatusBar below carries the only "chrome" border, providing
     the editor → chrome boundary on its own. */
	.outline-peek {
		display: flex;
		align-items: center;
		gap: 12px;
		height: 24px;
		padding: 0 14px;
		background: var(--surface-base);
		font-family: var(--ui-font);
		font-size: 11px;
		color: var(--text-muted);
		flex-shrink: 0;
		user-select: none;
	}

	.position {
		flex-shrink: 0;
		font-variant-numeric: tabular-nums;
	}

	.position strong {
		color: var(--text-secondary);
		font-weight: 600;
	}

	.timeline {
		flex: 1;
		display: flex;
		align-items: stretch;
		gap: 2px;
		height: 10px;
		min-width: 0;
	}

	/* In a very long script the gaps would take more room than the scenes */
	.dense {
		gap: 0;
	}
	.dense .seg {
		border-radius: 0;
		box-shadow: inset -0.5px 0 var(--surface-base);
	}

	/* One segment per scene, equal width. Hover changes color only (no
     transform) so the strip stays rock-steady as the cursor moves. */
	.seg {
		flex: 1 1 0;
		padding: 0;
		border: none;
		border-radius: 2px;
		background: var(--border-medium);
		cursor: pointer;
		transition: background var(--motion-fast) ease;
	}

	.seg:hover,
	.seg.hovered {
		background: var(--text-secondary);
	}

	.seg.active {
		background: var(--accent);
	}

	.seg.active.hovered,
	.seg.active:hover {
		background: var(--accent-hover);
	}

	.seg:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 1px;
	}

	/* Heading readout — shows the hovered scene (or the current scene when
     idle) so the writer can orient without clicking. Fixed width so the
     content flipping as hover moves never resizes the timeline and makes
     the strip jitter. Truncates long headings with an ellipsis. */
	.peek-heading {
		flex: 0 0 34%;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		color: var(--text-secondary);
		font-family: var(--editor-font-en), var(--editor-font-ml), ui-monospace, monospace;
		font-size: 11px;
		letter-spacing: 0.06em;
		text-align: right;
	}
</style>
