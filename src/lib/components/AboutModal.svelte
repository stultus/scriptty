<script lang="ts">
	// About: the end credits of a film.
	import { themeStore } from '$lib/stores/themeStore.svelte';
	import Icon from './Icon.svelte';
	import Logo from './illustrations/Logo.svelte';
	import TeaShopScene from './illustrations/TeaShopScene.svelte';
	import { invoke } from '@tauri-apps/api/core';
	import { getVersion } from '@tauri-apps/api/app';
	import { onMount } from 'svelte';
	import { focusTrap } from '$lib/actions/focusTrap';

	let { open = $bindable(false) }: { open: boolean } = $props();

	const DEVELOPERS: { name: string; also?: string; email: string; site?: string }[] = [
		{
			name: 'Hrishikesh Bhaskaran',
			also: 'stultus',
			email: 'hello@stultus.in',
			site: 'stultus.in'
		},
		{ name: 'Hiran Venugopalan', email: 'hiran.v@gmail.com', site: 'hiran.in' },
		{ name: 'Abraham Joseph', email: 'dreamingnomad@gmail.com' }
	];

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

{#snippet link(url: string, text: string)}
	<!-- Opens in the browser, not in the app -->
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
	<a href={url} onclick={(e) => openExternal(e, url)}>{text}</a>
{/snippet}

{#if open}
	<div
		class="modal-backdrop"
		onclick={handleBackdropClick}
		onkeydown={handleKeydown}
		role="dialog"
		aria-modal="true"
		aria-labelledby="about-title"
		tabindex="-1"
	>
		<div class="card" use:focusTrap>
			<button
				type="button"
				class="close"
				onclick={() => {
					open = false;
				}}
				aria-label="Close"><Icon name="close" /></button
			>
			<div class="opening">
				<div class="title">
					<h1 id="about-title"><Logo size={60} stroke={30} />Scriptty</h1>
					<p>Write in the language you dream in.</p>
				</div>
				<div class="scene"><TeaShopScene night={themeStore.isDark} /></div>
			</div>

			<div class="credits">
				<h2>Developers</h2>
				<ul class="people">
					{#each DEVELOPERS as person (person.name)}
						<li>
							<strong>{person.name}</strong>
							{#if person.also}<span>{person.also}</span>{/if}
							{@render link(`mailto:${person.email}`, person.email)}
							{#if person.site}{@render link(`https://${person.site}`, person.site)}{/if}
						</li>
					{/each}
				</ul>

				<h2>Inputs and feedback</h2>
				<ul class="people">
					<li><strong>Aashiq Abu</strong><span>Filmmaker</span></li>
					<li><strong>Sijith Vijayakumar</strong></li>
				</ul>
			</div>

			<footer>
				<p>
					{version ? `Version ${version}. ` : ''}Free and open source, under the MIT License. © 2026
					Hrishikesh B.
				</p>
				<p>Set in Manjari, Noto Sans Malayalam and Courier Prime. The logo is in Nupuram.</p>
				<p class="links">
					{@render link('https://stultus.in/scriptty', 'Website')}
					{@render link('https://github.com/stultus/scriptty', 'Source code')}
					{@render link('https://github.com/stultus/scriptty/issues', 'Report a problem')}
				</p>
			</footer>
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
	.card {
		position: relative;
		width: min(820px, 100vw - 48px);
		max-height: calc(100vh - 48px);
		overflow-y: auto;
		border-radius: 20px;
		background: var(--surface-float);
		color: var(--text-primary);
		box-shadow: var(--modal-shadow);
		font-family: var(--ui-font);
		text-align: center;
		animation: arrive var(--modal-anim-duration) ease-out;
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
		z-index: 2;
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
	.opening {
		position: relative;
		overflow: hidden;
		background: var(--sky);
		color: var(--line);
	}
	.title {
		padding: 40px 24px 0;
	}
	h1 {
		display: inline-flex;
		align-items: center;
		gap: 14px;
		font: 700 60px/1 var(--logo-font);
	}
	.title p {
		margin-top: 12px;
		font-size: 17px;
	}
	.scene {
		width: 100%;
		margin-top: -8px;
	}
	.credits {
		padding: 40px 40px 0;
	}
	h2 {
		font: 400 14px var(--ui-font);
		color: var(--text-muted);
	}
	.people {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 20px 52px;
		margin: 12px 0 36px;
		list-style: none;
	}
	.people li {
		display: flex;
		flex-direction: column;
		gap: 2px;
		font-size: 13px;
		color: var(--text-secondary);
	}
	strong {
		font: 700 19px/1.4 var(--display-font);
		color: var(--text-primary);
	}
	a {
		color: var(--accent);
		text-decoration: none;
	}
	a:hover {
		text-decoration: underline;
	}
	footer {
		padding: 24px 40px 32px;
		background: var(--surface-elevated);
		font-size: 13px;
		line-height: 1.7;
		color: var(--text-secondary);
	}
	.links {
		display: flex;
		justify-content: center;
		gap: 28px;
		margin-top: 12px;
		font-weight: 600;
	}
</style>
