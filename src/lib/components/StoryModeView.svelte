<script lang="ts">
	// The story before the script. Four stages, each longer than the last:
	// an idea, a synopsis, a treatment and the full narrative. The stages sit
	// beside the page and nothing but the writing is on it.
	import Icon, { type IconName } from './Icon.svelte';
	import { documentStore } from '$lib/stores/documentStore.svelte';
	import { typeMalayalam } from '$lib/editor/input/typeMalayalam';

	type StoryField = 'idea' | 'synopsis' | 'treatment' | 'narrative';
	const stages: {
		id: StoryField;
		label: string;
		icon: IconName;
		about: string;
		placeholder: string;
	}[] = [
		{
			id: 'idea',
			label: 'Idea',
			icon: 'bulb',
			about: 'The film in one to three lines',
			placeholder: 'Who is it about, what do they want, and what stands in the way?'
		},
		{
			id: 'synopsis',
			label: 'Synopsis',
			icon: 'page',
			about: 'Beginning, middle and end, in 300 to 800 words',
			placeholder: 'Tell the whole story in prose, including how it ends.'
		},
		{
			id: 'treatment',
			label: 'Treatment',
			icon: 'steps',
			about: 'Scene by scene, every beat',
			placeholder: 'Walk through the film scene by scene, in the present tense.'
		},
		{
			id: 'narrative',
			label: 'Narrative',
			icon: 'book',
			about: 'The full story, written freely',
			placeholder: 'Write it as a story. There is no format to follow here.'
		}
	];

	// Come back to the stage that was open last time
	const TAB_KEY = 'scriptty-story-tab';
	function initialStage(): StoryField {
		if (typeof localStorage === 'undefined') return 'idea';
		const stored = localStorage.getItem(TAB_KEY);
		return stages.find((s) => s.id === stored)?.id ?? 'idea';
	}
	let active = $state<StoryField>(initialStage());
	$effect(() => {
		if (typeof localStorage !== 'undefined') localStorage.setItem(TAB_KEY, active);
	});
	let stage = $derived(stages.find((s) => s.id === active) ?? stages[0]);

	// Reads the active story: the film's, or the open episode's in a series
	let story = $derived(documentStore.activeStory);
	function textOf(field: StoryField): string {
		return story?.[field] ?? '';
	}
	function update(field: StoryField, value: string) {
		const s = documentStore.activeStory;
		if (s) {
			s[field] = value;
			documentStore.markDirty();
		}
	}
	function wordsIn(field: StoryField): number {
		return textOf(field).trim().split(/\s+/).filter(Boolean).length;
	}

	// Up and Down move between the stages, as in any set of tabs
	let tabsEl = $state<HTMLDivElement | null>(null);
	function handleTabKey(event: KeyboardEvent) {
		const at = stages.findIndex((s) => s.id === active);
		let next: number;
		if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (at + 1) % stages.length;
		else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft')
			next = (at + stages.length - 1) % stages.length;
		else return;
		event.preventDefault();
		active = stages[next].id;
		tabsEl?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
	}

	/** Keep the text box as tall as its text. CSS `field-sizing` would do this
	 *  but not every system WebView has it. */
	function autoGrow(node: HTMLTextAreaElement, _value: string) {
		const fit = () => {
			node.style.height = 'auto';
			node.style.height = `${node.scrollHeight}px`;
		};
		queueMicrotask(fit);
		window.addEventListener('resize', fit);
		return { update: fit, destroy: () => window.removeEventListener('resize', fit) };
	}
</script>

