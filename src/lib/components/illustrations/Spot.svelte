<script lang="ts" module>
	export type SpotName =
		'page' | 'pages' | 'cards' | 'reel' | 'people' | 'place' | 'calendar' | 'episodes' | 'bus';
</script>

<script lang="ts">
	// Small drawings for empty states and notices, in the same line as the logo.
	let { name, width = 120 }: { name: SpotName; width?: number } = $props();
</script>

<svg
	class="drawing spot"
	{width}
	viewBox={name === 'bus' ? '0 170 450 280' : '0 0 160 120'}
	stroke-width={name === 'bus' ? 9 : 2.6}
	aria-hidden="true"
>
	{#if name === 'page'}
		<!-- a blank page, a pen and a glass of tea -->
		<path
			d="M34 96L42 22Q43 16 49 16C66 14 82 15 96 18Q102 19 101 25L94 99Q93 104 87 104C71 102 56 102 40 103Q33 103 34 96Z"
		/>
		<path class="faint" d="M54 34H78M52 46C62 44 74 47 88 45M51 58C60 56 68 59 76 57" />
		<path d="M112 104L108 74H138L134 104ZM109 84C118 80 127 88 137 84" />
		<path class="warm" d="M118 64C114 58 122 54 118 48M129 64C125 58 133 54 129 48" />
	{:else if name === 'pages'}
		<!-- a stack of blank pages, a heading waiting on the top one -->
		<path
			class="faint"
			d="M50 104L44 101L56 16L66 13M58 106C78 104 98 106 118 108L128 28Q129 22 123 21L120 20.5"
		/>
		<path
			d="M48 94L57 20Q58 14 64 14C81 12 97 13 111 16Q117 17 116 23L109 97Q108 102 102 102C86 100 70 100 54 101Q47 101 48 94Z"
		/>
		<path class="faint" stroke-dasharray="7 5" d="M66 32H102" />
		<path class="faint" d="M65 44H94M64 52H98M63 60H86" />
		<path class="warm" d="M124 92L145 58L152 62L131 96L123 100ZM141 64L148 68" />
	{:else if name === 'cards'}
		<!-- index cards, the top one with a few pencil marks -->
		<path class="faint" d="M38 34L42 22Q44 17 49 18L130 32Q136 33 135 39L127 84" />
		<path
			d="M22 98L25 42Q25 36 31 36C60 33 88 33 116 36Q122 36 122 42L125 98Q125 104 119 104C88 101 58 101 28 104Q22 104 22 98Z"
		/>
		<path d="M25 54C58 51 90 51 122 54" />
		<path class="faint" d="M35 45H72M35 66H104M35 76H92" />
		<path class="faint" stroke-dasharray="6 5" d="M35 89H62M70 89H92" />
		<path class="warm" d="M112 80L136 52L142 57L118 85L110 88ZM132 57L138 62" />
	{:else if name === 'reel'}
		<!-- one film reel, and room for the next two -->
		<path
			class="faint"
			stroke-dasharray="5 6"
			d="M96 30A30 30 0 0 1 96 90M122 32A28 28 0 0 1 122 88"
		/>
		<circle cx="58" cy="60" r="38" />
		<circle cx="58" cy="60" r="5" />
		<circle class="bulb" cx="58" cy="38" r="9.5" />
		<circle cx="77" cy="71" r="9.5" />
		<circle cx="39" cy="71" r="9.5" />
		<path d="M58 98C78 98 92 104 110 101C124 99 134 100 146 104" />
	{:else if name === 'people'}
		<circle cx="56" cy="40" r="15" />
		<path d="M42 36C44 24 66 20 71 34C62 36 50 33 42 36Z" />
		<path d="M28 102C28 74 38 62 56 62C74 62 84 74 84 102" />
		<circle cx="108" cy="48" r="13" />
		<path d="M95 50C92 32 122 28 122 50C124 60 122 66 120 70" />
		<path d="M94 76C98 72 103 70 109 70C125 70 132 82 132 102" />
		<path class="warm" d="M78 22H98Q102 22 102 18V12Q102 8 98 8H78Q74 8 74 12V26Z" />
	{:else if name === 'place'}
		<!-- a tiled house between palms -->
		<path
			d="M40 102V64M112 102V64M28 66L46 38Q48 35 52 35C70 32 84 32 100 35Q104 35 106 38L124 66C92 60 60 60 28 66Z"
		/>
		<path class="faint" d="M56 35L48 62M76 33V61M96 35L104 62" />
		<path d="M66 102V78H86V102M16 102H146" />
		<path
			d="M134 102C133 80 135 62 140 48M140 48C132 40 124 42 120 50M140 48C140 38 148 34 154 38M140 48C148 46 154 52 154 60"
		/>
		<circle class="bulb" cx="24" cy="26" r="9" />
	{:else if name === 'calendar'}
		<path
			d="M32 98L36 32Q36 26 42 26C66 23 92 23 118 26Q124 26 124 32L128 98Q128 104 122 104C94 101 66 101 38 104Q32 104 32 98Z"
		/>
		<path d="M35 46C64 43 96 43 125 46M56 18V32M104 18V32" />
		<path class="faint" d="M50 60H60M75 59H85M100 60H110M49 76H59M101 76H111M48 91H58M75 90H85" />
		<circle class="bulb" cx="80" cy="75" r="9" />
	{:else if name === 'episodes'}
		<path
			class="faint"
			d="M58 22C78 19 102 19 122 22Q127 22 127 27L130 70M46 34C68 31 92 31 112 34Q117 34 117 39L120 84"
		/>
		<path
			d="M28 100L32 52Q32 46 38 46C58 43 82 43 102 46Q108 46 108 52L112 100Q112 106 106 106C82 103 58 103 34 106Q28 106 28 100Z"
		/>
		<path class="warm" d="M62 62V88L84 75Z" />
	{:else}
		<path
			class="fill"
			d="M20 402V226Q20 196 50 194C150 186 290 186 384 194Q408 196 414 220L432 318Q434 326 434 336V402Q434 412 424 412H30Q20 412 20 402Z"
		/>
		<path
			d="M44 230H86V290H44ZM100 230H142V290H100ZM156 230H198V290H156ZM212 230H254V290H212ZM268 230H310V290H268Z"
		/>
		<path d="M44 260H310M20 318H326M20 336H326M326 412V226H374V412M326 318H374" />
		<path d="M388 226H396Q402 226 404 234L418 304H388Z" />
		<path d="M60 191V180H330V191" />
		<circle class="fill" cx="106" cy="412" r="30" />
		<circle cx="106" cy="412" r="11" />
		<circle class="fill" cx="290" cy="412" r="30" />
		<circle cx="290" cy="412" r="11" />
		<path d="M2 442H448" />
	{/if}
</svg>

<style>
	.spot {
		display: block;
		height: auto;
		color: var(--line);
	}
	.faint {
		opacity: 0.4;
	}
	.warm {
		stroke: var(--accent-warm);
	}
	.bulb {
		fill: var(--bulb);
	}
	.spot :global(.fill) {
		fill: var(--surface-float);
	}
</style>
