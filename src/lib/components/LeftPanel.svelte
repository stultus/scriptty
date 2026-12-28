<script lang="ts">
	import SceneNavigator from './SceneNavigator.svelte';
	import SeriesEpisodeList from './SeriesEpisodeList.svelte';
	import { documentStore } from '$lib/stores/documentStore.svelte';

	import { tick, untrack } from 'svelte';
	import { editorStore } from '$lib/stores/editorStore.svelte';

	let { isOpen, activeView }: { isOpen: boolean; activeView: string } = $props();

	let panel = $state<HTMLElement | null>(null);

	// Opening the sidebar puts the keyboard in it, on the scene being written.
	// Closing it gives the page the keyboard back. A change of view, or the
	// first look at a script, moves nothing.
	let before = { isOpen: untrack(() => isOpen), activeView: untrack(() => activeView) };
	$effect(() => {
		const now = { isOpen, activeView };
		const toggled = now.isOpen !== before.isOpen && now.activeView === before.activeView;
		before = now;
		if (!toggled) return;
		if (now.isOpen) {
			void tick().then(() =>
				panel
					?.querySelector<HTMLElement>('.scene-li.active .scene-item, .scene-item[tabindex="0"]')
					?.focus({ preventScroll: true })
			);
		} else if (now.activeView === 'writing') {
			editorStore.view?.focus();
		}
	});

	let panelWidth = 320;
</script>

<aside
	bind:this={panel}
	aria-label="Scenes"
	class="left-panel"
	class:open={isOpen}
	style:--panel-width="{panelWidth}px"
>
	<div class="panel-content">
		{#if documentStore.isSeries}
			<SeriesEpisodeList />
		{:else}
			<SceneNavigator />
		{/if}
	</div>
</aside>

<style>
	/* The panel floats over the editor area so opening/closing it doesn't
     reflow the editor — the page stays centered in the viewport. */
	.left-panel {
		position: absolute;
		top: 0;
		left: 0;
		height: 100%;
		width: var(--panel-width, 240px);
		overflow: hidden;
		background: var(--surface-base);
		transform: translateX(-100%);
		/* Hidden once closed, so Tab does not reach it */
		transition:
			transform var(--motion-slow) cubic-bezier(0.4, 0, 0.2, 1),
			visibility var(--motion-slow);
		z-index: 10;
		visibility: hidden;
	}

	.left-panel.open {
		visibility: visible;
		/* Visible at once: a hidden panel cannot take the keyboard */
		transition: transform var(--motion-slow) cubic-bezier(0.4, 0, 0.2, 1);
		box-shadow: 4px 0 24px var(--shadow-medium);
		transform: translateX(0);
	}

	.panel-content {
		width: var(--panel-width, 240px);
		height: 100%;
		display: flex;
		flex-direction: column;
	}
</style>
