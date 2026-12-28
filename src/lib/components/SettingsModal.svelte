<script lang="ts">
	import { documentStore } from '$lib/stores/documentStore.svelte';
	import { themeStore } from '$lib/stores/themeStore.svelte';
	import { InputModeManager } from '$lib/editor/input/InputModeManager';
	import { focusTrap } from '$lib/actions/focusTrap';
	import Icon from './Icon.svelte';
	import InputMark from './InputMark.svelte';
	import Keys from './guide/Keys.svelte';
	import TeaShopScene from './illustrations/TeaShopScene.svelte';

	let {
		open = $bindable(false),
		showAnnotations = $bindable(true)
	}: {
		open: boolean;
		showAnnotations?: boolean;
	} = $props();

	const inputManager = InputModeManager.getInstance();

	let currentMode = $state<'ENGLISH' | 'MALAYALAM'>(
		inputManager.isMalayalam ? 'MALAYALAM' : 'ENGLISH'
	);
	let currentScheme = $state<'inscript1' | 'inscript2' | 'mozhi'>(inputManager.scheme);

	// The menu and Ctrl+Space can change these while the window is open
	$effect(() => {
		const read = () => {
			currentMode = inputManager.isMalayalam ? 'MALAYALAM' : 'ENGLISH';
			currentScheme = inputManager.scheme;
		};
		read();
		return inputManager.subscribe(read);
	});

	function handleKeydown(event: KeyboardEvent) {
		if (event.ctrlKey && event.code === 'Space') {
			event.preventDefault();
			inputManager.toggle();
			return;
		}
		if (event.key === 'Escape') {
			open = false;
		}
	}

	function handleBackdropClick(event: MouseEvent) {
		if (event.target === event.currentTarget) {
			open = false;
		}
	}

	function setLanguageMode(mode: 'ENGLISH' | 'MALAYALAM') {
		if (mode === 'MALAYALAM' && !inputManager.isMalayalam) {
			inputManager.toggle();
		} else if (mode === 'ENGLISH' && inputManager.isMalayalam) {
			inputManager.toggle();
		}
		currentMode = mode;
	}

	function setScheme(scheme: 'inscript1' | 'inscript2' | 'mozhi') {
		inputManager.setScheme(scheme);
		currentScheme = scheme;
	}

	const SCHEMES = [
		{ id: 'mozhi', name: 'Mozhi', about: 'Type it as it sounds' },
		{ id: 'inscript2', name: 'Inscript 2', about: 'The standard layout' },
		{ id: 'inscript1', name: 'Inscript 1', about: 'The older layout' }
	] as const;
	const FONTS = [
		{ id: 'manjari', name: 'Manjari', family: 'Manjari' },
		{ id: 'noto-sans-malayalam', name: 'Noto Sans', family: 'Noto Sans Malayalam' }
	] as const;

	// Font, text size and scene numbers belong to the open script
	let settings = $derived(documentStore.activeSettings);
	let textSize = $derived(settings?.editor_font_size ?? 14);
	let firstScene = $derived(settings?.scene_number_start ?? 1);
	let showCast = $derived(settings?.show_characters_below_header === true);
	let fontFamily = $derived(
		FONTS.find((f) => f.id === documentStore.currentFont)?.family ?? 'Manjari'
	);

	function setTextSize(size: number) {
		if (settings && size >= 10 && size <= 18) {
			settings.editor_font_size = size;
			documentStore.markDirty();
		}
	}
	function setFirstScene(number: number) {
		if (settings && number >= 1 && number <= 9999) {
			settings.scene_number_start = number;
			documentStore.markDirty();
			documentStore.refreshLists();
		}
	}
	function toggleCast() {
		if (settings) {
			settings.show_characters_below_header = !settings.show_characters_below_header;
			documentStore.markDirty();
		}
	}
	function toggleAnnotations() {
		showAnnotations = !showAnnotations;
		localStorage.setItem('scriptty-annotations', String(showAnnotations));
	}
</script>

