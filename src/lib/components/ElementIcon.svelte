<script lang="ts" module>
	// One icon for each screenplay element. 16×16, a 1.25px line with round
	// ends, and a soft tint of the same colour inside closed shapes.
	// `line` is drawn as a stroke; `tint` is the area filled behind it.
	const PERSON =
		'M8 7.5A2.75 2.75 0 1 0 8 2A2.75 2.75 0 1 0 8 7.5ZM2.75 14C2.75 11.5 5 10 8 10S13.25 11.5 13.25 14Z';
	const BUBBLE =
		'M4 2.5H12Q14 2.5 14 4.5V9Q14 11 12 11H7.5L4.5 13.75V11H4Q2 11 2 9V4.5Q2 2.5 4 2.5Z';
	const SLATE = 'M2 7H14V12Q14 13.5 12.5 13.5H3.5Q2 13.5 2 12Z';
	const RUNNER_HEAD = 'M11 1.25A1.45 1.45 0 1 0 11 4.15A1.45 1.45 0 1 0 11 1.25Z';
	const FIRST_FRAME =
		'M2.75 8.5H5.75Q6.5 8.5 6.5 9.25V12.75Q6.5 13.5 5.75 13.5H2.75Q2 13.5 2 12.75V9.25Q2 8.5 2.75 8.5Z';

	const ICONS = {
		// Clapperboard
		scene_heading: {
			tint: SLATE,
			line: `${SLATE}M2 7L1.6 4.9L13.1 2.4L13.55 4.5L2 7M5.3 4.1L7.2 5.85M9.1 3.27L11 5.03`
		},
		// Someone running
		action: {
			tint: RUNNER_HEAD,
			line: `${RUNNER_HEAD}M3.5 7.25L5.75 5H9L6.75 9.25L9.75 11L8.75 14.5M6.75 9.25L5.5 11.75H2.25M9 5L10.75 7.75H13.5`
		},
		character: { tint: PERSON, line: PERSON },
		// (…)
		parenthetical: {
			tint: '',
			line: 'M4.75 2.5C1.75 5.5 1.75 10.5 4.75 13.5M11.25 2.5C14.25 5.5 14.25 10.5 11.25 13.5M5.75 8H5.76M8 8H8.01M10.25 8H10.26'
		},
		// Speech bubble with words in it
		dialogue: { tint: BUBBLE, line: `${BUBBLE}M5 5.6H11M5 8H8.75` },
		// From one frame to the next
		transition: {
			tint: FIRST_FRAME,
			line: `${FIRST_FRAME}M10.25 8.5H13.25Q14 8.5 14 9.25V12.75Q14 13.5 13.25 13.5H10.25Q9.5 13.5 9.5 12.75V9.25Q9.5 8.5 10.25 8.5ZM4.25 5.75C4.25 1.25 11.75 1.25 11.75 5.75M9.75 4.1L11.75 6.1L13.75 4.1`
		}
	} as const;

	export type ElementType = keyof typeof ICONS;

	/** True for node names that have an icon. */
	export function hasElementIcon(name: string): name is ElementType {
		return name in ICONS;
	}
</script>

<script lang="ts">
	let { type, size = 16 }: { type: ElementType; size?: number } = $props();
</script>

<svg
	class="element-icon"
	width={size}
	height={size}
	viewBox="0 0 16 16"
	fill="none"
	stroke="currentColor"
	stroke-width="1.25"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	{#if ICONS[type].tint}
		<path d={ICONS[type].tint} fill="currentColor" fill-opacity="0.25" stroke="none" />
	{/if}
	<path d={ICONS[type].line} />
</svg>

<style>
	.element-icon {
		flex-shrink: 0;
	}
</style>
