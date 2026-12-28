<script lang="ts">
	import { focusTrap } from '$lib/actions/focusTrap';
	import { typeMalayalam } from '$lib/editor/input/typeMalayalam';
	import ElementIcon, { hasElementIcon } from './ElementIcon.svelte';
	import Icon from './Icon.svelte';
	import Spinner from './Spinner.svelte';
	import { parsePastedScript } from '$lib/editor/parsePastedScript';

	let {
		open = $bindable(false),
		onConfirm
	}: {
		open: boolean;
		onConfirm: (parsedContent: unknown) => void | Promise<void>;
	} = $props();

	let pasted = $state('');
	let textareaEl = $state<HTMLTextAreaElement | null>(null);

	// Live preview — re-parses on every keystroke (cheap; the input is
	// capped by what the user can paste, and the parser is one linear pass).
	let parsed = $derived.by(() => {
		if (!pasted.trim()) return null;
		return parsePastedScript(pasted);
	});

	let working = $state(false);

	function elementText(node: { type: string; content?: Array<{ text?: string }> }): string {
		return (node.content ?? []).map((c) => c.text ?? '').join('');
	}

	$effect(() => {
		if (open) {
			pasted = '';
			// Defer focus until the textarea exists in the DOM.
			queueMicrotask(() => textareaEl?.focus());
		}
	});

	function handleCancel() {
		open = false;
	}

	async function handleConfirm() {
		if (!parsed) return;
		working = true;
		try {
			await onConfirm(parsed);
		} finally {
			working = false;
		}
	}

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
</script>

{#if open}
	<div
		class="window-backdrop"
		onclick={(event) => {
			// A stray click should not throw away what was pasted
			if (!pasted.trim()) handleBackdropClick(event);
		}}
		onkeydown={handleKeydown}
		role="dialog"
		aria-modal="true"
		aria-labelledby="paste-title"
		tabindex="-1"
	>
		<div class="small-window paste" use:focusTrap>
			<div>
				<h2 id="paste-title" class="display-title">Paste a script</h2>
				<p>
					Paste from an email, a document or a chat. Scriptty finds the scenes, names and dialogue.
					A Malayalam name needs a colon after it, like <b>രമേശ്:</b>
				</p>
			</div>
			<button type="button" class="window-close" onclick={handleCancel} aria-label="Close paste"
				><Icon name="close" /></button
			>

			<div class="sides">
				<textarea
					bind:this={textareaEl}
					bind:value={pasted}
					onkeydown={typeMalayalam}
					aria-label="Script to paste"
					placeholder="Paste here"
					spellcheck="false"></textarea>

				<div class="found" role="region" aria-label="What Scriptty found">
					{#if parsed && parsed.content.length > 0}
						<ol>
							{#each parsed.content as node, i (i)}
								<li data-type={node.type}>
									{#if hasElementIcon(node.type)}<ElementIcon type={node.type} size={16} />{/if}
									<span>{elementText(node)}</span>
								</li>
							{/each}
						</ol>
					{:else}
						<p>What Scriptty finds shows here. You can correct it on the page afterwards.</p>
					{/if}
				</div>
			</div>

			<div class="window-foot">
				<button type="button" onclick={handleCancel}>Cancel</button>
				<button
					type="button"
					class="main"
					onclick={handleConfirm}
					disabled={!parsed || working}
					aria-busy={working}
					>{#if working}<Spinner size={16} />{/if}Open as a script</button
				>
			</div>
		</div>
	</div>
{/if}

<style>
	.paste {
		width: 900px;
	}
	.paste p {
		max-width: 62ch;
		margin-top: 6px;
		font-size: 14px;
		line-height: 1.6;
		color: var(--text-secondary);
	}
	.sides {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
		height: min(420px, 100vh - 330px);
		min-height: 180px;
	}
	textarea,
	.found {
		overflow-y: auto;
		padding: 16px 18px;
		border: 1px solid var(--border-medium);
		border-radius: 14px;
		font:
			400 14px/1.6 'Courier Prime',
			var(--display-font),
			monospace;
		overflow-wrap: anywhere;
	}
	textarea {
		resize: none;
		background: var(--surface-base);
		color: var(--text-primary);
	}
	textarea::placeholder {
		color: var(--text-muted);
	}
	/* The page the pasted words turn into */
	.found {
		border-color: transparent;
		background: var(--page-bg);
		color: var(--text-on-page);
	}
	.found p {
		margin: 0;
		font-family: var(--ui-font);
		color: var(--text-on-page-muted);
	}
	ol {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 0;
		list-style: none;
	}
	li {
		display: grid;
		grid-template-columns: 16px 1fr;
		gap: 12px;
		align-items: start;
	}
	li :global(svg) {
		margin-top: 3px;
		opacity: 0.6;
	}
	[data-type='scene_heading'],
	[data-type='character'] {
		font-weight: 700;
	}
	[data-type='dialogue'] span,
	[data-type='parenthetical'] span {
		padding-left: 20px;
	}
	[data-type='character'] span {
		padding-left: 50px;
	}
	[data-type='transition'] span {
		text-align: right;
	}
</style>
