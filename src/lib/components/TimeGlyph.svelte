<script lang="ts">
	// The time of day of a scene as one small mark, so a long list can be read
	// down its edge. The colour gives the light and the shape says the rest.
	import type { SceneLight, SceneMoment } from '$lib/sceneMeta';

	let {
		moment,
		light = null,
		size = 16
	}: { moment: SceneMoment; light?: SceneLight; size?: number } = $props();

	// 16×16, in the same line as Icon
	const PATHS: Record<NonNullable<SceneMoment>, string> = {
		dawn: 'M1.5 12.5H14.5M4.25 12.5A3.75 3.75 0 0 1 11.75 12.5M8 6V1.75M6 3.75L8 1.75L10 3.75M2.5 7.5L3.75 8.5M13.5 7.5L12.25 8.5',
		morning:
			'M1.5 13.5H14.5M8 11A3 3 0 1 0 8 5A3 3 0 1 0 8 11M8 2.75V1.5M3.5 3.5L4.25 4.25M12.5 3.5L11.75 4.25M2.75 8H1.5M14.5 8H13.25',
		day: 'M8 10.75A2.75 2.75 0 1 0 8 5.25A2.75 2.75 0 1 0 8 10.75M8 3V1.5M8 14.5V13M3 8H1.5M14.5 8H13M4.45 4.45L3.4 3.4M12.6 12.6L11.55 11.55M4.45 11.55L3.4 12.6M12.6 3.4L11.55 4.45',
		afternoon:
			'M10.5 8.25A2.75 2.75 0 1 0 10.5 2.75A2.75 2.75 0 1 0 10.5 8.25M6 5.5H4.75M7.3 8.7L6.4 9.6M10.5 11.25V10M13.7 8.7L14.5 9.5M1.5 13.5H14.5',
		dusk: 'M1.5 12.5H14.5M4.25 12.5A3.75 3.75 0 0 1 11.75 12.5M8 1.75V6M6 4L8 6L10 4M2.5 7.5L3.75 8.5M13.5 7.5L12.25 8.5',
		night: 'M13.25 9.75A5.75 5.75 0 1 1 6.25 2.75A4.75 4.75 0 0 0 13.25 9.75Z',
		continuous: 'M2 8H12.5M9 4.25L12.75 8L9 11.75',
		later: 'M8 14A6 6 0 1 0 8 2A6 6 0 1 0 8 14M8 4.75V8L10.5 9.5'
	};
</script>

{#if moment}
	<svg
		class="drawing glyph"
		data-light={light ?? 'none'}
		data-moment={moment}
		width={size}
		height={size}
		viewBox="0 0 16 16"
		stroke-width="1.4"
		aria-hidden="true"><path d={PATHS[moment]} /></svg
	>
{/if}

<style>
	.glyph {
		flex-shrink: 0;
		color: var(--text-muted);
	}
	[data-light='dawn'] {
		color: var(--time-dawn);
	}
	[data-light='day'] {
		color: var(--time-day);
	}
	[data-light='dusk'] {
		color: var(--time-dusk);
	}
	[data-light='night'] {
		color: var(--time-night);
	}
	[data-moment='night'] {
		fill: color-mix(in srgb, currentColor 30%, transparent);
	}
</style>
