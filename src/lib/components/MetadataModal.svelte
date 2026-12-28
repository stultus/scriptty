<script lang="ts">
	import { untrack } from 'svelte';
	import { documentStore } from '$lib/stores/documentStore.svelte';
	import { focusTrap } from '$lib/actions/focusTrap';
	import { typeMalayalam } from '$lib/editor/input/typeMalayalam';
	import DatePicker from './DatePicker.svelte';
	import Icon from './Icon.svelte';
	import LanguageSwitch from './LanguageSwitch.svelte';
	import TitlePage from './TitlePage.svelte';
	import {
		ribbonScenes,
		type FrontPageField as TitlePageField,
		type FrontPageWords as TitlePageWords
	} from '$lib/frontPage';
	import {
		COLORS,
		DESIGNS,
		LAYOUTS,
		artFor,
		drawingUrl,
		newSeed,
		surpriseArt,
		type RibbonScene,
		type TitleArt
	} from '$lib/titleArt';

	let {
		open = $bindable(false),
		unsaved = $bindable(false)
	}: { open: boolean; unsaved?: boolean } = $props();

	const BLANK: TitlePageWords = {
		title: '',
		tagline: '',
		author: '',
		director: '',
		contact: '',
		draft_number: 1,
		draft_date: '',
		registration_number: '',
		footnote: ''
	};
	/** What is being typed. It reaches the script only on Save. */
	let words = $state<TitlePageWords>({ ...BLANK });
	let art = $state<TitleArt>(surpriseArt());
	let scenes = $state.raw<RibbonScene[]>([]);
	let episodeTitle = $state('');
	let everyEpisode = $state(false);
	let before = $state('');
	let titleTouched = $state(false);
	let active = $state<TitlePageField | null>(null);
	let form = $state<HTMLFormElement | null>(null);

	let titleMissing = $derived(!words.title.trim());
	let isSeries = $derived(documentStore.isSeries);
	let episodeCount = $derived(documentStore.document?.series?.episodes.length ?? 0);
	let changed = $derived(JSON.stringify([words, art, episodeTitle, everyEpisode]) !== before);
	// Lets the page keep this window open while it holds something not saved
	$effect(() => {
		unsaved = open && changed;
	});
	let samePerson = $derived(
		words.author.trim() !== '' &&
			words.author.trim().toLowerCase() === words.director.trim().toLowerCase()
	);

	// Fill the form when the window opens, and again if the episode changes under
	// it. Only those two may trigger this: `untrack` keeps other changes to the
	// script from running it again and overwriting what is being typed.
	$effect(() => {
		if (!open) return;
		void documentStore.activeEpisode?.id;
		untrack(() => {
			const meta = documentStore.activeMeta;
			if (!meta) return;
			words = {
				title: meta.title || '',
				tagline: meta.tagline || '',
				author: meta.author || '',
				director: meta.director || '',
				contact: meta.contact || '',
				draft_number: meta.draft_number || 1,
				draft_date: meta.draft_date || '',
				registration_number: meta.registration_number || '',
				footnote: meta.footnote || ''
			};
			art = { ...artFor(meta) };
			scenes = ribbonScenes(documentStore.activeContent, documentStore.currentFont);
			episodeTitle = documentStore.activeEpisode?.title || '';
			everyEpisode = false;
			titleTouched = false;
			before = JSON.stringify([words, art, episodeTitle, everyEpisode]);
			// Start in the title, which is the first thing to fill in. The timer
			// lets the focus trap take its own first step before this.
			setTimeout(() => edit('title'));
		});
	});

	/** Put the cursor in a field; used by clicks on the page */
	function edit(field: TitlePageField) {
		form
			?.querySelector<HTMLElement>(
				`[data-field="${field}"] input, [data-field="${field}"] textarea, [data-field="${field}"] .dp-trigger`
			)
			?.focus();
	}

	function handleFocus(event: FocusEvent) {
		const box = (event.target as HTMLElement).closest<HTMLElement>('[data-field]');
		active = (box?.dataset.field as TitlePageField | undefined) ?? null;
	}

	function handleTyping(event: KeyboardEvent) {
		const box = event.target;
		if (
			box instanceof HTMLTextAreaElement ||
			(box instanceof HTMLInputElement && box.type === 'text')
		)
			typeMalayalam(event);
	}

	function save(event: SubmitEvent) {
		event.preventDefault();
		titleTouched = true;
		const meta = documentStore.activeMeta;
		if (titleMissing) return edit('title');
		if (!meta) return;
		if (changed) {
			Object.assign(meta, {
				...words,
				title: words.title.trim(),
				tagline: words.tagline.trim(),
				draft_number: Math.min(9999, Math.max(1, Math.floor(words.draft_number || 1))),
				registration_number: words.registration_number.trim(),
				footnote: words.footnote.trim(),
				title_art: { ...art }
			});
			const episode = documentStore.activeEpisode;
			if (isSeries && episode) {
				// The episode's name is separate from the title printed here: the
				// sidebar shows it, and a series PDF prints it above the episode.
				episode.title = episodeTitle.trim();
				if (everyEpisode) {
					for (const other of documentStore.document?.series?.episodes ?? []) {
						other.meta.author = words.author;
						other.meta.director = words.director;
						other.meta.contact = words.contact;
					}
				}
			}
			documentStore.markDirty();
		}
		open = false;
	}

	function close() {
		open = false;
	}
