<script lang="ts">
	// Small marks for how the writer is typing: a tile with the first letter of
	// the language, and the three Malayalam keyboards. The letters are drawn as
	// shapes, from Manjari, so they sit in the middle of the tile in every
	// browser engine; text of this size does not.
	import type { InputScheme } from '$lib/editor/input/InputModeManager';

	let {
		kind,
		on = false
	}: {
		kind: 'english' | 'malayalam' | InputScheme;
		/** The language in use: its tile is filled */
		on?: boolean;
	} = $props();

	const A =
		'M4.75 -10.9L0.46 -0.91C0.42 -0.83 0.39 -0.69 0.39 -0.59C0.39 -0.16 0.74 0.19 1.17 0.19C1.46 0.19 1.78 -0.03 1.89 -0.3L3.26 -3.47L7.71 -3.41L9.05 -0.3C9.16 -0.04 9.48 0.17 9.77 0.17C10.2 0.17 10.55 -0.18 10.55 -0.61C10.55 -0.7 10.52 -0.84 10.48 -0.93L6.19 -10.9C6.08 -11.16 5.75 -11.37 5.47 -11.37C5.18 -11.37 4.86 -11.16 4.75 -10.9ZM5.47 -8.61L7.03 -4.98L3.93 -5.02Z';
	const MALAYALAM_A =
		'M0.59 -3.9C0.59 -1.96 1.8 -0.5 3.21 0.12C3.3 0.16 3.45 0.2 3.54 0.2C3.97 0.2 4.32 -0.16 4.32 -0.59C4.32 -0.88 4.11 -1.2 3.84 -1.3C2.94 -1.7 2.15 -2.65 2.15 -3.89C2.15 -5.57 3.57 -6.84 5.13 -6.99C4.32 -6.12 3.81 -5.04 3.81 -3.66C3.81 -1.66 5.14 0.18 7.22 0.18C8.68 0.18 9.95 -0.9 9.95 -2.39C9.95 -3.09 9.62 -3.78 9.12 -4.22C9.34 -4.56 9.45 -4.92 9.45 -5.38C9.45 -6.01 9.18 -6.55 8.88 -6.96C10.48 -6.86 11.33 -5.81 11.33 -4.15L11.34 -0.58C11.34 -0.16 11.7 0.19 12.12 0.19C12.55 0.19 12.89 -0.16 12.9 -0.59L12.89 -4.15C12.89 -5.85 13.73 -6.98 15.45 -6.98C16.26 -6.98 16.93 -6.73 17.52 -6.33C17.43 -6.34 17.34 -6.34 17.24 -6.34C15.4 -6.34 13.98 -4.91 13.98 -3.03C13.98 -1.27 15.31 0.18 17.12 0.18C19.12 0.18 20.54 -1.67 20.54 -3.65C20.54 -6.38 18.19 -8.54 15.45 -8.54C13.9 -8.54 12.77 -7.85 12.09 -6.88C11.4 -7.83 10.23 -8.53 8.66 -8.53C8.14 -8.53 7.62 -8.44 7.12 -8.27C6.59 -8.48 6.02 -8.57 5.47 -8.57C2.85 -8.57 0.59 -6.53 0.59 -3.9ZM7.52 -3.24C8.01 -3.24 8.39 -2.85 8.39 -2.37C8.39 -1.79 7.82 -1.38 7.22 -1.38C6.05 -1.38 5.38 -2.51 5.38 -3.66C5.38 -4.94 6.1 -6.02 7.07 -6.55C7.41 -6.32 7.89 -5.85 7.89 -5.37C7.89 -5.06 7.63 -4.81 7.34 -4.8C6.92 -4.77 6.59 -4.43 6.59 -4.02C6.59 -3.59 6.95 -3.23 7.38 -3.23C7.43 -3.23 7.48 -3.24 7.52 -3.24ZM18.84 -3.15C18.84 -2.15 17.98 -1.38 17.12 -1.38C16.2 -1.38 15.55 -2.12 15.55 -3.05C15.55 -4.02 16.29 -4.78 17.23 -4.78C18.09 -4.78 18.84 -4.09 18.84 -3.15Z';
</script>

{#if kind === 'english' || kind === 'malayalam'}
	<svg class="tile" class:on width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
		<rect width="22" height="22" rx="6.5" />
		{#if kind === 'english'}
			<path d={A} transform="translate(6.08 15.93) scale(0.9)" />
		{:else}
			<path d={MALAYALAM_A} transform="translate(3.18 14.4) scale(0.74)" />
		{/if}
	</svg>
{:else if kind === 'mozhi'}
	<!-- English letters turn into Malayalam ones -->
	<svg width="54" height="22" viewBox="0 0 54 22" aria-hidden="true">
		<path d={A} transform="translate(0 16.6)" />
		<path class="line" d="M17 11H26M22.5 7.5L26 11L22.5 14.5" />
		<path d={MALAYALAM_A} transform="translate(32 15.2)" />
	</svg>
{:else}
	<svg width="34" height="22" viewBox="0 0 34 22" aria-hidden="true">
		<rect class="line" x="0.8" y="0.8" width="32.4" height="20.4" rx="5" />
		<path
			class="line"
			d="M6.5 6.5H6.51M11.75 6.5H11.76M17 6.5H17.01M22.25 6.5H22.26M27.5 6.5H27.51M6.5 11H6.51M11.75 11H11.76M17 11H17.01M22.25 11H22.26M27.5 11H27.51M11.5 15.5H22.5"
		/>
	</svg>
{/if}

<style>
	svg {
		display: block;
		flex-shrink: 0;
		fill: currentColor;
	}
	.line {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.tile rect {
		fill: color-mix(in srgb, currentColor 14%, transparent);
		transition: fill var(--motion-base) var(--motion-easing);
	}
	.on rect {
		fill: var(--accent);
	}
	.on path {
		fill: var(--text-on-accent);
	}
</style>
