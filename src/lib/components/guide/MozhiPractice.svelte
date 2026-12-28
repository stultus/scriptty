<script lang="ts">
	// Type a word in English letters and see it in Malayalam. It has its own
	// engine, so it never touches the writer's language setting.
	import Icon from '../Icon.svelte';
	import { MozhiEngine } from '$lib/editor/input/mozhi';

	const WORDS = ['chaaya', 'mazha', 'veeT', 'raathri', 'sinima'];

	function convert(latin: string): string {
		const engine = new MozhiEngine();
		let out = '';
		for (const letter of latin) {
			if (letter === ' ') {
				engine.reset();
				out += letter;
				continue;
			}
			const result = engine.processKey(letter);
			if (result) out = out.slice(0, out.length - result.deleteBack) + result.text;
			else out += letter;
		}
		return out;
	}
	let typed = $state('chaaya');
	let result = $derived(convert(typed));
</script>

<div class="mozhi">
	<p class="result" aria-live="polite">{result || 'ക'}</p>
	<label>
		<span>Type here</span>
		<input
			type="text"
			spellcheck="false"
			autocapitalize="off"
			autocomplete="off"
			maxlength="28"
			bind:value={typed}
			onkeydown={(e) => {
				if (e.key.startsWith('Arrow')) e.stopPropagation();
			}}
		/>
	</label>
	<div class="words">
		{#each WORDS as word (word)}
			<button type="button" class:on={typed === word} onclick={() => (typed = word)}
				>{word}<Icon name="right" size={12} /><b>{convert(word)}</b></button
			>
		{/each}
	</div>
</div>

<style>
	.mozhi {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 22px;
		width: min(380px, 100%);
	}
	.result {
		min-height: 96px;
		font-family: var(--display-font);
		font-size: 58px;
		font-weight: 700;
		line-height: 1.6;
		text-align: center;
		overflow-wrap: anywhere;
		color: var(--line);
	}
	label {
		width: 100%;
	}
	label span {
		display: block;
		margin-bottom: 6px;
		font-size: 13px;
		color: var(--line);
	}
	input {
		width: 100%;
		height: 48px;
		padding: 0 16px;
		border: 2px solid var(--line);
		border-radius: 12px;
		outline: none;
		background: var(--surface-float);
		color: var(--text-primary);
		font:
			400 19px 'Courier Prime',
			monospace;
	}
	input:focus {
		box-shadow: 0 0 0 3px var(--accent);
	}
	.words {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 8px;
	}
	.words button {
		display: flex;
		align-items: center;
		gap: 5px;
		padding: 5px 12px;
		border: none;
		border-radius: 20px;
		background: var(--surface-float);
		color: var(--text-secondary);
		font: 400 13px var(--ui-font);
		cursor: pointer;
	}
	.words button.on {
		background: var(--accent);
		color: var(--text-on-accent);
	}
	b {
		font-family: var(--display-font);
	}
</style>