</script>

{#snippet field(
	name: 'title' | 'tagline' | 'author' | 'director' | 'registration_number',
	label: string,
	hint: string
)}
	<label class="field" data-field={name}>
		<span>{label}</span>
		<input type="text" bind:value={words[name]} placeholder={hint} autocomplete="off" />
	</label>
{/snippet}

{#if open}
	<div
		class="modal-backdrop"
		onclick={(e) => {
			// A stray click should not throw away what was typed
			if (e.target === e.currentTarget && !changed) close();
		}}
		onkeydown={(e) => {
			if (e.key === 'Escape') close();
		}}
		role="dialog"
		aria-modal="true"
		aria-labelledby="meta-heading"
		tabindex="-1"
	>
		<div class="window" use:focusTrap>
			<button type="button" class="close" onclick={close} aria-label="Close title page"
				><Icon name="close" /></button
			>

			<form
				bind:this={form}
				onsubmit={save}
				onfocusin={handleFocus}
				onfocusout={() => (active = null)}
				novalidate
			>
				<header>
					<div>
						<h2 id="meta-heading" class="display-title">Title page</h2>
						{#if isSeries}
							<p>
								Episode {documentStore.activeEpisode?.number} of {documentStore.document?.series
									?.title || 'Untitled Series'}
							</p>
						{/if}
					</div>
					<LanguageSwitch />
				</header>

				<!-- svelte-ignore a11y_no_static_element_interactions (listens to the boxes inside) -->
				<div class="fields" onkeydown={handleTyping}>
					<section>
						<label class="field title-field" data-field="title">
							<span>Title</span>
							<input
								type="text"
								bind:value={words.title}
								onblur={() => (titleTouched = true)}
								placeholder="What is it called?"
								autocomplete="off"
								required
								aria-invalid={titleTouched && titleMissing}
								aria-describedby={titleTouched && titleMissing ? 'title-error' : undefined}
							/>
							{#if titleTouched && titleMissing}
								<small id="title-error" class="error" role="alert"
									>The title page needs a title.</small
								>
							{/if}
						</label>
						{#if isSeries}
							<label class="field">
								<span>Episode name</span>
								<input
									type="text"
									bind:value={episodeTitle}
									placeholder="For the sidebar and the start of the episode"
									autocomplete="off"
								/>
							</label>
						{/if}
						{@render field('tagline', 'Tagline', 'One line under the title')}
					</section>

					<section>
						<div class="art-head">
							<h3><Icon name="book" size={18} />Design</h3>
							<button type="button" class="link" onclick={() => (art = surpriseArt(art))}
								>Surprise me</button
							>
						</div>
						<div class="layouts" role="group" aria-label="Layout">
							{#each LAYOUTS as layout (layout.id)}
								<button
									type="button"
									class="layout"
									aria-pressed={art.layout === layout.id}
									onclick={() => (art.layout = layout.id)}
								>
									<TitlePage {words} art={{ ...art, layout: layout.id }} {scenes} />{layout.name}
								</button>
							{/each}
						</div>
						<div class="colors" role="group" aria-label="Colour">
							{#each COLORS as color (color.id)}
								<button
									type="button"
									style:background="linear-gradient(135deg, {color.ground} 60%, {color.spot} 60%)"
									aria-pressed={art.color === color.id}
									aria-label={color.name}
									title={color.name}
									onclick={() => (art.color = color.id)}
								></button>
							{/each}
						</div>
						{#if art.layout !== 'words'}
							<div class="arts" role="group" aria-label="Drawing">
								{#each DESIGNS as design (design.id)}
									<button
										type="button"
										class="art"
										aria-pressed={art.design === design.id}
										onclick={() => (art.design = design.id)}
									>
										<img src={drawingUrl({ ...art, design: design.id })} alt="" />{design.name}
									</button>
								{/each}
							</div>
							{#if art.design !== 'none'}
								<button type="button" class="link redraw" onclick={() => (art.seed = newSeed())}
									><Icon name="refresh" size={15} />Draw it differently</button
								>
							{/if}
						{/if}
						{#if scenes.length > 1}
							<p class="aside">
								The coloured band is your script: a mark for every scene, as long as the scene is,
								and light or dark with its time of day.
							</p>
						{/if}
					</section>

					<section>
						<h3><Icon name="people" size={18} />Who made it</h3>
						<div class="pair">
							{@render field('author', 'Writer', 'Name, or names')}
							{@render field('director', 'Director', 'Name')}
						</div>
						{#if samePerson}
							<p class="aside">Prints as “Written and directed by”.</p>
						{:else if words.author.trim() && !words.director.trim()}
							<button
								type="button"
								class="link"
								onclick={() => {
									words.director = words.author;
								}}>The writer also directs</button
							>
						{/if}
						<label class="field" data-field="contact">
							<span>Contact</span>
							<textarea rows="3" bind:value={words.contact} placeholder="Phone, email or address"
							></textarea>
						</label>
						{#if isSeries && episodeCount > 1}
							<label class="tick">
								<input type="checkbox" bind:checked={everyEpisode} />
								Use this writer, director and contact in all {episodeCount} episodes
							</label>
						{/if}
					</section>

					<section>
						<h3><Icon name="calendar" size={18} />This draft</h3>
						<div class="pair">
							<div class="field" data-field="draft_number">
								<label for="meta-draft">Draft number</label>
								<div class="stepper">
									<button
										type="button"
										onclick={() => (words.draft_number = Math.max(1, words.draft_number - 1))}
										disabled={!(words.draft_number > 1)}
										aria-label="Previous draft">−</button
									>
									<input id="meta-draft" type="number" min="1" bind:value={words.draft_number} />
									<button
										type="button"
										onclick={() => (words.draft_number = (words.draft_number || 0) + 1)}
										aria-label="Next draft">+</button
									>
								</div>
							</div>
							<div class="field" data-field="draft_date">
								<span>Date</span>
								<DatePicker bind:value={words.draft_date} placeholder="Pick a date" />
							</div>
						</div>
					</section>

					<section>
						<h3><Icon name="note" size={18} />Small print</h3>
						{@render field(
							'registration_number',
							'Registration number',
							'From a writers’ union or copyright office'
						)}
						<label class="field" data-field="footnote">
							<span>Footnote</span>
							<textarea
								rows="2"
								bind:value={words.footnote}
								placeholder="Based on a story by, a dedication, or a note that it is confidential"
							></textarea>
						</label>
					</section>
				</div>

				<footer>
					<button type="button" class="cancel" onclick={close}>Cancel</button>
					<button type="submit" class="save">Save title page</button>
				</footer>
			</form>

			<aside aria-label="How the title page prints">
				<div class="page"><TitlePage {words} {art} {scenes} {active} onPick={edit} /></div>
				<p>Click any words on the page to change them.</p>
			</aside>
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
	.window {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		width: min(1120px, 100vw - 48px);
		height: min(820px, 100vh - 48px);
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
	button {
		border: none;
		background: none;
		color: inherit;
		font-family: inherit;
		cursor: pointer;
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
		border-radius: 10px;
		background: var(--surface-float);
		color: var(--text-secondary);
	}
	.close:hover {
		background: var(--surface-hover);
		color: var(--text-primary);
	}

	form {
		display: flex;
		flex-direction: column;
		min-height: 0;
	}
	header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		padding: 32px 36px 16px;
	}
	header .display-title {
		font-size: 30px;
	}
	header p {
		font-size: 13px;
		color: var(--text-secondary);
	}
	.fields {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 34px;
		min-height: 0;
		overflow-y: auto;
		padding: 8px 36px 32px;
	}
	section {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	h3 {
		display: flex;
		align-items: center;
		gap: 10px;
		font: 700 18px/1.4 var(--display-font);
	}
	h3 :global(svg) {
		color: var(--accent);
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
		font-size: 13px;
		color: var(--text-secondary);
	}
	input[type='text'],
	input[type='number'],
	textarea,
	.field :global(.dp-trigger) {
		width: 100%;
		min-height: 42px;
		padding: 9px 13px;
		border: 1px solid var(--border-medium);
		border-radius: 10px;
		background: var(--surface-base);
		color: var(--text-primary);
		font: 400 14px/1.5 var(--ui-font);
	}
	textarea {
		resize: vertical;
	}
	::placeholder {
		color: var(--text-muted);
	}
	.title-field input {
		min-height: 56px;
		font: 700 22px/1.4 var(--display-font);
	}
	.title-field ::placeholder {
		font-weight: 400;
	}
	input[aria-invalid='true'] {
		border-color: var(--error);
	}
	.error {
		font-size: 12px;
		color: var(--error);
	}
	.art-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.art-head .link {
		align-self: auto;
		margin: 0;
	}
	.arts {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 12px;
	}
	.layouts {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 18px;
	}
	.layout,
	.art {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 7px;
		padding: 0;
		font-size: 12px;
		color: var(--text-secondary);
	}
	.layout :global(svg),
	.art img {
		border-radius: 6px;
		box-shadow: 0 0 0 1px var(--border-medium);
	}
	.art img {
		width: 100%;
	}
	.layout:hover :global(svg),
	.art:hover img {
		box-shadow: 0 0 0 2px var(--border-strong);
	}
	[aria-pressed='true'] {
		font-weight: 600;
		color: var(--text-primary);
	}
	.layout[aria-pressed='true'] :global(svg),
	.art[aria-pressed='true'] img {
		box-shadow:
			0 0 0 2px var(--surface-float),
			0 0 0 5px var(--accent);
	}
	.colors {
		display: flex;
		gap: 14px;
		padding: 4px;
	}
	.colors button {
		width: 32px;
		height: 32px;
		border-radius: 50%;
		box-shadow: 0 0 0 1px var(--border-medium);
	}
	.colors button[aria-pressed='true'] {
		box-shadow:
			0 0 0 2px var(--surface-float),
			0 0 0 5px var(--accent);
	}
	.redraw {
		display: flex;
		align-items: center;
		gap: 7px;
		margin: 0;
	}
	.aside {
		font-size: 12px;
		color: var(--text-secondary);
	}
	.link {
		align-self: flex-start;
		margin-top: -6px;
		padding: 0;
		font-size: 13px;
		font-weight: 600;
		color: var(--accent);
	}
	.link:hover {
		text-decoration: underline;
	}
	.tick {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 13px;
		cursor: pointer;
	}
	.tick input {
		width: 17px;
		height: 17px;
		accent-color: var(--accent);
	}
	.stepper {
		display: grid;
		grid-template-columns: 42px 1fr 42px;
		border: 1px solid var(--border-medium);
		border-radius: 10px;
		background: var(--surface-base);
	}
	.stepper input {
		min-height: 40px;
		padding: 0;
		border: none;
		background: none;
		text-align: center;
		appearance: textfield;
	}
	.stepper input::-webkit-inner-spin-button {
		display: none;
	}
	.stepper button {
		border-radius: 9px;
		font-size: 18px;
		color: var(--text-primary);
	}
	.stepper button:hover:not(:disabled) {
		background: var(--surface-hover);
	}
	.stepper button:disabled {
		cursor: default;
		opacity: 0.35;
	}
	footer {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
		padding: 16px 36px 24px;
	}
	footer button {
		height: 42px;
		padding: 0 20px;
		border-radius: 11px;
		font-size: 14px;
		font-weight: 600;
	}
	.cancel {
		color: var(--text-secondary);
	}
	.cancel:hover {
		background: var(--surface-hover);
	}
	.save {
		background: var(--primary);
		color: var(--text-on-primary);
	}
	.save:hover {
		background: var(--primary-hover);
	}

	aside {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 18px;
		min-width: 0;
		padding: 64px 40px 32px;
		background: var(--sky);
		color: var(--line);
		font-size: 13px;
		text-align: center;
	}
	.page {
		/* As wide as fits, but never taller than the window */
		width: min(100%, (min(820px, 100vh - 48px) - 180px) / 1.414);
	}
	@media (max-width: 1000px) {
		aside {
			padding: 64px 24px 24px;
		}
		.window {
			grid-template-columns: minmax(0, 1fr) 40%;
		}
	}
</style>
