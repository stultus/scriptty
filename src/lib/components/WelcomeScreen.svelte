<script lang="ts">
	import type { TitleArt } from '$lib/titleArt';
	import { documentStore } from '$lib/stores/documentStore.svelte';
	import { themeStore } from '$lib/stores/themeStore.svelte';
	import Logo from './illustrations/Logo.svelte';
	import TeaShopScene from './illustrations/TeaShopScene.svelte';
	import NewProjectDialog from './NewProjectDialog.svelte';
	import PasteScriptDialog from './PasteScriptDialog.svelte';
	import { loadRecentFiles } from '$lib/recentFiles';

	let {
		onOpen
	}: {
		/** Parent callback for "Open Existing" so the page can run its
		 *  confirm-dirty / load sequence alongside the rest of the file flows. */
		onOpen: () => Promise<void> | void;
	} = $props();

	// Recent files are stored client-side in localStorage. We keep this
	// welcome-local instead of in the documentStore so it stays a pure UI
	// concern and the store doesn't grow a persistent-state dependency.
	let recent = $state(loadRecentFiles());
	let showFilmDialog = $state(false);
	let showSeriesDialog = $state(false);
	let showPasteDialog = $state(false);

	function handleNewFilm() {
		showFilmDialog = true;
	}

	async function handleCreateFilm(title: string, art: TitleArt) {
		showFilmDialog = false;
		if (!(await documentStore.confirmIfDirty())) return;
		await documentStore.newDocument(title, art);
	}

	function handleNewSeries() {
		showSeriesDialog = true;
	}

	async function handleCreateSeries(title: string, art: TitleArt) {
		showSeriesDialog = false;
		if (!(await documentStore.confirmIfDirty())) return;
		await documentStore.newSeries(title.trim() || 'Untitled Series', art);
	}

	async function handleOpenPath(path: string) {
		if (!(await documentStore.confirmIfDirty())) return;
		await documentStore.openDocument(path);
		// A file that could not be found may have been removed from the list.
		recent = loadRecentFiles();
	}

	/** Up and down go through the recent files */
	function handleRecentKey(event: KeyboardEvent) {
		const items = [
			...(event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('.recent-item')
		];
		const at = items.indexOf(event.target as HTMLElement);
		const to = { ArrowUp: at - 1, ArrowDown: at + 1, Home: 0, End: items.length - 1 }[event.key];
		if (to === undefined) return;
		event.preventDefault();
		items[to]?.focus();
	}

	function handlePasteScript() {
		showPasteDialog = true;
	}

	async function handlePasteConfirm(content: unknown) {
		showPasteDialog = false;
		if (!(await documentStore.confirmIfDirty())) return;
		await documentStore.newDocumentFromContent(content);
	}
</script>

<div class="welcome">
	<div class="scene" aria-hidden="true">
		<TeaShopScene night={themeStore.current === 'dark'} />
	</div>

	<div class="content" class:with-recent={recent.length > 0}>
		<div class="start">
			<h1 class="wordmark"><Logo size={58} stroke={40} />Scriptty</h1>
			<p class="subtitle">Write your film in Malayalam, English, or both.</p>

			<div class="choice-row">
				<!-- svelte-ignore a11y_autofocus -->
				<button class="choice primary" onclick={handleNewFilm} autofocus>
					<span class="choice-title">New Film</span>
					<span class="choice-desc">A single screenplay</span>
				</button>
				<button class="choice" onclick={handleNewSeries}>
					<span class="choice-title">New Series</span>
					<span class="choice-desc">Many episodes in one file</span>
				</button>
			</div>

			<div class="secondary-row">
				<button class="text-button" onclick={onOpen}>
					<svg
						class="drawing"
						width="18"
						height="18"
						viewBox="0 0 24 24"
						stroke-width="1.8"
						aria-hidden="true"
					>
						<path
							d="M3 7V19A2 2 0 0 0 5 21H19A2 2 0 0 0 21 19V9A2 2 0 0 0 19 7H12L10 5H5A2 2 0 0 0 3 7Z"
						/>
					</svg>
					Open Existing
				</button>
				<button class="text-button" onclick={handlePasteScript}>
					<svg
						class="drawing"
						width="18"
						height="18"
						viewBox="0 0 24 24"
						stroke-width="1.8"
						aria-hidden="true"
					>
						<rect x="6" y="4" width="12" height="16" rx="1.5" />
						<path d="M9 4V3A1 1 0 0 1 10 2H14A1 1 0 0 1 15 3V4M9 11H15M9 15H13" />
					</svg>
					Paste Script
				</button>
			</div>
		</div>

		{#if recent.length > 0}
			<div class="recent">
				<h2>Recent</h2>
				<!-- svelte-ignore a11y_no_noninteractive_element_interactions (moves between the buttons) -->
				<ul onkeydown={handleRecentKey}>
					{#each recent as item (item.path)}
						<li>
							<button
								class="recent-item"
								onclick={() => handleOpenPath(item.path)}
								title={item.path}
							>
								<span class="recent-name">{item.name}</span>
								<span class="recent-path">{item.path}</span>
							</button>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	</div>
</div>

<NewProjectDialog bind:open={showFilmDialog} kind="film" onConfirm={handleCreateFilm} />
<NewProjectDialog bind:open={showSeriesDialog} kind="series" onConfirm={handleCreateSeries} />
<PasteScriptDialog bind:open={showPasteDialog} onConfirm={handlePasteConfirm} />

<style>
	.welcome {
		position: fixed;
		inset: 0;
		z-index: 100;
		display: flex;
		padding: 32px 40px min(36vh, 380px);
		overflow: hidden auto;
		background: var(--sky);
		color: var(--line);
		font-family: var(--ui-font);
	}

	/* The drawing stands on the bottom edge and never takes clicks */
	.scene {
		position: fixed;
		inset: auto 0 0;
		height: min(48vh, 520px);
		pointer-events: none;
	}

	.content {
		position: relative;
		width: 100%;
		max-width: 440px;
		margin: auto;
	}
	.content.with-recent {
		display: grid;
		grid-template-columns: minmax(0, 440px) minmax(0, 360px);
		gap: 72px;
		align-items: center;
		justify-content: center;
		max-width: 880px;
	}

	.wordmark {
		display: flex;
		align-items: center;
		gap: 14px;
		font-family: var(--logo-font);
		font-size: 52px;
		font-weight: 700;
		line-height: 1.1;
	}

	.subtitle {
		margin: 10px 0 28px;
		font-size: 17px;
		line-height: 1.5;
		color: var(--text-secondary);
	}

	.choice-row {
		display: flex;
		gap: 12px;
	}
	.choice {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 16px 18px;
		border: 2px solid var(--line);
		border-radius: var(--radius-lg);
		background: var(--sky);
		color: var(--line);
		font-family: inherit;
		text-align: left;
		cursor: pointer;
		transition: background var(--motion-base) ease;
	}
	.choice:hover {
		background: var(--accent-muted);
	}
	.choice.primary {
		border-color: var(--primary);
		background: var(--primary);
		color: var(--text-on-primary);
	}
	.choice.primary:hover {
		border-color: var(--primary-hover);
		background: var(--primary-hover);
	}
	.choice-title {
		font-family: var(--display-font);
		font-size: 19px;
		font-weight: 700;
	}
	.choice-desc {
		font-size: 13px;
	}

	.secondary-row {
		display: flex;
		gap: 8px;
		margin: 14px 0 0 -10px;
	}
	.text-button {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 36px;
		padding: 0 12px 0 10px;
		border: none;
		border-radius: var(--radius);
		background: transparent;
		color: var(--line);
		font-family: inherit;
		font-size: 14px;
		font-weight: 500;
		cursor: pointer;
		transition: background var(--motion-base) ease;
	}
	.text-button:hover {
		background: var(--accent-muted);
	}

	.recent h2 {
		margin: 0 0 6px 12px;
		font-size: 14px;
		font-weight: 600;
		color: var(--text-secondary);
	}
	.recent ul {
		list-style: none;
	}
	.recent-item {
		display: flex;
		flex-direction: column;
		gap: 2px;
		width: 100%;
		padding: 8px 12px;
		border: none;
		border-radius: var(--radius);
		background: transparent;
		color: var(--line);
		font-family: inherit;
		text-align: left;
		cursor: pointer;
		transition: background var(--motion-base) ease;
	}
	.recent-item:hover {
		background: var(--accent-muted);
	}
	.recent-name,
	.recent-path {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.recent-name {
		font-size: 14px;
		font-weight: 600;
	}
	.recent-path {
		font-size: 12px;
		color: var(--text-secondary);
	}

	@media (max-width: 820px) {
		.content.with-recent {
			grid-template-columns: minmax(0, 440px);
			gap: 28px;
		}
	}
	/* Short windows need the space for the buttons */
	@media (max-height: 640px) {
		.welcome {
			padding-bottom: 32px;
		}
		.scene {
			display: none;
		}
	}
</style>
