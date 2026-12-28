<script lang="ts" module>
	export type PageKind =
		| 'title'
		| 'synopsis'
		| 'treatment'
		| 'narrative'
		| 'hollywood'
		| 'indian'
		| 'cards'
		| 'cards-compact'
		| 'shoot'
		| 'fountain'
		| 'text';
</script>

<script lang="ts">
	// A small picture of a printed page, for the Export window. The page is
	// 100 × 141, the shape of A4.
	let {
		kind,
		title = '',
		number,
		cast = false
	}: {
		kind: PageKind;
		title?: string;
		/** Page number in the corner */
		number?: number;
		/** Show the line of names under scene headings */
		cast?: boolean;
	} = $props();

	const NAMES: Partial<Record<PageKind, string>> = {
		synopsis: 'Synopsis',
		treatment: 'Treatment',
		narrative: 'Narrative',
		cards: 'Scene cards',
		'cards-compact': 'Scene cards',
		shoot: 'Shoot list'
	};
	// Lines of prose, as [y, length]
	const PROSE = [46, 53, 60, 67, 80, 87, 94, 101, 114, 121].map(
		(y, i) => [y, i === 3 || i === 7 ? 44 : i === 9 ? 30 : 72] as const
	);
	let shortTitle = $derived(title.length > 16 ? title.slice(0, 15) + '…' : title);
</script>

<svg viewBox="0 0 100 141" aria-hidden="true">
	<rect class="paper" width="100" height="141" rx="1.5" />
	{#if number}<text class="number" x="88" y="12">{number}</text>{/if}

	{#if kind === 'title'}
		<text class="title" x="50" y="62">{shortTitle}</text>
		<path class="soft" d="M36 72H64M40 79H60" />
		<path class="soft" d="M14 122H38M14 128H32" />
	{:else if kind === 'hollywood'}
		{#each [18, 78] as y (y)}
			<path class="strong" d="M14 {y}H58" />
			{#if cast}<path class="warm" d="M14 {y + 6}H40" />{/if}
			<path class="soft" d="M14 {y + 12}H86M14 {y + 18}H72" />
			<path class="strong" d="M42 {y + 27}H58" />
			<path class="soft" d="M30 {y + 33}H70M34 {y + 39}H66" />
			<path class="soft" d="M14 {y + 48}H80" />
		{/each}
	{:else if kind === 'indian'}
		<path class="faint" d="M50 30V130" />
		{#each [18, 78] as y (y)}
			<path class="strong" d="M14 {y}H58" />
			{#if cast}<path class="warm" d="M14 {y + 6}H40" />{/if}
			<path class="soft" d="M14 {y + 14}H44M14 {y + 20}H44M14 {y + 26}H34" />
			<path class="strong" d="M62 {y + 32}H78" />
			<path class="soft" d="M56 {y + 38}H86M56 {y + 44}H78" />
		{/each}
	{:else if kind === 'cards'}
		<text class="name" x="14" y="24">{NAMES[kind]}</text>
		{#each [34, 68, 102] as y (y)}
			<rect class="box" x="14" {y} width="72" height="28" rx="2" />
			<path class="strong" d="M19 {y + 7}H50" />
			<path class="soft" d="M19 {y + 14}H78M19 {y + 20}H64" />
		{/each}
	{:else if kind === 'cards-compact'}
		<text class="name" x="14" y="24">{NAMES[kind]}</text>
		{#each [34, 50, 66, 82, 98, 114] as y (y)}
			<rect class="box" x="14" {y} width="72" height="12" rx="2" />
			<path class="strong" d="M19 {y + 6}H44" />
			<path class="soft" d="M56 {y + 6}H80" />
		{/each}
	{:else if kind === 'shoot'}
		<text class="name" x="14" y="24">{NAMES[kind]}</text>
		<rect class="bulb" x="14" y="34" width="14" height="14" rx="2" />
		<path class="strong" d="M34 41H66" />
		{#each [60, 72, 84, 96, 108, 120] as y (y)}
			<path class="soft" d="M14 {y}H20M26 {y}H62M72 {y}H86" />
		{/each}
	{:else if kind === 'fountain' || kind === 'text'}
		<g class="code">
			{#if kind === 'fountain'}<text x="12" y="20">Title: {shortTitle}</text>{/if}
			<text x="12" y="38">EXT. ചായക്കട - NIGHT</text>
			<text x="12" y="52">മഴ. രമേഷ് ഓടിവരുന്നു.</text>
			<text x={kind === 'fountain' ? 12 : 40} y="66">{kind === 'fountain' ? '@' : ''}രമേഷ്</text>
			<text x={kind === 'fountain' ? 12 : 28} y="74">ചേച്ചീ, ഒരു ചായ.</text>
			<text x={kind === 'fountain' ? 12 : 64} y="90">{kind === 'fountain' ? '> ' : ''}CUT TO:</text>
			<text x="12" y="108">INT. BUS - NIGHT</text>
			<text x="12" y="122">Empty seats.</text>
		</g>
	{:else}
		<text class="name" x="14" y="24">{NAMES[kind]}</text>
		{#each PROSE as [y, width] (y)}<path class="soft" d="M14 {y}h{width}" />{/each}
	{/if}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
	}
	.paper {
		fill: var(--page-bg);
	}
	path,
	.box {
		fill: none;
		stroke: var(--text-on-page);
		stroke-width: 2;
		stroke-linecap: round;
	}
	.soft {
		stroke-opacity: 0.28;
	}
	.faint,
	.box {
		stroke-width: 1;
		stroke-opacity: 0.28;
	}
	.warm {
		stroke: var(--page-day);
		stroke-opacity: 0.7;
	}
	.bulb {
		fill: var(--bulb);
	}
	text {
		fill: var(--text-on-page);
	}
	.title {
		font: 700 9px var(--display-font);
		text-anchor: middle;
	}
	.name {
		font: 700 8px var(--display-font);
	}
	.number {
		font:
			700 7px 'Courier Prime',
			monospace;
		text-anchor: end;
	}
	.code {
		font:
			400 5.6px 'Courier Prime',
			var(--display-font),
			monospace;
	}
</style>
