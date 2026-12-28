<script lang="ts">
	import { focusTrap } from '$lib/actions/focusTrap';
	import { documentStore } from '$lib/stores/documentStore.svelte';

	import Icon from './Icon.svelte';
	import Spinner from './Spinner.svelte';

	type Format = 'fountain' | 'fdx';
	type Destination = 'film' | 'episode';

	interface Props {
		open: boolean;
		/** Asks for the file and reads it. False when no file was chosen. */
		onStart: (format: Format, asEpisode: boolean) => Promise<boolean>;
	}

	let { open = $bindable(false), onStart }: Props = $props();

	let format = $state<Format>('fountain');
	let destination = $state<Destination>('film');

	// Episode destination is shown but disabled in non-series mode.
	// Hiding it would make the menu feel different per project type,
	// which the design skill flagged as a discoverability problem.
	const isSeries = $derived(documentStore.isSeries);
	const seriesTitle = $derived(documentStore.document?.series?.title?.trim() || 'Untitled Series');

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			handleCancel();
		} else if (event.key === 'Enter') {
			const target = event.target as HTMLElement | null;
			if (target?.tagName !== 'BUTTON') {
				event.preventDefault();
				handleContinue();
			}
		}
	}

	function handleBackdropClick(event: MouseEvent) {
		if (event.target === event.currentTarget) {
			handleCancel();
		}
	}

	let working = $state(false);

	async function handleContinue() {
		if (working) return;
		working = true;
		try {
			// Without a file the window stays, so the choices are not lost
			if (await onStart(format, destination === 'episode')) open = false;
		} finally {
			working = false;
		}
	}

	function handleCancel() {
		if (!working) open = false;
	}

	// focusTrap lands on the first focusable descendant (the close
	// button, in source order). Override so initial focus lands on the
	// first meaningful choice instead.
	let firstChoices = $state<HTMLElement | null>(null);
	$effect(() => {
		if (open) {
			// The series may have been closed since the last time
			if (!isSeries) destination = 'film';
			queueMicrotask(() => firstChoices?.querySelector('button')?.focus());
		}
	});
</script>

{#snippet choice(name: string, about: string, on: boolean, pick: () => void, off = false)}
	<button type="button" class="choice" aria-pressed={on} disabled={off || working} onclick={pick}>
		<span>{name}</span><small>{about}</small>
	</button>
{/snippet}

{#if open}
	<div
		class="window-backdrop"
		onclick={handleBackdropClick}
		onkeydown={handleKeydown}
		role="dialog"
		aria-modal="true"
		aria-labelledby="import-wizard-title"
		tabindex="-1"
	>
		<div class="small-window import" use:focusTrap>
			<h2 id="import-wizard-title" class="display-title">Import a script</h2>
			<button
				type="button"
				class="window-close"
				onclick={handleCancel}
				disabled={working}
				aria-label="Close import"><Icon name="close" /></button
			>

			<div role="group" aria-labelledby="import-from">
				<h3 id="import-from">Where was it written?</h3>
				<div class="pair" bind:this={firstChoices}>
					{@render choice(
						'Fountain',
						'Highland, Slugline, Beat and others. Files end in .fountain',
						format === 'fountain',
						() => (format = 'fountain')
					)}
					{@render choice(
						'Final Draft',
						'Version 8 or later. Files end in .fdx',
						format === 'fdx',
						() => (format = 'fdx')
					)}
				</div>
			</div>

			<div role="group" aria-labelledby="import-to">
				<h3 id="import-to">Where should it go?</h3>
				<div class="pair">
					{@render choice(
						'A new film',
						'Opens in place of the script you have open',
						destination === 'film',
						() => (destination = 'film')
					)}
					{@render choice(
						'A new episode',
						isSeries ? `Added at the end of ${seriesTitle}` : 'Open a series first',
						destination === 'episode',
						() => (destination = 'episode'),
						!isSeries
					)}
				</div>
			</div>

			<div class="window-foot">
				<button type="button" onclick={handleCancel} disabled={working}>Cancel</button>
				<button
					type="button"
					class="main"
					onclick={handleContinue}
					disabled={working}
					aria-busy={working}
					>{#if working}<Spinner size={16} />{/if}Choose a file</button
				>
			</div>
		</div>
	</div>
{/if}

<style>
	.import {
		width: 620px;
	}
	h3 {
		margin-bottom: 12px;
		font: 700 17px/1.4 var(--display-font);
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.choice {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-height: 92px;
		padding: 15px 17px;
		border: 2px solid var(--border-subtle);
		border-radius: 14px;
		background: none;
		color: var(--text-primary);
		font: 600 15px/1.4 var(--ui-font);
		text-align: left;
		cursor: pointer;
	}
	small {
		font-size: 12.5px;
		font-weight: 400;
		color: var(--text-secondary);
	}
	.choice:hover:not(:disabled) {
		border-color: var(--border-strong);
	}
	.choice[aria-pressed='true'] {
		border-color: var(--accent);
		background: var(--accent-muted);
	}
	.choice:disabled {
		cursor: default;
		opacity: 0.55;
	}
</style>
