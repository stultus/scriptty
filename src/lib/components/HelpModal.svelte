<script lang="ts">
	// The guide: a short course. The home page shows the chapters, and each
	// chapter goes one step at a time. The words are in $lib/guide/chapters.ts.
	import { onMount, tick } from 'svelte';
	import { getVersion } from '@tauri-apps/api/app';
	import { focusTrap } from '$lib/actions/focusTrap';
	import { chapters, shortcuts, type Chapter } from '$lib/guide/chapters';
	import Icon from './Icon.svelte';
	import GuideArt from './guide/GuideArt.svelte';
	import Keys, { keyNames } from './guide/Keys.svelte';
	import Rich from './guide/Rich.svelte';
	import TeaShopScene from './illustrations/TeaShopScene.svelte';
	import { themeStore } from '$lib/stores/themeStore.svelte';

	let {
		open = $bindable(false),
		onShowAbout
	}: {
		open: boolean;
		onShowAbout?: () => void;
	} = $props();

	let version = $state('');
	onMount(async () => {
		try {
			version = await getVersion();
		} catch {
			version = '';
		}
	});

	// ─── Where the reader is ───
	let page = $state<'home' | 'chapter' | 'keys'>('home');
	let chapterIndex = $state(0);
	let stepIndex = $state(0);
	let chapter = $derived(chapters[chapterIndex]);
	let step = $derived(chapter.steps[stepIndex]);
	let nextChapter = $derived<Chapter | undefined>(chapters[chapterIndex + 1]);
	let atEnd = $derived(stepIndex === chapter.steps.length - 1);

	// ─── What has been read ───
	// For each chapter, how many of its steps have been opened
	const READ_KEY = 'scriptty-guide-read';
	function loadRead(): Record<string, number> {
		if (typeof localStorage === 'undefined') return {};
		try {
			const saved: unknown = JSON.parse(localStorage.getItem(READ_KEY) ?? '{}');
			return saved && typeof saved === 'object' ? (saved as Record<string, number>) : {};
		} catch {
			return {};
		}
	}
	let read = $state(loadRead());
	function stepsRead(c: Chapter): number {
		return Math.min(read[c.id] ?? 0, c.steps.length);
	}

	let bodyEl = $state<HTMLDivElement | null>(null);
	async function show(where: 'home' | 'chapter' | 'keys', atChapter = 0, atStep = 0) {
		page = where;
		chapterIndex = atChapter;
		stepIndex = atStep;
		if (where === 'chapter') {
			const id = chapters[atChapter].id;
			read[id] = Math.max(read[id] ?? 0, atStep + 1);
			localStorage.setItem(READ_KEY, JSON.stringify(read));
		}
		await tick();
		if (bodyEl) bodyEl.scrollTop = 0;
		// The button that was pressed may be gone; keep the keyboard in the guide
		bodyEl?.focus({ preventScroll: true });
	}
	function openChapter(index: number) {
		const c = chapters[index];
		const done = stepsRead(c);
		// Carry on from the first unread step; a finished chapter starts again
		show('chapter', index, done < c.steps.length ? done : 0);
	}
	function forward() {
		if (!atEnd) show('chapter', chapterIndex, stepIndex + 1);
		else if (nextChapter) show('chapter', chapterIndex + 1, 0);
		else show('home');
	}
	function back() {
		if (stepIndex > 0) show('chapter', chapterIndex, stepIndex - 1);
		else show('home');
	}

	// ─── Finding a shortcut ───
	let query = $state('');
	let foundShortcuts = $derived.by(() => {
		const wanted = query.trim().toLowerCase();
		if (!wanted) return shortcuts;
		return shortcuts
			.map((g) => ({
				...g,
				items: g.items.filter((s) =>
					`${s.does} ${s.keys} ${keyNames(s.keys).join(' ')} ${g.group}`
						.toLowerCase()
						.includes(wanted)
				)
			}))
			.filter((g) => g.items.length > 0);
	});

	function close() {
		open = false;
		page = 'home';
		query = '';
	}
	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			if (page === 'home') close();
			else show('home');
		} else if (page === 'chapter' && event.key === 'ArrowRight') forward();
		else if (page === 'chapter' && event.key === 'ArrowLeft') back();
	}
