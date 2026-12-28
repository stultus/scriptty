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
		<div class="ribbon">
			{#each scenes as scene, i (scene.key)}
				<button
					type="button"
					class="segment"
					data-light={scene.light ?? 'none'}
					style:flex-grow={scene.pages}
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
		border: none;
		border-radius: 3px;
		cursor: pointer;
		transition: transform var(--motion-fast) ease;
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
