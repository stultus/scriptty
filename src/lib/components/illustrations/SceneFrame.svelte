<script lang="ts">
	// A small drawing at the head of a scene, like a frame of a storyboard. It
	// shows only what the heading says for certain: outside is open sky, inside
	// is a wall with a window, and the colours follow the time of day. The shape
	// of the hills or the window comes from the letters of the place name, in any
	// language, so a place looks the same each time the story returns to it.
	import { placeNumbers, type SceneMeta } from '$lib/sceneMeta';

	/** `small` is for thumbnails: closer in, with a heavier line. */
	let { meta, small = false }: { meta: SceneMeta; small?: boolean } = $props();
	const uid = $props.id();

	/** A row of hills across the frame, as a smooth or a pointed line. */
	function ridge(next: () => number, base: number, height: number, count: number, sharp: boolean) {
		const step = 340 / count;
		let d = `M-10 ${base}`;
		for (let i = 0; i < count; i++) {
			const x = -10 + i * step;
			const peak = base - height * (0.45 + next() * 0.55);
			const at = x + step * (0.35 + next() * 0.3);
			const end = base - height * next() * 0.2;
			d += sharp
				? `L${at.toFixed(0)} ${peak.toFixed(0)}L${(x + step).toFixed(0)} ${end.toFixed(0)}`
				: `Q${at.toFixed(0)} ${(peak - height * 0.45).toFixed(0)} ${(x + step).toFixed(0)} ${end.toFixed(0)}`;
		}
		return d;
	}

	let art = $derived.by(() => {
		const next = placeNumbers(meta.place);
		const inside = meta.setting === 'INT';
		const kind = Math.floor(next() * 4);
		const x = 104 + next() * 64;
		// The part of the frame where the sky shows
		const pane = inside
			? [
					{ x, y: 16, w: 92, h: 60, arch: 0 },
					{ x: x + 8, y: 12, w: 62, h: 66, arch: 31 },
					{ x: x - 16, y: 22, w: 136, h: 46, arch: 0 },
					{ x, y: 14, w: 84, h: 64, arch: 0 }
				][kind]
			: meta.setting === 'INT_EXT'
				? { x: 112, y: 14, w: 110, h: 88, arch: 0 }
				: { x: 0, y: 0, w: 320, h: 120, arch: 0 };
		const open = pane.w === 320;
		const sharp = next() > 0.6;
		return {
			kind,
			pane,
			open,
			back: ridge(next, 84, 40, 2 + Math.floor(next() * 3), sharp),
			front: ridge(next, 106, 30, 2 + Math.floor(next() * 2), false),
			sun: open
				? { x: 196 + next() * 80, y: 34, r: 14 }
				: { x: pane.x + pane.w * 0.7, y: pane.y + 20, r: 9 },
			birds: next() > 0.5
		};
	});
	let pane = $derived(art.pane);
	let sun = $derived(art.sun);
	let paneShape = $derived(
		`M${pane.x} ${pane.y + pane.arch}` +
			(pane.arch
				? `A${pane.w / 2} ${pane.arch} 0 0 1 ${pane.x + pane.w} ${pane.y + pane.arch}`
				: `H${pane.x + pane.w}`) +
			`V${pane.y + pane.h}H${pane.x}Z`
	);
	// A thumbnail looks at the sun, the window or the door
	let smallBox = $derived(
		art.open ? `${Math.min(150, sun.x - 100)} 0 170 118` : `${pane.x + pane.w / 2 - 85} 0 170 118`
	);
	let bars = $derived.by(() => {
		const { x, y, w, h } = pane;
		const mid = `M${x + w / 2} ${y}V${y + h}`;
		return [
			`${mid}M${x} ${y + h / 2}H${x + w}`,
			mid,
			`M${x + w / 3} ${y}V${y + h}M${x + (w * 2) / 3} ${y}V${y + h}`,
			mid
		][art.kind];
	});
</script>

<svg
	class="drawing frame"
	data-light={meta.light ?? 'none'}
	viewBox={small ? smallBox : '0 0 320 120'}
	preserveAspectRatio="xMidYMax slice"
	stroke-width={small ? 1.6 : 2.2}
	aria-hidden="true"
