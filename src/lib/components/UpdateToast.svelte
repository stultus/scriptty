<script lang="ts">
	import Spot from './illustrations/Spot.svelte';
	import { updateStore } from '$lib/stores/updateStore.svelte';
	import { openUrl } from '@tauri-apps/plugin-opener';

	async function getUpdate() {
		try {
			await openUrl('https://stultus.in/scriptty');
		} catch (err) {
			console.error('Could not open download page', err);
		}
		updateStore.dismiss();
	}

	function later() {
		updateStore.dismiss();
	}
</script>

{#if updateStore.available}
	<div class="update-toast" role="status" aria-live="polite" aria-labelledby="update-title">
		<span class="bus"><Spot name="bus" width={150} /></span>

		<h2 id="update-title" class="update-title">
			Scriptty {updateStore.available.latestVersion} is out
		</h2>

		<p class="update-deck">
			You're on {updateStore.available.currentVersion}.
		</p>

		<div class="update-actions">
			<button type="button" class="later" onclick={later}>Later</button>
			<button type="button" class="primary" onclick={getUpdate}> Get update </button>
		</div>
	</div>
{/if}

<style>
	.update-toast {
		position: fixed;
		bottom: 22px;
		right: 22px;
		z-index: 900;
		width: 320px;
		padding: 18px 22px 16px;
		background: var(--surface-float);
		border: 1px solid var(--border-medium);
		border-radius: var(--radius-lg);
		box-shadow:
			0 14px 36px var(--shadow-heavy),
			0 2px 6px var(--shadow-soft);
		animation: update-slide-in var(--motion-slow) cubic-bezier(0.2, 0.7, 0.3, 1);
		overflow: hidden;
		text-align: left;
	}

	/* Lighter slide travel (8px) — the toast is informational, not
     urgent. Smaller motion arc reads as a nudge rather than an alert. */
	@keyframes update-slide-in {
		from {
			transform: translateY(10px);
			opacity: 0;
		}
		to {
			transform: translateY(0);
			opacity: 1;
		}
	}

	/* The bus pulls in once, when the message appears */
	.bus {
		display: block;
		width: 150px;
		animation: pull-in 900ms cubic-bezier(0.16, 0.8, 0.3, 1);
	}
	@keyframes pull-in {
		from {
			transform: translateX(-210px);
		}
	}

	.update-title {
		margin: 14px 0 0;
		font-family: var(--display-font);
		font-size: 22px;
		font-weight: 600;
		line-height: 1.2;
		color: var(--text-primary);
	}

	.update-deck {
		margin: 2px 0 14px;
		font-family: var(--ui-font);
		font-size: 14px;
		line-height: 1.4;
		color: var(--text-muted);
	}

	.update-actions {
		display: flex;
		gap: 8px;
		justify-content: flex-end;
	}

	.update-actions button {
		padding: 7px 14px;
		border-radius: var(--radius-sm);
		font-size: 13px;
		font-weight: 500;
		border: 1px solid transparent;
		cursor: pointer;
		font-family: var(--ui-font);
		transition:
			background-color var(--motion-fast, var(--motion-fast)) ease,
			color var(--motion-fast, var(--motion-fast)) ease;
	}

	.update-actions .later {
		background: transparent;
		color: var(--text-secondary);
	}

	.update-actions .later:hover {
		background: var(--surface-hover);
		color: var(--text-primary);
	}

	.update-actions .primary {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		background: var(--primary);
		color: var(--text-on-primary);
	}

	.update-actions .primary:hover {
		background: var(--primary-hover);
	}

	.update-actions button:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
</style>