{#snippet toggle(name: string, about: string, on: boolean, flip: () => void)}
	<div class="row">
		<div class="words"><span>{name}</span><small>{about}</small></div>
		<button
			type="button"
			class="switch"
			role="switch"
			aria-checked={on}
			aria-label={name}
			onclick={flip}><span></span></button
		>
	</div>
{/snippet}

{#if open}
	<div
		class="modal-backdrop"
		onclick={handleBackdropClick}
		onkeydown={handleKeydown}
		role="dialog"
		aria-modal="true"
		aria-labelledby="settings-title"
		tabindex="-1"
	>
		<div class="window" class:alone={!settings} use:focusTrap>
			<button
				type="button"
				class="close"
				onclick={() => {
					open = false;
				}}
				aria-label="Close settings"><Icon name="close" /></button
			>

			<div class="controls">
				<h2 id="settings-title" class="display-title">Settings</h2>

				<section>
					<h3>Typing</h3>
					<div class="row">
						<div class="words">
							<span>Language</span><small>Switch anytime with <Keys combo="Ctrl+Space" /></small>
						</div>
						<div class="segmented" role="group" aria-label="Language">
							<button
								type="button"
								class:active={currentMode === 'ENGLISH'}
								aria-pressed={currentMode === 'ENGLISH'}
								onclick={() => setLanguageMode('ENGLISH')}
								><InputMark kind="english" on={currentMode === 'ENGLISH'} />English</button
							>
							<button
								type="button"
								class:active={currentMode === 'MALAYALAM'}
								aria-pressed={currentMode === 'MALAYALAM'}
								onclick={() => setLanguageMode('MALAYALAM')}
								><InputMark kind="malayalam" on={currentMode === 'MALAYALAM'} />മലയാളം</button
							>
						</div>
					</div>
					<p class="label" id="scheme-label">Malayalam keyboard</p>
					<div class="cards three" role="radiogroup" aria-labelledby="scheme-label">
						{#each SCHEMES as scheme (scheme.id)}
							<button
								type="button"
								class="card"
								class:on={currentScheme === scheme.id}
								role="radio"
								aria-checked={currentScheme === scheme.id}
								onclick={() => setScheme(scheme.id)}
							>
								<InputMark kind={scheme.id} /><span>{scheme.name}</span><small>{scheme.about}</small
								>
							</button>
						{/each}
					</div>
				</section>

				{#if settings}
					<section>
						<h3>This script</h3>
						<p class="label" id="font-label">Font, on screen and in exports</p>
						<div class="cards" role="radiogroup" aria-labelledby="font-label">
							{#each FONTS as font (font.id)}
								<button
									type="button"
									class="card font"
									class:on={documentStore.currentFont === font.id}
									role="radio"
									aria-checked={documentStore.currentFont === font.id}
									onclick={() => documentStore.setFont(font.id)}
								>
									<b style:font-family="'{font.family}'">കഥ</b>
									<span>{font.name}</span>
								</button>
							{/each}
						</div>
						<div class="row">
							<div class="words">
								<span>Text size</span><small>On screen only. PDFs keep their size.</small>
							</div>
							<div class="size">
								<span class="small-a" aria-hidden="true">A</span>
								<input
									type="range"
									min="10"
									max="18"
									step="1"
									value={textSize}
									oninput={(e) => setTextSize(parseInt(e.currentTarget.value, 10))}
									aria-label="Text size"
								/>
								<span class="large-a" aria-hidden="true">A</span>
							</div>
						</div>
						<div class="row">
							<div class="words">
								<span>First scene number</span><small
									>For when you share a film with other writers</small
								>
							</div>
							<input
								class="number"
								type="number"
								min="1"
								max="9999"
								value={firstScene}
								aria-label="First scene number"
								onchange={(e) => {
									setFirstScene(parseInt(e.currentTarget.value, 10));
									e.currentTarget.value = String(firstScene);
								}}
							/>
						</div>
						{@render toggle(
							'Characters under scene heading',
							'Lists who speaks in the scene',
							showCast,
							toggleCast
						)}
						{@render toggle(
							'Notes beside the page',
							'Descriptions and notes from the scene cards',
							showAnnotations,
							toggleAnnotations
						)}
					</section>
				{/if}

				<section>
					<h3>Look</h3>
					<div class="cards" role="radiogroup" aria-label="Theme">
						{#each [{ dark: false, name: 'Light' }, { dark: true, name: 'Dark' }] as look (look.name)}
							<button
								type="button"
								class="card look"
								class:on={themeStore.isDark === look.dark}
								role="radio"
								aria-checked={themeStore.isDark === look.dark}
								onclick={() => {
									if (themeStore.isDark !== look.dark) themeStore.toggle();
								}}
							>
								<span class="picture" data-theme={look.dark ? 'dark' : 'light'}
									><TeaShopScene night={look.dark} /></span
								>
								<span>{look.name}</span>
							</button>
						{/each}
					</div>
				</section>
			</div>

			{#if settings}
				<!-- A page that shows each choice as it is made -->
				<div class="preview" aria-hidden="true">
					<div class="desk">
						<div class="sheet">
							<div
								class="page"
								style:font-family="'Courier Prime', '{fontFamily}', monospace"
								style:font-size="{textSize}px"
							>
								<p class="heading">
									<i>{String(firstScene).padStart(2, '0')}</i>EXT. ചായക്കട - NIGHT
								</p>
								{#if showCast}<p class="cast">രമേഷ്, ബിന്ദു</p>{/if}
								<p>മഴ. രമേഷ് നനഞ്ഞുകൊണ്ട് കടയിലേക്ക് ഓടിക്കയറുന്നു.</p>
								<p class="who">രമേഷ്</p>
								<p class="says">ചേച്ചീ, ഒരു ചായ.</p>
								<p class="who">ബിന്ദു</p>
								<p class="says">Last bus പോയി.</p>
								<p>He looks back at the empty road.</p>
								<p class="heading">
									<i>{String(firstScene + 1).padStart(2, '0')}</i>INT. ബസ് - NIGHT
								</p>
								{#if showCast}<p class="cast">കണ്ടക്ടർ</p>{/if}
								<p>ഒഴിഞ്ഞ സീറ്റുകൾ. The conductor counts his change.</p>
							</div>
							{#if showAnnotations}
								<div class="note">
									<small>Notes</small>
									Rain machine
								</div>
							{/if}
						</div>
					</div>
				</div>
			{/if}
		</div>
	</div>
{/if}

<style>
	.three .card :global(svg) {
		margin-bottom: 6px;
	}
	.modal-backdrop {
		position: fixed;
		inset: 0;
		z-index: var(--modal-z);
		display: grid;
		place-items: center;
		background: var(--backdrop);
		backdrop-filter: var(--backdrop-blur);
	}
	.window {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) 42%;
		width: min(1040px, 100vw - 48px);
		height: min(800px, 100vh - 48px);
		overflow: hidden;
		border-radius: 20px;
		background: var(--surface-float);
		color: var(--text-primary);
		box-shadow: var(--modal-shadow);
		font-family: var(--ui-font);
		animation: arrive var(--modal-anim-duration) ease-out;
	}
	.window.alone {
		grid-template-columns: 1fr;
		width: min(620px, 100vw - 48px);
		height: auto;
		max-height: calc(100vh - 48px);
	}
	@keyframes arrive {
		from {
			opacity: 0;
			transform: scale(0.98);
		}
	}
	.close {
		position: absolute;
		top: 16px;
		right: 16px;
		z-index: 1;
		display: grid;
		place-items: center;
		width: 38px;
		height: 38px;
		border: none;
		border-radius: 10px;
		background: var(--surface-float);
		color: var(--text-secondary);
		cursor: pointer;
	}
	.close:hover {
		background: var(--surface-hover);
		color: var(--text-primary);
	}
	button {
		font-family: inherit;
	}

	.controls {
		display: flex;
		flex-direction: column;
		gap: 32px;
		overflow-y: auto;
		padding: 32px 36px 40px;
	}
	.controls .display-title {
		font-size: 30px;
	}
	section {
		display: flex;
		flex-direction: column;
	}
	h3 {
		margin-bottom: 6px;
		font: 700 18px/1.4 var(--display-font);
	}
	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 20px;
		min-height: 60px;
	}
	.words {
		display: flex;
		flex-direction: column;
		gap: 1px;
		font-size: 14px;
		font-weight: 600;
	}
	small {
		font-size: 12px;
		font-weight: 400;
		color: var(--text-secondary);
	}
	.label {
		margin: 6px 0 8px;
		font-size: 13px;
		color: var(--text-secondary);
	}
	.segmented {
		display: flex;
		flex-shrink: 0;
		padding: 3px;
		border-radius: 10px;
		background: var(--surface-hover);
	}
	.segmented button {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 34px;
		padding: 0 14px 0 7px;
		border: none;
		border-radius: 8px;
		background: none;
		color: var(--text-secondary);
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
	}
	.segmented .active {
		background: var(--surface-float);
		color: var(--text-primary);
		box-shadow: 0 1px 3px var(--shadow-medium);
	}
	.cards {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
		margin-bottom: 6px;
	}
	.three {
		grid-template-columns: repeat(3, 1fr);
	}
	.card {
		display: flex;
		flex-direction: column;
		padding: 12px 14px;
		border: 2px solid var(--border-subtle);
		border-radius: 14px;
		background: none;
		color: var(--text-primary);
		font-size: 14px;
		font-weight: 600;
		text-align: left;
		cursor: pointer;
	}
	.card:hover {
		border-color: var(--border-medium);
	}
	.card.on {
		border-color: var(--accent);
		background: var(--accent-muted);
	}
	.font {
		flex-direction: row;
		align-items: center;
		gap: 16px;
	}
	.font b {
		font-size: 28px;
		line-height: 1.5;
	}
	.look {
		overflow: hidden;
		padding: 0 0 10px;
	}
	.look > span:last-child {
		padding: 10px 14px 0;
	}
	.picture {
		display: flex;
		align-items: flex-end;
		height: 104px;
		overflow: hidden;
		background: var(--sky);
		color: var(--line);
	}
	.size {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.size input {
		width: 150px;
		accent-color: var(--accent);
	}
	.small-a {
		font-size: 13px;
	}
	.large-a {
		font-size: 21px;
	}
	.number {
		width: 84px;
		height: 38px;
		padding: 0 12px;
		border: 1px solid var(--border-medium);
		border-radius: 10px;
		background: var(--surface-base);
		color: var(--text-primary);
		font: 600 14px var(--ui-font);
	}
	.switch {
		flex-shrink: 0;
		width: 42px;
		height: 24px;
		padding: 3px;
		border: none;
		border-radius: 12px;
		background: var(--border-strong);
		cursor: pointer;
	}
	.switch span {
		display: block;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		background: var(--surface-float);
		transition: transform var(--motion-base) ease;
	}
	.switch[aria-checked='true'] {
		background: var(--accent);
	}
	.switch[aria-checked='true'] span {
		transform: translateX(18px);
	}

	.preview {
		overflow: hidden;
		background: var(--sky);
	}
	.desk {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 100%;
		padding: 64px 28px 32px;
	}
	.sheet {
		display: flex;
		justify-content: center;
		gap: 14px;
		width: 100%;
	}
	/* A whole A4 page */
	.page {
		position: relative;
		flex: 0 1 330px;
		aspect-ratio: 1 / 1.414;
		min-width: 0;
		overflow: hidden;
		padding: 38px 38px 0;
		border-radius: 2px;
		background: var(--page-bg);
		color: var(--text-on-page);
		box-shadow: 0 10px 30px var(--shadow-medium);
		line-height: 1.6;
	}
	.page::after {
		content: '';
		position: absolute;
		inset: auto 0 0;
		height: 56px;
		background: linear-gradient(transparent, var(--page-bg) 75%);
	}
	.page p {
		margin-bottom: 1em;
	}
	.page .heading {
		position: relative;
		font-weight: 700;
	}
	.heading:not(:first-child) {
		margin-top: 2em;
	}
	.heading i {
		position: absolute;
		left: -1.95em;
		color: var(--page-night);
		font-style: normal;
	}
	.page .cast {
		margin-top: -0.8em;
		font-size: 0.85em;
		color: var(--text-on-page-muted);
	}
	.who {
		font-weight: 700;
	}
	.page .who {
		margin-bottom: 0;
	}
	.who,
	.says {
		text-align: center;
	}
	.note {
		flex: 0 0 58px;
		padding-top: 38px;
		font-size: 12px;
		line-height: 1.4;
		color: var(--line);
	}
	.note small {
		display: block;
		color: inherit;
		opacity: 0.75;
	}
	@media (max-width: 960px) {
		.three {
			grid-template-columns: 1fr;
		}
	}
</style>
