<script lang="ts">
	import type { Snippet } from 'svelte';
	import '$lib/styles/tokens.css';
	import '$lib/styles/base.css';
	import '$lib/styles/window.css';
	import { documentStore } from '$lib/stores/documentStore.svelte';

	import { announcer } from '$lib/stores/announcer.svelte';

	let { children }: { children: Snippet } = $props();

	// Titles and Malayalam text everywhere follow the font the writer chose
	$effect(() => {
		document.documentElement.dataset.font =
			documentStore.currentFont === 'manjari' ? 'manjari' : 'noto-sans-malayalam';
	});
</script>

{@render children()}
<div class="heard-only" role="status" aria-live="polite">{announcer.text}</div>
