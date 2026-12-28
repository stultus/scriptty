<script lang="ts">
	// The drawing beside each step. Drawings that show the app use its real
	// parts, so they never go out of date.
	import type { ArtName } from '$lib/guide/chapters';
	import { parseSceneMetas } from '$lib/sceneMeta';
	import ElementIcon, { type ElementType } from '../ElementIcon.svelte';
	import Icon, { type IconName } from '../Icon.svelte';
	import LightStrip from '../LightStrip.svelte';
	import SceneFrame from '../illustrations/SceneFrame.svelte';
	import ElementPractice from './ElementPractice.svelte';
	import Keys from './Keys.svelte';
	import MozhiPractice from './MozhiPractice.svelte';

	let { name }: { name: ArtName } = $props();

	const HEADINGS = [
		'EXT. ചായക്കട - NIGHT',
		'INT. ബസ് - NIGHT',
		'EXT. പുഴക്കര - DAWN',
		'INT. വീട് - DAY',
		'EXT. റോഡ് - DUSK',
		'EXT. വയൽ - DAY'
	];
	const scenes = parseSceneMetas(HEADINGS);
	const strip = scenes.map((meta, i) => ({
		key: String(i),
		number: i + 1,
		label: HEADINGS[i],
		light: meta.light,
		pages: [2, 1, 3, 2, 1.5, 2.5][i]
	}));
	const STAGES: { icon: IconName; label: string }[] = [
		{ icon: 'bulb', label: 'Idea' },
		{ icon: 'page', label: 'Synopsis' },
		{ icon: 'steps', label: 'Treatment' },
		{ icon: 'book', label: 'Narrative' }
	];
	const ELEMENTS: { type: ElementType; text: string }[] = [
		{ type: 'scene_heading', text: 'EXT. ചായക്കട - NIGHT' },
		{ type: 'action', text: 'മഴ. രമേഷ് കടയിലേക്ക് ഓടിക്കയറുന്നു.' },
		{ type: 'character', text: 'രമേഷ്' },
		{ type: 'parenthetical', text: '(ചിരിച്ചുകൊണ്ട്)' },
		{ type: 'dialogue', text: 'ചേച്ചീ, ഒരു ചായ.' },
		{ type: 'transition', text: 'CUT TO:' }
	];
</script>

