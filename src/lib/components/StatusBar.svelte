<script lang="ts">
	import { InputModeManager } from '$lib/editor/input/InputModeManager';
	import Icon from './Icon.svelte';
	import InputMark from './InputMark.svelte';
	import { documentStore } from '$lib/stores/documentStore.svelte';

	let {
		rightContent,
		onOpenPalette,
		onOpenSettings,
		onShowHelp
	}: {
		rightContent?: import('svelte').Snippet;
		onOpenPalette?: () => void;
		onOpenSettings?: () => void;
		onShowHelp?: () => void;
	} = $props();

	const inputManager = InputModeManager.getInstance();
	let isMalayalam = $state(inputManager.isMalayalam);
	let scheme = $state(inputManager.scheme);
	const SCHEMES = { mozhi: 'Mozhi', inscript1: 'Inscript 1', inscript2: 'Inscript 2' };

	// Subscribe to input manager changes so the indicator stays in sync
	// when toggled via Ctrl+Space from any view. No polling.
	$effect(() => {
		return inputManager.subscribe(() => {
			isMalayalam = inputManager.isMalayalam;
			scheme = inputManager.scheme;
		});
	});

	// Ticking clock for the "Saved N min ago" relative timestamp.
	let nowTick = $state(Date.now());
	$effect(() => {
		const id = setInterval(() => {
			nowTick = Date.now();
		}, 20_000);
		return () => clearInterval(id);
	});

	function formatRelative(from: number, now: number): string {
		const diffMs = Math.max(0, now - from);
		const sec = Math.floor(diffMs / 1000);
		if (sec < 10) return 'Saved just now';
		if (sec < 60) return `Saved ${sec}s ago`;
		const min = Math.floor(sec / 60);
		if (min < 60) return `Saved ${min} min ago`;
		const hr = Math.floor(min / 60);
		if (hr < 24) return `Saved ${hr} hr ago`;
		const day = Math.floor(hr / 24);
		return `Saved ${day}d ago`;
	}

	let saveLabel = $derived.by(() => {
		if (documentStore.isDirty) return 'Unsaved changes';
		if (documentStore.lastSavedAt === null) return '';
		return formatRelative(documentStore.lastSavedAt, nowTick);
	});

	let saveState = $derived.by<'dirty' | 'saved' | 'idle'>(() => {
		if (documentStore.isDirty) return 'dirty';
		if (documentStore.lastSavedAt !== null) return 'saved';
		return 'idle';
	});
</script>

