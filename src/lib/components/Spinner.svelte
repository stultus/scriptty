<script lang="ts">
	// A film reel that turns while something takes a moment.
	let { size = 18 }: { size?: number } = $props();
</script>

<svg
	class="drawing reel"
	width={size}
	height={size}
	viewBox="0 0 20 20"
	stroke-width="1.6"
	aria-hidden="true"
>
	<circle cx="10" cy="10" r="8.5" />
	<circle class="hole" cx="10" cy="5.6" r="1.9" />
	<circle class="hole" cx="13.8" cy="12.2" r="1.9" />
	<circle class="hole" cx="6.2" cy="12.2" r="1.9" />
	<path d="M10 10H10.01" />
</svg>

<style>
	.reel {
		flex-shrink: 0;
		animation: turn 1.1s linear infinite;
	}
	.hole {
		fill: currentColor;
		stroke: none;
	}
	@keyframes turn {
		to {
			transform: rotate(360deg);
		}
	}
</style>
