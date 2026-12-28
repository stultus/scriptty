<script lang="ts">
	// A tiny script to press Tab and Enter in. The rules are the same as in the
	// real editor (src/lib/editor/keymap.ts): Enter starts a line, Tab changes
	// the one you are on.
	import ElementIcon, { type ElementType } from '../ElementIcon.svelte';

	const NAMES: Record<ElementType, string> = {
		scene_heading: 'Scene heading',
		action: 'Action',
		character: 'Character',
		parenthetical: 'Parenthetical',
		dialogue: 'Dialogue',
		transition: 'Transition'
	};
	const NEXT: Record<ElementType, { Enter: ElementType; Tab?: ElementType }> = {
		scene_heading: { Enter: 'action' },
		action: { Enter: 'action', Tab: 'character' },
		character: { Enter: 'dialogue', Tab: 'action' },
		dialogue: { Enter: 'character', Tab: 'parenthetical' },
		parenthetical: { Enter: 'dialogue', Tab: 'character' },
		transition: { Enter: 'action' }
	};
	const WORDS: Record<ElementType, string[]> = {
		scene_heading: ['EXT. ചായക്കട - NIGHT'],
		action: ['മഴ. രമേഷ് കടയിലേക്ക് ഓടിക്കയറുന്നു.', 'He shakes the rain off his bag.'],
		character: ['രമേഷ്', 'ബിന്ദു'],
		dialogue: ['ചേച്ചീ, ഒരു ചായ.', 'Last bus പോയി.'],
		parenthetical: ['(ചിരിച്ചുകൊണ്ട്)', '(softly)'],
		transition: ['CUT TO:']
	};

	interface Line {
		id: number;
		type: ElementType;
		text: string;
	}
	const first: Line = { id: 0, type: 'scene_heading', text: WORDS.scene_heading[0] };
	let lines = $state<Line[]>([first]);
	let current = $derived(lines[lines.length - 1]);
	let next = $derived(NEXT[current.type]);
	let shown = $derived(lines.slice(-5));

	function press(key: 'Enter' | 'Tab') {
		const type = next[key];
		if (!type) return;
		const before = key === 'Tab' ? lines.slice(0, -1) : lines;
		const used = before.filter((l) => l.type === type).length;
		lines = [...before, { id: current.id + 1, type, text: WORDS[type][used % WORDS[type].length] }];
	}

	let practice = $state<HTMLElement | null>(null);

	function handleKey(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			// Leave the box, not the guide
			event.stopPropagation();
			practice?.querySelector<HTMLElement>('.choices button:not(:disabled)')?.focus();
			return;
		}
		if ((event.key !== 'Enter' && event.key !== 'Tab') || event.shiftKey) return;
		if (event.target !== event.currentTarget) return;
		event.preventDefault();
		event.stopPropagation();
		press(event.key);
	}
</script>

<div class="practice" bind:this={practice}>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<div
		class="paper"
		role="group"
		aria-label="Practice page. Press Tab or Enter. Escape leaves it."
		tabindex="0"
		onkeydown={handleKey}
	>
		{#each shown as line (line.id)}
			<p class={line.type} class:now={line.id === current.id}>{line.text}</p>
		{/each}
	</div>

	<div class="now-label" aria-live="polite">
		<ElementIcon type={current.type} size={20} />{NAMES[current.type]}
	</div>
	<div class="choices">
		{#each ['Tab', 'Enter'] as const as key (key)}
			{@const to = next[key]}
			<button type="button" disabled={!to} onclick={() => press(key)}>
				<kbd>{key}</kbd>
				<small>{!to ? 'Not used here' : key === 'Tab' ? 'Change it to' : 'Start a new line'}</small>
				<span>
					{#if to}<ElementIcon type={to} />{NAMES[to]}{/if}
				</span>
			</button>
		{/each}
	</div>
</div>

<style>
	.practice {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16px;
		width: min(380px, 100%);
	}
	.paper {
		display: flex;
		flex-direction: column;
		gap: 10px;
		width: 100%;
		height: 236px;
		overflow: hidden;
		padding: 22px 26px;
		border-radius: 3px;
		outline: none;
		background: var(--page-bg);
		color: var(--text-on-page);
		box-shadow: 0 10px 30px var(--shadow-medium);
		font-family: 'Courier Prime', var(--display-font), monospace;
		font-size: 14px;
		line-height: 1.4;
	}
	.paper:focus {
		box-shadow:
			0 0 0 3px var(--accent),
			0 10px 30px var(--shadow-medium);
	}
	.paper p {
		opacity: 0.6;
	}
	.paper p.now {
		opacity: 1;
	}
	.now::after {
		content: '';
		display: inline-block;
		width: 2px;
		height: 1.1em;
		margin-left: 2px;
		vertical-align: text-bottom;
		background: var(--text-on-page);
	}
	.scene_heading {
		font-weight: 700;
	}
	.character,
	.dialogue,
	.parenthetical {
		text-align: center;
	}
	.character {
		font-weight: 700;
	}
	.now-label {
		display: flex;
		align-items: center;
		gap: 8px;
		font-weight: 600;
		color: var(--line);
	}
	.choices {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
		width: 100%;
	}
	.choices button {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		padding: 14px 8px;
		border: 2px solid var(--line);
		border-bottom-width: 5px;
		border-radius: 14px;
		background: var(--surface-float);
		color: var(--text-primary);
		font-family: var(--ui-font);
		cursor: pointer;
	}
	.choices button:active:not(:disabled) {
		border-bottom-width: 2px;
		margin-top: 3px;
	}
	.choices button:disabled {
		opacity: 0.45;
		cursor: default;
	}
	kbd {
		font: 700 17px var(--ui-font);
	}
	.choices small {
		font-size: 12px;
		color: var(--text-secondary);
	}
	.choices span {
		display: flex;
		min-height: 20px;
		align-items: center;
		gap: 6px;
		font-size: 14px;
		font-weight: 600;
	}
</style>