</script>

{#if open}
	<div
		class="modal-backdrop"
		onclick={(e) => {
			if (e.target === e.currentTarget) close();
		}}
		onkeydown={handleKeydown}
		role="dialog"
		aria-modal="true"
		aria-labelledby="help-title"
		tabindex="-1"
	>
		<div class="guide" use:focusTrap>
			<header class="bar">
				{#if page !== 'home'}
					<button type="button" class="quiet" onclick={() => show('home')}
						><Icon name="grid" />All chapters</button
					>
				{/if}
				<button type="button" class="quiet square" onclick={close} aria-label="Close help"
					><Icon name="close" /></button
				>
			</header>

			<div class="body" bind:this={bodyEl} tabindex="-1">
				{#if page === 'home'}
					<section class="hero">
						<div class="hero-words">
							<h1 id="help-title" class="display-title">How to use Scriptty</h1>
							<p>Short lessons, one idea at a time. Start anywhere.</p>
						</div>
						<div class="hero-scene"><TeaShopScene night={themeStore.isDark} /></div>
					</section>

					<ul class="chapters">
						{#each chapters as c, i (c.id)}
							{@const done = stepsRead(c)}
							<li>
								<button type="button" class="chapter" onclick={() => openChapter(i)}>
									<span class="cover"><GuideArt name={c.art === 'write' ? 'paste' : c.art} /></span>
									<span class="chapter-title">{c.title}</span>
									<span class="chapter-about">{c.about}</span>
									<span class="progress">
										{#if done === c.steps.length}
											<Icon name="check" size={14} />Done
										{:else}
											<span class="pips" aria-hidden="true"
												>{#each c.steps as s, n (s.title)}<i class:on={n < done}></i>{/each}</span
											>
											{done === 0 ? `${c.steps.length} steps` : `${done} of ${c.steps.length}`}
										{/if}
									</span>
								</button>
							</li>
						{/each}
						<li>
							<button type="button" class="chapter" onclick={() => show('keys')}>
								<span class="cover"><GuideArt name="keys" /></span>
								<span class="chapter-title">Keyboard shortcuts</span>
								<span class="chapter-about">All of them, on one page</span>
							</button>
						</li>
					</ul>

					<footer class="about">
						<button
							type="button"
							onclick={() => {
								close();
								onShowAbout?.();
							}}>About Scriptty</button
						>
						{#if version}<span>Version {version}</span>{/if}
					</footer>
				{:else if page === 'chapter'}
					<div class="lesson">
						<div class="stage">
							{#key step}<GuideArt name={step.art} />{/key}
						</div>
						<div class="words">
							<p class="from">{chapter.title}</p>
							<h1 id="help-title" class="display-title" aria-live="polite">{step.title}</h1>
							{#each step.text as text (text)}<p><Rich {text} /></p>{/each}
							{#if step.more}
								{#key step}
									<details>
										<summary><Icon name="down" size={14} />More about this</summary>
										<ul>
											{#each step.more as text (text)}<li><Rich {text} /></li>{/each}
										</ul>
									</details>
								{/key}
							{/if}
						</div>
					</div>
				{:else}
					<section class="keys-page">
						<h1 id="help-title" class="display-title">Keyboard shortcuts</h1>
						<label class="find">
							<Icon name="search" />
							<input type="text" placeholder="Find a shortcut" bind:value={query} />
						</label>
						<div class="groups">
							{#each foundShortcuts as g (g.group)}
								<div class="group">
									<h2>{g.group}</h2>
									<dl>
										{#each g.items as s (s.keys)}
											<div>
												<dt>{s.does}</dt>
												<dd><Keys combo={s.keys} /></dd>
											</div>
										{/each}
									</dl>
								</div>
							{:else}
								<p>No shortcut matches “{query.trim()}”.</p>
							{/each}
						</div>
					</section>
				{/if}
			</div>

			{#if page === 'chapter'}
				<footer class="steps">
					<button type="button" class="quiet" onclick={back}
						><Icon name="left" />{stepIndex > 0 ? 'Back' : 'All chapters'}</button
					>
					<div class="dots">
						{#each chapter.steps as s, i (s.title)}
							<button
								type="button"
								class:on={i === stepIndex}
								aria-label="Step {i + 1}: {s.title}"
								aria-current={i === stepIndex ? 'step' : undefined}
								title={s.title}
								onclick={() => show('chapter', chapterIndex, i)}
							></button>
						{/each}
					</div>
					<button type="button" class="next" onclick={forward}
						>{!atEnd ? 'Next' : nextChapter ? nextChapter.title : 'Finish'}<Icon
							name={atEnd && !nextChapter ? 'check' : 'right'}
						/></button
					>
				</footer>
			{/if}
		</div>
	</div>
{/if}

<style>
	.modal-backdrop {
		position: fixed;
		inset: 0;
		z-index: var(--modal-z);
		display: grid;
		place-items: center;
		background: var(--backdrop);
		backdrop-filter: var(--backdrop-blur);
	}
	.guide {
		position: relative;
		display: flex;
		flex-direction: column;
		width: min(1240px, 100vw - 56px);
		height: min(860px, 100vh - 56px);
		overflow: hidden;
		border-radius: 20px;
		background: var(--surface-float);
		color: var(--text-primary);
		box-shadow: var(--modal-shadow);
		font-family: var(--ui-font);
		animation: arrive var(--modal-anim-duration) ease-out;
	}
	@keyframes arrive {
		from {
			opacity: 0;
			transform: scale(0.98);
		}
	}
	.bar {
		position: absolute;
		inset: 16px 16px auto;
		z-index: 2;
		display: flex;
		pointer-events: none;
	}
	.bar button {
		pointer-events: auto;
	}
	.square {
		margin-left: auto;
	}
	.quiet {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 38px;
		padding: 0 14px 0 11px;
		border: none;
		border-radius: 10px;
		background: var(--surface-float);
		color: var(--text-secondary);
		font: 600 14px var(--ui-font);
		cursor: pointer;
	}
	.quiet:hover {
		background: var(--surface-hover);
		color: var(--text-primary);
	}
	.square {
		width: 38px;
		padding: 0;
		justify-content: center;
	}
	.body {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		outline: none;
	}

	/* ─── Chapters ─── */
	.hero {
		position: relative;
		display: flex;
		align-items: center;
		height: 248px;
		overflow: hidden;
		background: var(--sky);
		color: var(--line);
	}
	.hero-words {
		position: relative;
		z-index: 1;
		padding-left: 56px;
	}
	.hero .display-title {
		font-size: 40px;
		color: var(--line);
	}
	.hero p {
		margin-top: 6px;
		font-size: 17px;
	}
	.hero-scene {
		position: absolute;
		right: -40px;
		bottom: 0;
		width: 640px;
	}
	.chapters {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 40px 28px;
		padding: 44px 56px 24px;
		list-style: none;
	}
	.chapter {
		display: flex;
		flex-direction: column;
		width: 100%;
		padding: 0;
		border: none;
		background: none;
		color: inherit;
		font-family: inherit;
		text-align: left;
		cursor: pointer;
	}
	.cover {
		display: grid;
		place-items: center;
		height: 156px;
		margin-bottom: 14px;
		padding: 14px;
		border-radius: 16px;
		background: var(--sky);
		transition: background var(--motion-base) ease;
	}
	.cover :global(.art) {
		max-width: 205px;
		transition: transform var(--motion-slow) ease;
	}
	.chapter:hover .cover :global(.art) {
		transform: scale(1.06);
	}
	.chapter:focus-visible {
		outline: none;
	}
	.chapter:focus-visible .cover {
		box-shadow: 0 0 0 3px var(--accent);
	}
	.chapter-title {
		font: 700 18px/1.4 var(--display-font);
	}
	.chapter-about {
		font-size: 14px;
		color: var(--text-secondary);
	}
	.progress {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-top: 8px;
		font-size: 12px;
		color: var(--text-muted);
	}
	.pips {
		display: flex;
		gap: 3px;
	}
	.pips i {
		width: 14px;
		height: 5px;
		border-radius: 3px;
		background: var(--border-medium);
	}
	.pips .on {
		background: var(--accent);
	}
	.about {
		display: flex;
		align-items: center;
		gap: 16px;
		padding: 16px 56px 36px;
		font-size: 13px;
		color: var(--text-muted);
	}
	.about button {
		padding: 0;
		border: none;
		background: none;
		color: var(--accent);
		font: 600 13px var(--ui-font);
		cursor: pointer;
	}

	/* ─── One step ─── */
	.lesson {
		display: grid;
		grid-template-columns: 1fr 1fr;
		min-height: 100%;
	}
	.stage {
		display: grid;
		place-items: center;
		padding: 72px 40px 40px;
		background: var(--sky);
	}
	.words {
		align-self: center;
		max-width: 520px;
		padding: 72px 56px 40px;
	}
	.from {
		margin-bottom: 8px;
		font-size: 14px;
		color: var(--text-muted);
	}
	.words .display-title {
		margin-bottom: 20px;
		font-size: 34px;
		line-height: 1.25;
	}
	.words > p:not(.from) {
		margin-bottom: 14px;
		font-size: 17px;
		line-height: 1.7;
		color: var(--text-secondary);
	}
	.words :global(strong) {
		color: var(--text-primary);
	}
	details {
		margin-top: 24px;
	}
	summary {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		color: var(--accent);
		font-size: 14px;
		font-weight: 600;
		list-style: none;
		cursor: pointer;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	details[open] summary :global(svg) {
		transform: rotate(180deg);
	}
	details ul {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin-top: 14px;
		padding-left: 18px;
		font-size: 15px;
		line-height: 1.65;
		color: var(--text-secondary);
	}

	.steps {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		padding: 14px 20px;
		border-top: 1px solid var(--border-subtle);
	}
	.steps .quiet {
		justify-self: start;
	}
	.dots {
		display: flex;
	}
	.dots button {
		padding: 9px 4px;
		border: none;
		background: none;
		cursor: pointer;
	}
	.dots button::before {
		content: '';
		display: block;
		width: 10px;
		height: 10px;
		border-radius: 5px;
		background: var(--border-medium);
		transition: width var(--motion-base) ease;
	}
	.dots button:hover::before {
		background: var(--text-muted);
	}
	.dots .on::before {
		width: 28px;
		background: var(--accent);
	}
	.next {
		justify-self: end;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 42px;
		padding: 0 16px 0 20px;
		border: none;
		border-radius: 12px;
		background: var(--accent);
		color: var(--text-on-accent);
		font: 600 15px var(--ui-font);
		cursor: pointer;
	}
	.next:hover {
		background: var(--accent-hover);
	}

	/* ─── Shortcuts ─── */
	.keys-page {
		max-width: 1000px;
		margin: 0 auto;
		padding: 76px 56px 48px;
	}
	.keys-page .display-title {
		font-size: 34px;
	}
	.find {
		display: flex;
		align-items: center;
		gap: 10px;
		max-width: 380px;
		height: 44px;
		margin: 20px 0 36px;
		padding: 0 16px;
		border-radius: 12px;
		background: var(--surface-hover);
		color: var(--text-muted);
	}
	.find:focus-within {
		box-shadow: 0 0 0 2px var(--accent);
	}
	.find input {
		flex: 1;
		border: none;
		outline: none;
		background: none;
		color: var(--text-primary);
		font: 400 15px var(--ui-font);
	}
	.groups {
		columns: 2;
		column-gap: 64px;
	}
	.group {
		break-inside: avoid;
		margin-bottom: 36px;
	}
	.group h2 {
		margin-bottom: 8px;
		font: 700 19px var(--display-font);
	}
	.group dl div {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: 40px;
		font-size: 15px;
		color: var(--text-secondary);
	}

	@media (max-width: 1060px) {
		.chapters {
			grid-template-columns: repeat(3, 1fr);
			padding-inline: 36px;
		}
		.hero-words {
			padding-left: 36px;
		}
		.hero-scene {
			right: -90px;
			width: 440px;
			opacity: 0.5;
		}
		.words {
			padding-inline: 32px;
		}
		.words .display-title {
			font-size: 28px;
		}
		.stage {
			padding-inline: 24px;
		}
	}
</style>