>
	<defs>
		<clipPath id="{uid}-pane"><path d={paneShape} /></clipPath>
	</defs>

	{#if !art.open}
		<rect class="wall" width="320" height="120" />
	{/if}

	<g clip-path="url(#{uid}-pane)">
		<rect class="sky" width="320" height="120" />
		{#if meta.light === 'night'}
			<path
				class="star"
				d="M{sun.x - 58} {sun.y - 8}h.1M{sun.x - 32} {sun.y + 12}h.1M{sun.x - 100} {sun.y +
					4}h.1M{sun.x - 146} {sun.y - 12}h.1M{sun.x + 30} {sun.y - 10}h.1M{sun.x - 190} {sun.y +
					8}h.1"
			/>
			<path
				class="orb"
				d="M{sun.x} {sun.y - sun.r}a{sun.r} {sun.r} 0 1 0 {sun.r} {sun.r * 1.2}a{sun.r *
					0.85} {sun.r * 0.85} 0 0 1 {-sun.r} {-sun.r * 1.2}z"
			/>
		{:else if meta.light === 'day'}
			<circle class="orb" cx={sun.x} cy={sun.y} r={sun.r} />
		{:else if meta.light}
			<!-- Low sun at dawn and dusk -->
			<circle class="orb" cx={sun.x} cy={sun.y + (art.open ? 28 : 18)} r={sun.r * 1.35} />
		{/if}
		{#if art.open || meta.setting === 'INT_EXT'}
			<path class="far" d="{art.back}V130H-10Z" />
			<path class="near" d="{art.front}V130H-10Z" />
			{#if art.open && art.birds && meta.light && meta.light !== 'night'}
				<path
					class="faint"
					d="M118 30Q123 24 128 29Q133 24 138 30M146 42Q150 37 154 41Q158 37 162 42"
				/>
			{/if}
		{:else}
			<path
				class="far"
				d="M-10 {pane.y + pane.h - 8}Q{pane.x + 30} {pane.y + pane.h - 30} 330 {pane.y +
					pane.h -
					4}V130H-10Z"
			/>
		{/if}
	</g>

	{#if meta.setting === 'INT'}
		<!-- Light from the window falls on the floor -->
		<path
			class="glow"
			d="M{pane.x - 6} 98H{pane.x + pane.w - 6}L{pane.x + pane.w - 34} 120H{pane.x - 34}Z"
		/>
		<path d={paneShape} />
		<path d={bars} />
		<path d="M{pane.x - 8} {pane.y + pane.h}H{pane.x + pane.w + 8}M0 96H320" />
	{:else if meta.setting === 'INT_EXT'}
		<!-- Seen through an open door -->
		<path class="glow" d="M112 102H222L250 120H84Z" />
		<path d="M112 102V14H222V102M0 102H112M222 102H320" />
		<path class="wall" style="stroke: currentColor" d="M222 14L262 6V114L222 102Z" />
		<path d="M252 62V68" />
	{/if}
</svg>

<style>
	/* The same line at every size */
	.frame :global(*) {
		vector-effect: non-scaling-stroke;
	}
	.frame {
		display: block;
		width: 100%;
		height: 100%;
		color: var(--frame-line);
	}
	.frame[data-light='dawn'] {
		--frame-sky: var(--frame-dawn);
		--frame-wall: var(--frame-dawn-wall);
		--orb: var(--frame-low-sun);
	}
	.frame[data-light='day'] {
		--frame-sky: var(--frame-day);
		--frame-wall: var(--frame-day-wall);
		--orb: var(--bulb);
	}
	.frame[data-light='dusk'] {
		--frame-sky: var(--frame-dusk);
		--frame-wall: var(--frame-dusk-wall);
		--orb: var(--frame-low-sun);
	}
	.frame[data-light='night'] {
		--frame-sky: var(--frame-night);
		--frame-wall: var(--frame-night-wall);
		--frame-line: #ffffff;
		--orb: #ffedb3;
	}
	.frame[data-light='none'] {
		--frame-sky: var(--frame-none);
		--frame-wall: var(--frame-none);
		--orb: transparent;
	}
	.sky {
		fill: var(--frame-sky);
		stroke: none;
	}
	.wall {
		fill: var(--frame-wall);
		stroke: none;
	}
	.far {
		fill: color-mix(in srgb, var(--frame-sky) 80%, var(--frame-line));
		stroke: none;
		opacity: 0.5;
	}
	.near {
		fill: var(--frame-wall);
	}
	.glow {
		fill: var(--orb);
		stroke: none;
		opacity: 0.3;
	}
	.orb {
		fill: var(--orb);
		stroke: none;
	}
	.star {
		stroke: #ffffff;
		stroke-width: 2.6;
		opacity: 0.75;
	}
	.faint {
		opacity: 0.4;
	}
</style>