<div class="story-mode">
	<div class="desk">
		<div
			class="stages"
			role="tablist"
			tabindex="-1"
			aria-label="Story sections"
			bind:this={tabsEl}
			onkeydown={handleTabKey}
		>
			{#each stages as s (s.id)}
				{@const count = wordsIn(s.id)}
				<button
					type="button"
					role="tab"
					id="story-tab-{s.id}"
					class="stage"
					class:active={active === s.id}
					class:written={count > 0}
					aria-selected={active === s.id}
					aria-controls="story-page"
					tabindex={active === s.id ? 0 : -1}
					onclick={() => (active = s.id)}
				>
					<span class="mark"><Icon name={s.icon} size={18} /></span>
					<span class="words">
						<span class="label">{s.label}</span>
						<span class="count"
							>{count === 0
								? 'Not started'
								: `${count.toLocaleString('en-IN')} ${count === 1 ? 'word' : 'words'}`}</span
						>
					</span>
				</button>
			{/each}
		</div>

		<div class="page" id="story-page" role="tabpanel" aria-labelledby="story-tab-{active}">
			<h1 class="display-title">{stage.label}</h1>
			<p class="about">{stage.about}</p>
			{#key active}
				<textarea
					class="prose"
					class:lead={active === 'idea'}
					aria-label={stage.label}
					placeholder={stage.placeholder}
					value={textOf(active)}
					use:autoGrow={textOf(active)}
					oninput={(e) => update(active, e.currentTarget.value)}
					onkeydown={typeMalayalam}></textarea>
			{/key}
		</div>

		<!-- The idea stays in view while the longer stages are written -->
		<aside class="reminder">
			{#if active !== 'idea' && textOf('idea').trim()}
				<h2><Icon name="bulb" size={14} />Your idea</h2>
				<p>{textOf('idea')}</p>
			{/if}
		</aside>
	</div>
</div>

<style>
	.story-mode {
		flex: 1;
		width: 100%;
		height: 100%;
		overflow: hidden auto;
		background: var(--surface-base);
	}
	/* The page is where the script page is, so nothing jumps between views */
	.desk {
		display: grid;
		grid-template-columns: minmax(0, 1fr) var(--page-width) minmax(0, 1fr);
		align-items: start;
		min-height: 100%;
		padding: 40px 0;
	}

	.stages {
		position: sticky;
		top: 64px;
		justify-self: end;
		display: flex;
		flex-direction: column;
		width: 212px;
		margin-right: 28px;
	}
	.stage {
		position: relative;
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 10px 12px 10px 8px;
		border: none;
		border-radius: var(--radius-lg);
		background: none;
		color: var(--text-secondary);
		font-family: var(--ui-font);
		text-align: left;
		cursor: pointer;
	}
	.stage:hover {
		background: var(--surface-hover);
	}
	/* The thread from one stage to the next */
	.stage:not(:last-child)::after {
		content: '';
		position: absolute;
		top: calc(50% + 24px);
		left: 28px;
		width: 2px;
		height: calc(100% - 48px);
		min-height: 14px;
		border-radius: 1px;
		background: var(--border-medium);
	}
	.stage.written:not(:last-child)::after {
		background: var(--accent);
	}
	.stage + .stage {
		margin-top: 14px;
	}
	.mark {
		display: grid;
		place-items: center;
		flex: 0 0 42px;
		height: 42px;
		border: 2px solid var(--border-medium);
		border-radius: 50%;
		background: var(--surface-base);
		color: var(--text-muted);
	}
	.stage.written .mark {
		border-color: var(--accent);
		color: var(--accent);
	}
	.stage.active .mark {
		border-color: var(--accent);
		background: var(--accent);
		color: var(--text-on-accent);
	}
	.words {
		display: flex;
		flex-direction: column;
	}
	.label {
		font-family: var(--display-font);
		font-size: 16px;
		line-height: 1.4;
	}
	.stage.active .label {
		font-weight: 700;
		color: var(--text-primary);
	}
	.count {
		font-size: 12px;
		color: var(--text-muted);
	}

	.page {
		min-height: calc(100vh - 146px);
		padding: 64px 72px 40vh;
		border-radius: 2px;
		background: var(--page-bg);
		color: var(--text-on-page);
		box-shadow:
			inset 0 1px 0 var(--page-edge-highlight),
			0 1px 2px var(--page-shadow-close),
			0 12px 32px var(--page-shadow);
	}
	.page .display-title {
		font-size: 30px;
		color: var(--text-on-page);
	}
	.about {
		margin: 2px 0 32px;
		font-size: 13px;
		color: var(--text-on-page-muted);
	}
	/* Prose, not script: the writer's own font at a reading size */
	.prose {
		display: block;
		width: 100%;
		min-height: 200px;
		padding: 0;
		border: none;
		outline: none;
		resize: none;
		overflow: hidden;
		overflow-wrap: anywhere;
		background: none;
		color: var(--text-on-page);
		font-family: var(--display-font);
		font-size: calc(16px * var(--page-scale));
		line-height: 1.85;
	}
	.prose.lead {
		font-size: calc(21px * var(--page-scale));
		line-height: 1.7;
	}
	.prose::placeholder {
		color: var(--text-on-page-muted);
		opacity: 1;
	}

	.reminder {
		position: sticky;
		top: 104px;
		max-width: 250px;
		margin-left: 28px;
	}
	.reminder h2 {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-bottom: 6px;
		font-size: 12px;
		font-weight: 600;
		color: var(--text-muted);
	}
	.reminder p {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 12;
		line-clamp: 12;
		font-family: var(--display-font);
		font-size: 14px;
		line-height: 1.7;
		white-space: pre-line;
		color: var(--text-secondary);
	}

	/* Narrower windows: the stages go above the page */
	@media (max-width: 1180px) {
		.desk {
			grid-template-columns: minmax(0, 680px);
			justify-content: center;
			gap: 20px;
			padding: 24px 20px;
		}
		.stages {
			position: static;
			justify-self: stretch;
			flex-direction: row;
			width: auto;
			margin: 0;
		}
		.stage {
			flex: 1;
			gap: 10px;
			padding: 6px 8px;
		}
		.stage + .stage {
			margin: 0;
		}
		.stage:not(:last-child)::after {
			display: none;
		}
		.mark {
			flex-basis: 36px;
			height: 36px;
		}
		.reminder {
			display: none;
		}
	}
</style>