<div class="status-bar" role="contentinfo">
	<div class="status-left">
		<!-- Zone 1: chrome actions -->
		<div class="zone">
			<button
				class="icon-btn"
				onclick={() => onOpenSettings?.()}
				title="Settings — language, input scheme, font, theme"
				aria-label="Open settings"
			>
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
				>
					<line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line>
					<line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line>
					<line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line>
					<line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line>
					<line x1="17" y1="16" x2="23" y2="16"></line>
				</svg>
			</button>
			{#if onShowHelp}
				<button
					class="icon-btn"
					onclick={() => onShowHelp?.()}
					title="How to use Scriptty"
					aria-label="Open help"
				>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<circle cx="12" cy="12" r="10"></circle>
						<path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
						<line x1="12" y1="17" x2="12.01" y2="17"></line>
					</svg>
				</button>
			{/if}
		</div>

		<span class="separator" aria-hidden="true"></span>

		<!-- Zone 2: command palette entry -->
		<div class="zone">
			<button
				class="palette-hint"
				onclick={() => onOpenPalette?.()}
				title="Open the command palette (⌘K) to run any action"
			>
				<span class="kbd">⌘K</span>
				<span>Commands</span>
			</button>
		</div>

		<span class="separator" aria-hidden="true"></span>

		<!-- Zone 3: the language being typed, and its keyboard -->
		<div class="zone">
			<button
				type="button"
				class="status-lang"
				class:malayalam={isMalayalam}
				onclick={() => inputManager.toggle()}
				title="Input language — click or ⌃Space to toggle"
				aria-label={isMalayalam ? 'Switch to English input' : 'Switch to Malayalam input'}
			>
				<InputMark kind={isMalayalam ? 'malayalam' : 'english'} on={isMalayalam} />
				{isMalayalam ? 'Malayalam' : 'English'}
			</button>
			{#if isMalayalam}
				<button
					type="button"
					class="status-lang"
					onclick={() => onOpenSettings?.()}
					title="Malayalam keyboard: change it in Settings">{SCHEMES[scheme]}</button
				>
			{/if}
		</div>
	</div>
	<div class="status-right">
		{#if saveLabel}
			<span
				class="status-save"
				data-state={saveState}
				title={saveState === 'dirty'
					? 'You have unsaved changes — ⌘S to save'
					: 'Last successful save'}
			>
				{#if saveState === 'saved'}<Icon name="check" size={12} />
				{:else}<span class="status-save-dot" aria-hidden="true"></span>{/if}
				{saveLabel}
			</span>
		{/if}
		{#if rightContent}
			{@render rightContent()}
		{/if}
	</div>
</div>

<style>
	.status-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 28px;
		padding: 0 16px;
		background: var(--surface-elevated);
		border-top: 1px solid var(--border-subtle);
		font-size: 12px;
		font-family: var(--ui-font);
		color: var(--text-secondary);
		user-select: none;
		flex-shrink: 0;
	}

	.status-left {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	/* Group of related controls — separators visually demarcate the zones
     so the eye reads "actions | palette | input mode" instead of one
     undifferentiated row of chips (#109). */
	.zone {
		display: flex;
		align-items: center;
		gap: 4px;
	}

	.separator {
		display: inline-block;
		width: 1px;
		height: 14px;
		background: var(--border-subtle);
		margin: 0 4px;
		flex-shrink: 0;
	}

	.status-right {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.icon-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		background: transparent;
		border: none;
		color: var(--text-muted);
		cursor: pointer;
		width: 24px;
		height: 24px;
		border-radius: var(--radius-sm);
		transition:
			background var(--motion-fast) ease,
			color var(--motion-fast) ease;
	}

	.icon-btn:hover {
		color: var(--text-primary);
		background: var(--surface-hover);
	}

	/* Palette hint sits alongside the icon cluster — the ⌘K kbd pill is
     the discoverability surface for the command palette without pushing
     out the familiar Settings/Help buttons the writer already knows. */
	.palette-hint {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 2px 8px 2px 6px;
		background: transparent;
		border: none;
		color: var(--text-muted);
		font-family: var(--ui-font);
		font-size: 12px;
		cursor: pointer;
		border-radius: var(--radius-sm);
		transition:
			background var(--motion-fast) ease,
			color var(--motion-fast) ease;
	}

	.palette-hint:hover {
		color: var(--text-primary);
		background: var(--surface-hover);
	}

	.palette-hint .kbd {
		display: inline-flex;
		align-items: center;
		height: 16px;
		padding: 0 5px;
		border-radius: var(--radius-sm);
		border: 1px solid var(--border-medium);
		background: var(--surface-base);
		color: var(--text-secondary);
		font-size: 11px;
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
	}

	/* Click to switch language, the same as ⌃Space */
	.status-lang {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		height: 24px;
		background: transparent;
		border: none;
		color: var(--text-secondary);
		font-family: var(--ui-font);
		font-size: 12px;
		font-weight: 500;
		padding: 1px 6px;
		border-radius: var(--radius-sm);
		cursor: pointer;
		transition:
			background var(--motion-fast) ease,
			color var(--motion-fast) ease;
	}

	.status-lang:hover {
		background: var(--surface-hover);
		color: var(--text-primary);
	}

	.status-lang.malayalam {
		color: var(--accent);
	}

	.status-save {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 12px;
		color: var(--text-muted);
		transition: color var(--motion-base) ease;
	}

	.status-save-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--text-muted);
		transition:
			background var(--motion-base) ease,
			box-shadow var(--motion-base) ease;
	}

	.status-save[data-state='saved'] {
		color: var(--text-secondary);
	}
	.status-save[data-state='saved'] :global(.icon) {
		color: var(--success);
	}

	.status-save[data-state='dirty'] {
		color: var(--accent-warm);
	}
	.status-save[data-state='dirty'] .status-save-dot {
		background: var(--accent-warm);
		box-shadow: 0 0 0 3px var(--accent-warm-muted);
	}
</style>
