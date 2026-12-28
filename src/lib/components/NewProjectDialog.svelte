<script lang="ts">
	import { focusTrap } from '$lib/actions/focusTrap';
	import { typeMalayalam } from '$lib/editor/input/typeMalayalam';
	import LanguageSwitch from './LanguageSwitch.svelte';
	import TitlePage from './TitlePage.svelte';
	import { surpriseArt, type TitleArt } from '$lib/titleArt';

	// `kind` drives every label/copy/default in the dialog. The shape and
	// ceremony are identical for both flows; only the copy changes —
	// hence one component instead of two near-duplicates.
	type ProjectKind = 'film' | 'series';
	let {
		open = $bindable(false),
		kind = 'series' as ProjectKind,
		onConfirm
	}: {
		open: boolean;
		kind?: ProjectKind;
		onConfirm: (title: string, art: TitleArt) => void | Promise<void>;
	} = $props();

	const COPY = {
		film: {
			headline: 'Name your film',
			placeholder: 'Film title',
			confirmLabel: 'Create film',
			fallback: 'Untitled'
		},
		series: {
			headline: 'Name your series',
			placeholder: 'Series title',
			confirmLabel: 'Create series',
			fallback: 'Untitled Series'
		}
	} as const;

	const BLANK = {
		tagline: '',
		author: '',
		director: '',
		contact: '',
		draft_number: 0,
		draft_date: '',
		registration_number: '',
		footnote: ''
	};

	let copy = $derived(COPY[(kind ?? 'series') as ProjectKind]);

	let title = $state('');
	/** The front page the new script starts with */
	let art = $state(surpriseArt());
	let inputEl = $state<HTMLInputElement | null>(null);

	// Clear and focus the field each time the dialog is opened.
	$effect(() => {
		if (open) {
			title = '';
			art = surpriseArt();
			// Focus on next microtask so the input exists in the DOM.
			queueMicrotask(() => inputEl?.focus());
		}
	});

	function handleCreate() {
		const trimmed = title.trim() || copy.fallback;
		onConfirm(trimmed, $state.snapshot(art));
	}

	function handleCancel() {
		open = false;
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			open = false;
		} else if (event.target !== inputEl) {
			return; // buttons handle their own keys
		} else if (event.key === 'Enter') {
			event.preventDefault();
			handleCreate();
		} else {
			typeMalayalam(event);
		}
	}

	function handleBackdropClick(event: MouseEvent) {
		if (event.target === event.currentTarget) {
			open = false;
		}
	}
</script>

{#if open}
	<div
		class="modal-backdrop"
		onclick={handleBackdropClick}
		onkeydown={handleKeydown}
		role="dialog"
		aria-modal="true"
		aria-labelledby="new-project-heading"
		tabindex="-1"
	>
		<div class="window" use:focusTrap>
			<div class="desk">
				<div class="page">
					<TitlePage words={{ ...BLANK, title }} {art} emptyTitle={copy.fallback} />
				</div>
			</div>
			<div class="side">
				<div class="top">
					<h2 id="new-project-heading" class="display-title">{copy.headline}</h2>
					<LanguageSwitch />
				</div>
				<input
					bind:this={inputEl}
					bind:value={title}
					type="text"
					aria-label={copy.placeholder}
					placeholder={copy.placeholder}
					autocomplete="off"
					spellcheck="false"
				/>
				<button type="button" class="another" onclick={() => (art = surpriseArt(art))}
					>Another front page</button
				>
				<p>No name yet? Leave it empty. You can change it anytime.</p>
				<footer>
					<button type="button" class="cancel" onclick={handleCancel}>Cancel</button>
					<button type="button" class="create" onclick={handleCreate}>{copy.confirmLabel}</button>
				</footer>
			</div>
		</div>
	</div>
{/if}

<style>
	.another {
		align-self: flex-start;
		padding: 0;
		border: none;
		background: none;
		color: var(--accent);
		font: 600 13px var(--ui-font);
		cursor: pointer;
	}
	.another:hover {
		text-decoration: underline;
	}
	.modal-backdrop {
		position: fixed;
		inset: 0;
		z-index: var(--modal-z-stacked);
		display: grid;
		place-items: center;
		background: var(--backdrop);
		backdrop-filter: var(--backdrop-blur);
	}
	.window {
		display: grid;
		grid-template-columns: 270px minmax(0, 1fr);
		width: min(780px, 100vw - 48px);
		height: 380px;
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
	.desk {
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--sky);
	}
	.page {
		flex-shrink: 0;
		width: 216px;
	}
	.side {
		display: flex;
		flex-direction: column;
		padding: 34px 32px 24px;
	}
	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.top .display-title {
		font-size: 26px;
	}
	input {
		width: 100%;
		height: 60px;
		margin: 30px 0 14px;
		padding: 0 16px;
		border: 1px solid var(--border-medium);
		border-radius: 12px;
		background: var(--surface-base);
		color: var(--text-primary);
		font: 700 22px var(--display-font);
	}
	input::placeholder {
		font-weight: 400;
		color: var(--text-muted);
	}
	p {
		font-size: 13px;
		line-height: 1.6;
		color: var(--text-secondary);
	}
	footer {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
		margin-top: auto;
	}
	button {
		height: 42px;
		padding: 0 20px;
		border: none;
		border-radius: 11px;
		font: 600 14px var(--ui-font);
		cursor: pointer;
	}
	.cancel {
		background: none;
		color: var(--text-secondary);
	}
	.cancel:hover {
		background: var(--surface-hover);
	}
	.create {
		background: var(--primary);
		color: var(--text-on-primary);
	}
	.create:hover {
		background: var(--primary-hover);
	}
</style>
