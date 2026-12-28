<script lang="ts">
	// English or Malayalam, for windows that cover the status bar.
	import InputMark from './InputMark.svelte';
	import { InputModeManager } from '$lib/editor/input/InputModeManager';

	const input = InputModeManager.getInstance();
	let malayalam = $state(input.isMalayalam);
	$effect(() =>
		input.subscribe(() => {
			malayalam = input.isMalayalam;
		})
	);

	/** Keeps the cursor in the text box while a button here is clicked */
	const keepCursor = (event: MouseEvent) => event.preventDefault();

	function choose(want: boolean) {
		if (want !== input.isMalayalam) input.toggle();
	}
</script>

<div class="language" role="group" aria-label="Typing language" title="Switch with Ctrl + Space">
	<button
		type="button"
		aria-pressed={!malayalam}
		onmousedown={keepCursor}
		onclick={() => choose(false)}><InputMark kind="english" on={!malayalam} />English</button
	>
	<button
		type="button"
		aria-pressed={malayalam}
		onmousedown={keepCursor}
		onclick={() => choose(true)}><InputMark kind="malayalam" on={malayalam} />മലയാളം</button
	>
</div>

<style>
	.language {
		display: flex;
		flex-shrink: 0;
		padding: 3px;
		border-radius: 10px;
		background: var(--surface-hover);
	}
	button {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 32px;
		padding: 0 12px 0 6px;
		border: none;
		border-radius: 8px;
		background: none;
		color: var(--text-secondary);
		font: 600 12px var(--ui-font);
		cursor: pointer;
	}
	[aria-pressed='true'] {
		background: var(--surface-float);
		color: var(--text-primary);
		box-shadow: 0 1px 3px var(--shadow-medium);
	}
</style>