{#if name === 'practice'}
	<ElementPractice />
{:else if name === 'mozhi'}
	<MozhiPractice />
{:else if name === 'toggle'}
	<div class="stack">
		<Keys combo="Ctrl+Space" large />
		<p class="mixed">രമേഷ് <span>Flat</span> ലേക്ക് നടന്നു</p>
	</div>
{:else if name === 'write'}
	<div class="paper script">
		{#each ELEMENTS as el (el.type)}
			<p class={el.type}><span class="tag"><ElementIcon type={el.type} /></span>{el.text}</p>
		{/each}
	</div>
{:else if name === 'names'}
	<div class="paper names">
		<p class="character">രമ<i class="caret"></i></p>
		<ul class="popup">
			<li class="on">രമേഷ്</li>
			<li>രാമൻ</li>
			<li>രമണി</li>
		</ul>
	</div>
{:else if name === 'style'}
	<div class="paper style">
		<div class="bubble"><b>B</b><i>I</i><u>U</u></div>
		<p>The bus left <mark>an hour ago</mark>.</p>
	</div>
{:else if name === 'find'}
	<div class="paper">
		<div class="search"><Icon name="search" size={16} />രമേഷ്<span>2 of 3</span></div>
		<p><mark>രമേഷ്</mark> looks at the road.</p>
		<p>Nobody sees <mark class="here">രമേഷ്</mark> leave.</p>
		<p><mark>രമേഷ്</mark> runs.</p>
	</div>
{:else if name === 'palette'}
	<div class="list">
		<div class="search"><Icon name="search" size={16} />ex<i class="caret"></i></div>
		<p class="on"><Icon name="share" />Export</p>
		<p><ElementIcon type="scene_heading" />EXT. ചായക്കട - NIGHT</p>
		<p><ElementIcon type="scene_heading" />EXT. പുഴക്കര - DAWN</p>
	</div>
{:else if name === 'sidebar'}
	<div class="list">
		{#each scenes.slice(0, 5) as meta, i (i)}
			<p class:on={i === 1}>
				<small>{i + 1}</small>
				<span class="thumb"><SceneFrame {meta} small /></span>
				<strong>{meta.place}</strong>
			</p>
		{/each}
	</div>
{:else if name === 'cards'}
	<div class="wide">
		<LightStrip scenes={strip} onpick={() => {}} />
		<div class="cards">
			{#each scenes.slice(0, 4) as meta, i (i)}
				<div class="card">
					<span><SceneFrame {meta} /></span>
					<strong>{meta.place}</strong>
				</div>
			{/each}
		</div>
	</div>
{:else if name === 'stages'}
	<ol class="stages">
		{#each STAGES as stage, i (stage.label)}
			<li style:--step={i}><span><Icon name={stage.icon} size={26} /></span>{stage.label}</li>
		{/each}
	</ol>
{:else if name === 'fonts'}
	<div class="stack fonts">
		<p style:font-family="Manjari">മഴ തോർന്നു<small>Manjari</small></p>
		<p style:font-family="'Noto Sans Malayalam'">മഴ തോർന്നു<small>Noto Sans Malayalam</small></p>
	</div>
{:else if name === 'dot'}
	<div class="stack">
		<p class="title">Last Bus<i class="dot"></i></p>
		<Keys combo="Cmd+S" large />
	</div>
{:else}
	<svg class="drawing art" viewBox="0 0 320 200" stroke-width="3" aria-hidden="true">
		{#if name === 'start'}
			<!-- A clapperboard, open, with a bulb above it -->
			<path class="fill" d="M84 96H236V166Q236 176 226 176H94Q84 176 84 166Z" />
			<path class="fill" d="M84 92L78 68L222 28L229 52Z" />
			<path d="M104 61L122 81M140 51L158 71M176 41L194 61" />
			<path class="faint" d="M104 122H190M104 140H216M104 158H160" />
			<circle class="bulb" cx="262" cy="42" r="11" />
			<path class="faint" d="M262 20V12M284 42H292M278 26L284 20M278 58L284 64" />
		{:else if name === 'malayalam'}
			<!-- Two keys make a letter -->
			<rect class="fill" x="34" y="62" width="58" height="62" rx="12" />
			<rect class="fill" x="102" y="62" width="58" height="62" rx="12" />
			<path
				d="M38 128Q40 136 48 136H78Q86 136 88 128M106 128Q108 136 116 136H146Q154 136 156 128"
			/>
			<path d="M178 96H206M198 86L208 96L198 106" />
			<circle class="bulb" cx="258" cy="96" r="38" />
			<text x="63" y="102">m</text><text x="131" y="102">a</text>
			<text class="big" x="258" y="112">മ</text>
		{:else if name === 'plan'}
			<!-- Cards pinned on a line -->
			<path class="faint" d="M10 44Q160 74 310 44" />
			<g transform="rotate(-4 66 100)">
				<rect class="fill" x="30" y="60" width="74" height="94" rx="6" />
				<path class="sun" d="M30 100H104V66Q104 60 98 60H36Q30 60 30 66Z" />
				<path d="M30 100Q50 82 66 98Q84 84 104 100" /><path
					class="faint"
					d="M42 118H90M42 134H76"
				/>
			</g>
			<g>
				<rect class="fill" x="123" y="68" width="74" height="94" rx="6" />
				<path class="dusk" d="M123 108H197V74Q197 68 191 68H129Q123 68 123 74Z" />
				<path d="M123 108H197M146 108V84H174V108M160 84V108" /><path
					class="faint"
					d="M135 126H183M135 142H165"
				/>
			</g>
			<g transform="rotate(4 254 100)">
				<rect class="fill" x="216" y="60" width="74" height="94" rx="6" />
				<path class="dark" d="M216 100H290V66Q290 60 284 60H222Q216 60 216 66Z" />
				<path d="M216 100Q236 86 254 100Q272 86 290 100" /><path
					class="faint"
					d="M228 118H276M228 134H256"
				/>
				<circle class="bulb plain" cx="272" cy="75" r="6" />
			</g>
			<path d="M66 48V64M160 54V74M254 48V64" />
		{:else if name === 'series'}
			<!-- Episodes, one behind the other -->
			<rect class="fill faint" x="112" y="30" width="150" height="96" rx="8" />
			<rect class="fill" x="86" y="48" width="150" height="96" rx="8" />
			<rect class="fill" x="58" y="68" width="150" height="100" rx="8" />
			<path class="faint" d="M58 88H208M58 148H208" />
			<path
				d="M70 78H76M92 78H98M114 78H120M136 78H142M158 78H164M180 78H186M70 158H76M92 158H98M114 158H120M136 158H142M158 158H164M180 158H186"
			/>
			<path class="bulb" d="M122 102V134L150 118Z" />
		{:else if name === 'share' || name === 'files'}
			<!-- A page goes out as a paper plane -->
			<path class="fill" d="M40 34H102L128 60V160Q128 168 120 168H48Q40 168 40 160Z" />
			<path d="M102 36V60H126" />
			<path class="faint" d="M56 82H110M56 100H100M56 118H110M56 136H86" />
			<path class="faint" stroke-dasharray="2 9" d="M144 142C176 160 196 136 190 112" />
			<path class="bulb" d="M176 92L292 40L250 140L224 108Z" />
			<path d="M224 108L292 40M224 108L222 138L238 124" />
		{:else if name === 'safe'}
			<!-- An umbrella over a page in the rain -->
			<path
				class="faint"
				d="M40 30L28 62M84 14L74 42M250 18L240 46M296 40L284 72M30 100L20 128M300 110L290 138"
			/>
			<path class="fill" d="M114 104H206V170Q206 178 198 178H122Q114 178 114 170Z" />
			<path class="faint" d="M130 126H188M130 142H176M130 158H160" />
			<path
				class="bulb"
				d="M66 86C70 40 114 24 160 24C206 24 250 40 254 86Q238 72 223 86Q207 72 191 86Q176 72 160 86Q144 72 129 86Q113 72 97 86Q82 72 66 86Z"
			/>
			<path d="M160 24V14M160 24C140 40 130 62 129 86M160 24C180 40 190 62 191 86M160 86V124" />
		{:else if name === 'keys'}
			<rect class="fill" x="30" y="50" width="260" height="104" rx="14" />
			<path
				d="M52 76H70M90 76H108M128 76H146M166 76H184M204 76H222M242 76H268M52 102H80M100 102H118M138 102H156M176 102H194M214 102H232M252 102H268"
			/>
			<path
				class="bulb"
				d="M102 120H218Q224 120 224 126V132Q224 138 218 138H102Q96 138 96 132V126Q96 120 102 120Z"
			/>
		{:else if name === 'paste'}
			<path class="faint" d="M30 44H116M30 64H100M30 84H120M30 104H92M30 124H112M30 144H84" />
			<path d="M136 96H164M156 86L166 96L156 106" />
			<path class="fill" d="M184 26H290V170H184Z" />
			<path d="M198 48H252M198 66H276M222 88H252M210 104H264M222 126H252M210 142H264" />
		{:else if name === 'margin'}
			<path class="fill" d="M50 22H190V178H50Z" />
			<path d="M68 48H130M68 112H124" /><path
				class="faint"
				d="M68 66H172M68 82H156M68 130H172M68 146H140"
			/>
			<path d="M212 48H284M212 66H270M212 112H278" />
			<circle class="bulb" cx="200" cy="48" r="4" /><circle class="bulb" cx="200" cy="112" r="4" />
		{:else if name === 'calendar'}
			<rect class="fill" x="70" y="38" width="180" height="136" rx="12" />
			<path d="M70 74H250M110 26V50M210 26V50" />
			<path
				class="faint"
				d="M96 100H106M132 100H142M178 100H188M214 100H224M96 126H106M178 126H188M214 126H224M96 152H106M132 152H142M178 152H188"
			/>
			<circle class="bulb" cx="137" cy="126" r="13" />
		{:else if name === 'bars'}
			<path d="M46 168H274" />
			<rect class="fill" x="66" y="104" width="34" height="64" rx="4" />
			<rect class="bulb" x="120" y="44" width="34" height="124" rx="4" />
			<rect class="fill" x="174" y="78" width="34" height="90" rx="4" />
			<rect class="fill" x="228" y="126" width="34" height="42" rx="4" />
		{:else if name === 'columns'}
			<path class="fill" d="M28 28H140V172H28ZM180 28H292V172H180Z" />
			<path d="M42 50H86M70 86H98M70 132H98M194 50H238" />
			<path
				class="faint"
				d="M42 66H126M58 98H110M62 110H106M58 144H110M194 70H230M194 84H226M194 116H230M194 130H222"
			/>
			<path class="faint" d="M236 62V156" />
			<path d="M246 70H280M246 84H272M246 116H280M246 130H276" />
		{:else if name === 'sections'}
			<path class="fill faint" d="M126 22H232V148H126Z" />
			<path class="fill" d="M106 36H212V162H106Z" />
			<path class="fill" d="M86 50H192V178H86Z" />
			<path d="M112 100H166" /><path class="faint" d="M122 116H156M126 128H152" />
			<circle class="bulb" cx="139" cy="78" r="8" />
		{/if}
	</svg>
{/if}

<style>
	.art {
		display: block;
		width: 100%;
		max-width: 440px;
		color: var(--line);
	}
	.fill {
		fill: var(--surface-float);
	}
	.faint {
		stroke-opacity: 0.4;
	}
	.bulb {
		fill: var(--bulb);
		stroke: var(--bulb-line, currentColor);
	}
	.plain {
		stroke: none;
	}
	.sun {
		fill: var(--frame-day);
	}
	.dusk {
		fill: var(--frame-dusk);
	}
	.dark {
		fill: var(--frame-night);
	}
	text {
		fill: currentColor;
		stroke: none;
		font: 700 26px var(--ui-font);
		text-anchor: middle;
	}
	text.big {
		fill: #0b1d5b;
		font-family: var(--display-font);
		font-size: 44px;
	}

	.paper,
	.list {
		position: relative;
		width: min(360px, 100%);
		padding: 28px 30px;
		border-radius: 3px;
		background: var(--page-bg);
		color: var(--text-on-page);
		box-shadow: 0 10px 30px var(--shadow-medium);
		font-family: 'Courier Prime', var(--display-font), monospace;
		font-size: 15px;
		line-height: 1.5;
	}
	.paper p + p {
		margin-top: 12px;
	}
	.script {
		padding-left: 58px;
	}
	.tag {
		position: absolute;
		left: 22px;
		color: #1f3fae;
	}
	.scene_heading,
	.character {
		font-weight: 700;
	}
	.character,
	.dialogue,
	.parenthetical {
		text-align: center;
	}
	.transition {
		text-align: right;
	}
	.caret {
		display: inline-block;
		width: 2px;
		height: 1.1em;
		vertical-align: text-bottom;
		background: currentColor;
	}
	.names {
		padding-bottom: 150px;
	}
	.popup {
		position: absolute;
		top: 58px;
		left: 50%;
		width: 180px;
		padding: 5px;
		border-radius: 10px;
		background: var(--surface-float);
		color: var(--text-primary);
		box-shadow: 0 6px 20px var(--shadow-heavy);
		list-style: none;
		transform: translateX(-50%);
	}
	.popup li {
		padding: 5px 12px;
		border-radius: 6px;
	}
	.popup .on {
		background: var(--accent);
		color: var(--text-on-accent);
	}
	.style {
		padding-top: 72px;
	}
	.bubble {
		position: absolute;
		top: 22px;
		left: 50%;
		display: flex;
		gap: 18px;
		padding: 6px 18px;
		border-radius: 10px;
		background: var(--surface-float);
		color: var(--text-primary);
		box-shadow: 0 4px 16px var(--shadow-heavy);
		font: 600 15px var(--ui-font);
	}
	mark {
		border-radius: 3px;
		background: #ffe08a;
		color: inherit;
	}
	mark.here {
		background: #ffb03b;
	}
	.search {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 16px;
		padding: 8px 12px;
		border-radius: 10px;
		background: var(--surface-float);
		color: var(--text-primary);
		box-shadow: 0 0 0 2px var(--accent);
		font: 400 15px var(--ui-font);
	}
	.search span {
		margin-left: auto;
		font-size: 12px;
		color: var(--text-muted);
	}

	.list {
		padding: 14px;
		border-radius: 16px;
		background: var(--surface-float);
		color: var(--text-primary);
		font-family: var(--ui-font);
	}
	.list p {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 8px 10px;
		border-radius: 10px;
	}
	.list p.on {
		background: var(--accent-muted);
	}
	.list small {
		width: 14px;
		color: var(--text-muted);
	}
	.list strong {
		font-family: var(--display-font);
	}
	.thumb {
		width: 58px;
		height: 38px;
		overflow: hidden;
		border-radius: 7px;
	}

	.wide {
		display: flex;
		flex-direction: column;
		gap: 20px;
		width: min(400px, 100%);
	}
	.cards {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 14px;
	}
	.card {
		overflow: hidden;
		border-radius: 12px;
		background: var(--surface-float);
		box-shadow: 0 4px 14px var(--shadow-soft);
	}
	.card span {
		display: block;
		height: 78px;
	}
	.card strong {
		display: block;
		padding: 10px 14px;
		font-family: var(--display-font);
	}

	.stages {
		display: flex;
		flex-direction: column;
		gap: 14px;
		list-style: none;
		color: var(--line);
		font: 700 19px var(--display-font);
	}
	.stages li {
		display: flex;
		align-items: center;
		gap: 18px;
		margin-left: calc(var(--step) * 34px);
	}
	.stages span {
		display: grid;
		place-items: center;
		width: 58px;
		height: 58px;
		border: 2px solid var(--line);
		border-radius: 50%;
		background: var(--surface-float);
	}
	.stages li:first-child span {
		background: var(--bulb);
		color: #0b1d5b;
	}

	.stack {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 40px;
		color: var(--line);
	}
	.mixed,
	.title {
		font: 700 26px/1.5 var(--display-font);
		text-align: center;
	}
	.mixed span {
		padding: 2px 8px;
		border-radius: 8px;
		background: var(--bulb);
		color: #0b1d5b;
	}
	.dot {
		display: inline-block;
		width: 14px;
		height: 14px;
		margin-left: 12px;
		border-radius: 50%;
		background: var(--bulb);
		vertical-align: middle;
	}
	.fonts p {
		font-size: 44px;
		line-height: 1.5;
		text-align: center;
	}
	.fonts small {
		display: block;
		font: 400 14px var(--ui-font);
	}
</style>
