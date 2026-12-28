<script lang="ts">
	// The whole script as one ribbon. Each scene is as wide as it is long and
	// takes the colour of its time of day. Click a scene to go to it.
	import type { SceneLight } from '$lib/sceneMeta';

	export interface StripScene {
		key: string;
		number: number;
		label: string;
		light: SceneLight;
		pages: number;
	}
	let { scenes, onpick }: { scenes: StripScene[]; onpick: (index: number) => void } = $props();

	// One stop for Tab, then the arrow keys, however many scenes there are
	let ribbon = $state<HTMLElement | null>(null);
	let stop = $state(0);
	let tabStop = $derived(Math.min(stop, scenes.length - 1));
	function handleKey(event: KeyboardEvent) {
		if (event.altKey || event.metaKey || event.ctrlKey) return;
		const last = scenes.length - 1;
		let to: number;
		if (event.key === 'ArrowRight') to = Math.min(tabStop + 1, last);
		else if (event.key === 'ArrowLeft') to = Math.max(tabStop - 1, 0);
		else if (event.key === 'Home') to = 0;
		else if (event.key === 'End') to = last;
		else return;
		event.preventDefault();
		stop = to;
		ribbon?.querySelectorAll<HTMLElement>('.segment')[to]?.focus();
	}

	// Many thin scenes need the gaps between them for themselves
	let dense = $derived(scenes.length > 120);

	const LIGHTS = [
		['dawn', 'Dawn'],
		['day', 'Day'],
		['dusk', 'Dusk'],
		['night', 'Night']
	] as const;
	let counts = $derived(
		LIGHTS.map(([light, name]) => ({
			light,
			name,
			count: scenes.filter((s) => s.light === light).length
		})).filter((l) => l.count > 0)
	);
</script>

{#if scenes.length > 1}
	<div class="strip">
		<div
			class="ribbon"
			class:dense
			bind:this={ribbon}
			role="toolbar"
			tabindex="-1"
			aria-label="Scenes by time of day"
			onkeydown={handleKey}
		>
			{#each scenes as scene, i (scene.key)}
				<button
					type="button"
					class="segment"
					data-light={scene.light ?? 'none'}
					style:flex-grow={Math.max(1, scene.pages * 1000)}
					tabindex={i === tabStop ? 0 : -1}
					onfocus={() => (stop = i)}
					title="{scene.number}. {scene.label}"
					aria-label="Go to scene {scene.number}, {scene.label}"
					onclick={() => onpick(i)}
				></button>
			{/each}
		</div>
		<ul class="legend">
			{#each counts as l (l.light)}
				<li><span class="dot" data-light={l.light}></span>{l.count} {l.name.toLowerCase()}</li>
			{/each}
		</ul>
	</div>
{/if}

<style>
	.strip {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.ribbon {
		display: flex;
		gap: 2px;
		height: 18px;
	}
	.segment {
		flex: 1 1 0;
		min-width: 3px;
		padding: 0;
		border: none;
		border-radius: 3px;
		cursor: pointer;
		transition: transform var(--motion-fast) ease;
	}
	.dense {
		gap: 0;
	}
	.dense .segment {
		min-width: 0;
		border-radius: 0;
	}
	.segment:first-child {
		border-radius: 9px 3px 3px 9px;
	}
	.segment:last-child {
		border-radius: 3px 9px 9px 3px;
	}
	.segment:hover {
		transform: scaleY(1.35);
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
		background: var(--border-medium);
	}
	.legend {
		display: flex;
		gap: 16px;
		list-style: none;
		font-size: 12px;
		color: var(--text-muted);
	}
	.legend li {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
	}
</style>
