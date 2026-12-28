<script lang="ts">
	// What a list shows before it has anything in it: a drawing, one line that
	// says what belongs here, and the button that starts it.
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import Spot, { type SpotName } from './illustrations/Spot.svelte';

	let {
		art,
		title,
		action,
		onAction,
		width = 180,
		children
	}: {
		art: SpotName;
		title: string;
		action?: string;
		onAction?: () => void;
		width?: number;
		children?: Snippet;
	} = $props();
</script>

<div class="empty-state">
	<Spot name={art} {width} />
	<p class="empty-title">{title}</p>
	{#if children}<p class="empty-hint">{@render children()}</p>{/if}
	{#if action}
		<button type="button" class="empty-cta" onclick={onAction}
			><Icon name="plus" size={14} />{action}</button
		>
	{/if}
</div>

<style>
	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		padding: 48px 28px;
		text-align: center;
	}
	.empty-title {
		margin-top: 12px;
		font-family: var(--display-font);
		font-size: 18px;
		font-weight: 700;
		color: var(--text-primary);
	}
	.empty-hint {
		max-width: 46ch;
		font-size: 13px;
		line-height: 1.55;
		color: var(--text-muted);
	}
	.empty-cta {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 34px;
		margin-top: 8px;
		padding: 8px 14px;
		border: none;
		border-radius: var(--radius);
		background: var(--accent-muted);
		color: var(--accent);
		font: 600 13px var(--ui-font);
		cursor: pointer;
	}
	.empty-cta:hover {
		background: var(--accent);
		color: var(--text-on-accent);
	}
</style>
