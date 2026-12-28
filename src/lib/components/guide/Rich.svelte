<script lang="ts">
	// Shows guide text: **bold** and {Cmd+S} for keys.
	import Keys from './Keys.svelte';
	let { text }: { text: string } = $props();
	let parts = $derived(text.split(/(\*\*[^*]+\*\*|\{[^}]+\})/));
</script>

{#each parts as part, i (i)}{#if part.startsWith('**')}<strong>{part.slice(2, -2)}</strong
		>{:else if part.startsWith('{')}<Keys combo={part.slice(1, -1)} />{:else}{part}{/if}{/each}
