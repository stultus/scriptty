<script lang="ts">
	import { themeStore } from '$lib/stores/themeStore.svelte';
	import TeaShopScene from './illustrations/TeaShopScene.svelte';
	import { invoke } from '@tauri-apps/api/core';
	import { getVersion } from '@tauri-apps/api/app';
	import { onMount } from 'svelte';
	import { focusTrap } from '$lib/actions/focusTrap';

	let { open = $bindable(false) }: { open: boolean } = $props();

	let version = $state('');
	onMount(async () => {
		try {
			version = await getVersion();
		} catch {
			version = '';
		}
	});

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			open = false;
		}
	}

	function handleBackdropClick(event: MouseEvent) {
		if (event.target === event.currentTarget) {
			open = false;
		}
	}

	async function openExternal(event: MouseEvent, url: string) {
		event.preventDefault();
		event.stopPropagation();
		try {
			await invoke('open_external_url', { url });
		} catch (err) {
			// If the OS blocks the open (sandbox rejection, missing xdg-open, etc.)
			// at least leave a breadcrumb in the console instead of looking frozen.
			console.error('Failed to open external URL', url, err);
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
		tabindex="-1"
	>
		<div class="modal-card" use:focusTrap>
			<div class="scene"><TeaShopScene night={themeStore.current === 'dark'} /></div>
			<h1 class="app-display">Scriptty</h1>
			{#if version}<p class="version">Version {version}</p>{/if}
			<p class="tagline">Write in the language you dream in.</p>

			<div class="credits-section">
				<h3 class="credits-heading">Developers</h3>
				<p class="credits-name">
					Hrishikesh Bhaskaran <span class="credits-handle">(stultus)</span>
				</p>
				<p class="credits-contact">
					<a
						href="mailto:hello@stultus.in"
						class="credits-link"
						onclick={(e) => openExternal(e, 'mailto:hello@stultus.in')}>hello@stultus.in</a
					>
					&middot;
					<a
						href="https://stultus.in"
						class="credits-link"
						onclick={(e) => openExternal(e, 'https://stultus.in')}>stultus.in</a
					>
				</p>
				<p class="credits-name with-gap">Hiran Venugopalan</p>
				<p class="credits-contact">
					<a
						href="mailto:hiran.v@gmail.com"
						class="credits-link"
						onclick={(e) => openExternal(e, 'mailto:hiran.v@gmail.com')}>hiran.v@gmail.com</a
					>
					&middot;
					<a
						href="https://hiran.in"
						class="credits-link"
						onclick={(e) => openExternal(e, 'https://hiran.in')}>hiran.in</a
					>
				</p>
				<p class="credits-name with-gap">Abraham Joseph</p>
				<p class="credits-contact">
					<a
						href="mailto:dreamingnomad@gmail.com"
						class="credits-link"
						onclick={(e) => openExternal(e, 'mailto:dreamingnomad@gmail.com')}
						>dreamingnomad@gmail.com</a
					>
				</p>
			</div>

			<div class="credits-section">
				<h3 class="credits-heading">Inputs &amp; Feedback</h3>
				<p class="credits-name">Aashiq Abu <span class="credits-handle">(Filmmaker)</span></p>
				<p class="credits-name">Sijith Vijayakumar</p>
			</div>

			<p class="license">
				Titles in Nupuram, scripts in Courier Prime, Manjari and Noto Sans Malayalam.
			</p>
			<p class="license">MIT License &middot; &copy; 2026 Hrishikesh B.</p>

			<div class="modal-footer">
				<button
					class="btn-ghost"
					onclick={() => {
						open = false;
					}}>Close</button
				>
			</div>
		</div>
	</div>
{/if}

<style>
	.modal-backdrop {
		position: fixed;
		inset: 0;
		background: var(--backdrop);
		backdrop-filter: var(--backdrop-blur);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: var(--modal-z);
	}

	.modal-card {
		width: var(--modal-w-base);
		max-width: 90vw;
		max-height: 92vh;
		overflow-y: auto;
		background: var(--surface-float);
		border-radius: var(--modal-radius);
		box-shadow: var(--modal-shadow);
		animation: modal-in var(--modal-anim-duration) ease-out;
		font-family: var(--ui-font);
		padding-bottom: 20px;
	}
	.modal-card > :global(:not(.scene)) {
		margin-left: var(--modal-padding);
		margin-right: var(--modal-padding);
	}

	.scene {
		height: 170px;
		overflow: hidden;
		background: var(--sky);
	}

	.app-display {
		margin-top: 20px;
		font-family: var(--display-font);
		font-size: 34px;
		font-weight: 700;
		line-height: 1.1;
		color: var(--text-primary);
	}
	.version {
		margin-top: 4px;
		font-size: 13px;
		color: var(--text-muted);
	}
	.tagline {
		margin-top: 10px;
		font-size: 15px;
		color: var(--text-secondary);
	}

	.credits-section {
		margin-top: 20px;
	}
	.credits-heading {
		margin-bottom: 6px;
		font-size: 13px;
		font-weight: 600;
		color: var(--text-muted);
	}
	.credits-name {
		font-size: 14px;
		font-weight: 600;
		color: var(--text-primary);
	}
	.credits-handle {
		font-weight: 400;
		color: var(--text-muted);
	}
	.with-gap {
		margin-top: 8px;
	}
	.credits-contact {
		font-size: 13px;
		color: var(--text-muted);
	}
	.credits-link {
		color: var(--accent);
		text-decoration: none;
	}
	.credits-link:hover {
		text-decoration: underline;
	}
	.license {
		margin-top: 18px;
		font-size: 12px;
		line-height: 1.5;
		color: var(--text-muted);
	}
	.license + .license {
		margin-top: 2px;
	}

	@keyframes modal-in {
		from {
			opacity: 0;
			transform: scale(0.97);
		}
		to {
			opacity: 1;
			transform: scale(1);
		}
	}

	.modal-footer {
		margin-top: 18px;
		align-self: stretch;
		display: flex;
		justify-content: center;
	}

	.btn-ghost {
		height: 28px;
		padding: 0 16px;
		border-radius: var(--radius-sm);
		border: none;
		background: transparent;
		color: var(--text-secondary);
		font-size: 12px;
		font-family: var(--ui-font);
		cursor: pointer;
		transition:
			background 120ms ease,
			color 120ms ease;
	}

	.btn-ghost:hover {
		background: var(--surface-hover);
		color: var(--text-primary);
	}
</style>
