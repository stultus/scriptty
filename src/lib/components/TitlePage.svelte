<script lang="ts">
	import {
		fontsReady,
		setFrontPage,
		type FrontPageField,
		type FrontPageWords,
		type TextLine
	} from '$lib/frontPage';
	import { PAGE_HEIGHT, PAGE_WIDTH, svgUrl, type RibbonScene, type TitleArt } from '$lib/titleArt';
	import { documentStore } from '$lib/stores/documentStore.svelte';

	// The front page as it prints. frontPage.ts decides where everything goes;
	// this only shows it, and lets the writer click a line to change it.
	let {
		words,
		art,
		scenes = [],
		emptyTitle = 'Untitled',
		active = null,
		onPick
	}: {
		words: FrontPageWords;
		art: TitleArt;
		scenes?: RibbonScene[];
		emptyTitle?: string;
		/** The field being edited, marked on the page */
		active?: FrontPageField | null;
		/** Click words on the page to edit them */
		onPick?: (field: FrontPageField) => void;
	} = $props();

	let family = $derived(documentStore.currentFontFamily);
	// Text can only be measured once its font has loaded
	let loaded = $state('');
	$effect(() => {
		const name = family;
		void fontsReady(name).then(() => (loaded = name));
	});
	let page = $derived.by(() => {
		void loaded;
		return setFrontPage(words, family, art, scenes, emptyTitle);
	});
</script>

{#snippet text(line: TextLine)}
	<text
		x={line.x}
		y={line.y}
		font-size={line.size}
		font-weight={line.bold ? 700 : 400}
		fill={line.color}
		opacity={line.field === 'title' && !words.title.trim() ? 0.45 : 1}
		style:font-family={`'${family}'`}>{line.text}</text
	>
{/snippet}

<svg viewBox="0 0 {PAGE_WIDTH} {PAGE_HEIGHT}" class:ready={loaded === family} aria-hidden="true">
	<image href={svgUrl(page.art)} width={PAGE_WIDTH} height={PAGE_HEIGHT} />
	{#each page.lines as line, i (i)}
		{#if onPick}
			<!-- The form next to the page does the same for the keyboard -->
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
			<g class="part" class:active={active === line.field} onclick={() => onPick(line.field)}>
				<rect
					x={line.x - 5}
					y={line.y - line.size}
					width={line.width + 10}
					height={line.size * 1.36}
					rx="3"
					fill={line.color}
				/>
				{@render text(line)}
			</g>
		{:else}
			{@render text(line)}
		{/if}
	{/each}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		border-radius: 2px;
		background: #ffffff;
		box-shadow:
			0 0 0 1px var(--border-subtle),
			0 10px 30px var(--shadow-medium);
	}
	text {
		visibility: hidden;
		white-space: pre;
	}
	.ready text {
		visibility: visible;
	}
	.part {
		cursor: pointer;
	}
	.part rect {
		opacity: 0;
	}
	.part:hover rect {
		opacity: 0.1;
	}
	.active rect {
		opacity: 0.14;
	}
</style>
