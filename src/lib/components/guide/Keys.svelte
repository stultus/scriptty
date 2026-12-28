<script lang="ts" module>
	const onMac = typeof navigator !== 'undefined' && /Mac/.test(navigator.userAgent);
	const NAMES: Record<string, string> = onMac
		? { Cmd: '⌘', Shift: '⇧', Alt: '⌥', Ctrl: 'Ctrl' }
		: { Cmd: 'Ctrl' };
	/** "Cmd+Shift+K" as the key names on this computer */
	export function keyNames(combo: string): string[] {
		return combo.split('+').map((k) => NAMES[k] ?? k);
	}
</script>

<script lang="ts">
	let { combo, large = false }: { combo: string; large?: boolean } = $props();
</script>

<span class="keys" class:large
	>{#each keyNames(combo) as key, i (i)}<kbd>{key}</kbd>{/each}</span
>

<style>
	.keys {
		display: inline-flex;
		gap: 3px;
		white-space: nowrap;
	}
	kbd {
		display: inline-grid;
		place-items: center;
		min-width: 24px;
		height: 24px;
		padding: 0 7px;
		border: 1px solid var(--border-medium);
		border-bottom-width: 3px;
		border-radius: 6px;
		background: var(--surface-float);
		color: var(--text-primary);
		font: 600 12px/1 var(--ui-font);
	}
	.large {
		gap: 10px;
	}
	.large kbd {
		min-width: 72px;
		height: 72px;
		padding: 0 20px;
		border: 2px solid var(--line);
		border-bottom-width: 7px;
		border-radius: 16px;
		font-size: 20px;
	}
</style>
