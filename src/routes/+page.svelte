<script lang="ts">
	import { onMount } from 'svelte';
	import { listen } from '@tauri-apps/api/event';
	import { getCurrentWindow } from '@tauri-apps/api/window';
	import { open, message } from '@tauri-apps/plugin-dialog';
	import { getCurrent as getDeepLinkUrls, onOpenUrl } from '@tauri-apps/plugin-deep-link';
	import Editor from '$lib/components/Editor.svelte';
	import TitleBar from '$lib/components/TitleBar.svelte';
	import LeftPanel from '$lib/components/LeftPanel.svelte';
	import SceneCardsView from '$lib/components/SceneCardsView.svelte';
	import StoryModeView from '$lib/components/StoryModeView.svelte';
	import AboutModal from '$lib/components/AboutModal.svelte';
	import HelpModal from '$lib/components/HelpModal.svelte';
	import StatisticsModal from '$lib/components/StatisticsModal.svelte';
	import MetadataModal from '$lib/components/MetadataModal.svelte';
	import StatusBar from '$lib/components/StatusBar.svelte';
	import OutlinePeek from '$lib/components/OutlinePeek.svelte';
	import CommandPalette, { type Command } from '$lib/components/CommandPalette.svelte';
	import SettingsModal from '$lib/components/SettingsModal.svelte';
	import ExportModal from '$lib/components/ExportModal.svelte';
	import UpdateToast from '$lib/components/UpdateToast.svelte';
	import ImportSummaryToast from '$lib/components/ImportSummaryToast.svelte';
	import ImportWizardModal from '$lib/components/ImportWizardModal.svelte';
	import ElementIcon, {
		hasElementIcon,
		type ElementType
	} from '$lib/components/ElementIcon.svelte';
	import WelcomeScreen from '$lib/components/WelcomeScreen.svelte';
	import NewProjectDialog from '$lib/components/NewProjectDialog.svelte';
	import type { TitleArt } from '$lib/titleArt';
	import { documentStore, type AnyImportSummary } from '$lib/stores/documentStore.svelte';
	import { addRecentFile } from '$lib/recentFiles';
	import { editorStore } from '$lib/stores/editorStore.svelte';
	import { themeStore, type ThemeChoice } from '$lib/stores/themeStore.svelte';
	import { updateStore } from '$lib/stores/updateStore.svelte';
	import { InputModeManager, type InputScheme } from '$lib/editor/input/InputModeManager';
	import { toggleMark } from 'prosemirror-commands';
	import { undo, redo } from 'prosemirror-history';
	import { invoke } from '@tauri-apps/api/core';
	import { screenplaySchema } from '$lib/editor/schema';
	import { convertCurrentBlockTo } from '$lib/editor/keymap';

	let showAbout = $state(false);
	let showHelp = $state(false);
	let activeView = $state<'writing' | 'cards' | 'story'>('writing');

	// Per-view sidebar state. Writing remembers its open/closed across
	// toggles AND across sessions (persisted to localStorage); Cards and
	// Story default closed and don't pollute Writing's state when the
	// writer toggles them in those views. Click-outside closes the
	// sidebar in Cards view only (writers in Writing want the panel
	// pinned during long edit sessions).
	//
	// Writing-view default is open: the Scene Navigator is the primary
	// way to jump around a long script, and discovering it via Cmd+\
	// shouldn't be the default first-launch experience.
	function loadWritingPanelDefault(): boolean {
		if (typeof localStorage === 'undefined') return true;
		const stored = localStorage.getItem('scriptty-sidebar-writing');
		// Only an explicit "false" closes it; missing key (= first launch
		// or user never toggled) → open.
		return stored !== 'false';
	}
	let panelOpenByView = $state<Record<'writing' | 'cards' | 'story', boolean>>({
		writing: loadWritingPanelDefault(),
		cards: false,
		story: false
	});
	let panelOpen = $derived(panelOpenByView[activeView]);
	function togglePanel() {
		panelOpenByView[activeView] = !panelOpenByView[activeView];
		if (activeView === 'writing' && typeof localStorage !== 'undefined') {
			localStorage.setItem('scriptty-sidebar-writing', String(panelOpenByView.writing));
		}
	}
	function closePanel() {
		panelOpenByView[activeView] = false;
		if (activeView === 'writing' && typeof localStorage !== 'undefined') {
			localStorage.setItem('scriptty-sidebar-writing', 'false');
		}
	}
	let findReplaceOpen = $state(false);
	let findReplaceMode = $state<'find' | 'replace'>('find');
	let showStatistics = $state(false);
	let editorRef = $state<{ editCurrentSceneAnnotation: () => void } | undefined>(undefined);
	let showMetadata = $state(false);
	let showAnnotations = $state(
		typeof localStorage !== 'undefined'
			? localStorage.getItem('scriptty-annotations') !== 'false'
			: true
	);
	let showOutlinePeek = $state(
		typeof localStorage !== 'undefined'
			? localStorage.getItem('scriptty-outline-peek') === 'true'
			: false
	);
	let showSettings = $state(false);
	let showExport = $state(false);
	let showCommandPalette = $state(false);
	let showFilmDialog = $state(false);
	let showSeriesDialog = $state(false);
	let showImportWizard = $state(false);

	// Active import summary (Fountain or FDX), shown as a toast until the
	// writer dismisses it. The summary's `kind` tag selects the count
	// labels the toast renders. (#187 / #192)
	let importToast = $state<{ summary: AnyImportSummary; filename: string } | null>(null);
	function dismissImportToast() {
		importToast = null;
	}
	function basename(path: string): string {
		return path.split('/').pop() ?? path.split('\\').pop() ?? path;
	}

	async function handleOpenFromWelcome() {
		await openFileDialog();
	}

	async function handleCreateFilmFromDialog(title: string, art: TitleArt) {
		showFilmDialog = false;
		if (!(await documentStore.confirmIfDirty())) return;
		await documentStore.newDocument(title, art);
	}

	async function handleCreateSeriesFromDialog(title: string, art: TitleArt) {
		showSeriesDialog = false;
		if (!(await documentStore.confirmIfDirty())) return;
		await documentStore.newSeries(title, art);
	}

	/** Open the find bar. It searches the script page, so show that first. */
	function openFind(mode: 'find' | 'replace') {
		if (!documentStore.document) return;
		activeView = 'writing';
		findReplaceMode = mode;
		findReplaceOpen = true;
	}

	/** Undo and Redo from the menu. In a text box the browser keeps the history;
	 *  on the script page the editor does. */
	function runHistory(name: 'undo' | 'redo') {
		const box = document.activeElement;
		if (box instanceof HTMLInputElement || box instanceof HTMLTextAreaElement) {
			document.execCommand(name);
			return;
		}
		const view = editorStore.view;
		// Cards show the script too, and scenes can be moved there
		if (view && activeView !== 'story') (name === 'undo' ? undo : redo)(view.state, view.dispatch);
	}

	/** Bold, italic and underline from the menu */
	function format(mark: 'bold' | 'italic' | 'underline') {
		const view = editorStore.view;
		if (!view || activeView !== 'writing') return;
		toggleMark(screenplaySchema.marks[mark])(view.state, view.dispatch);
		view.focus();
	}

	function closeWindows() {
		showStatistics = showMetadata = showExport = showSettings = showCommandPalette = false;
		showAbout = showHelp = showImportWizard = showFilmDialog = showSeriesDialog = false;
	}

	/** True while the title page window holds typing that is not saved yet. The
	 *  menu bar must not throw that away. */
	let titlePageUnsaved = $state(false);

	/** Another script must not open under a title page that is still being typed:
	 *  Save would then write the old words into the new script. */
	async function titlePageInTheWay(): Promise<boolean> {
		if (!titlePageUnsaved) return false;
		await message('Save or close the title page first, then open the other script.', {
			title: 'The title page has unsaved changes',
			kind: 'info'
		});
		return true;
	}

	/** Open a window from the menu bar, in place of one that is already open */
	function openWindow(open: () => void, needsScript = false) {
		if (needsScript && !documentStore.document) return;
		if (titlePageUnsaved) return;
		closeWindows();
		open();
	}

	// ─── Menu bar ───
	// Items by the ids in src-tauri/src/menu.rs
	const SCRIPT_ITEMS = [
		'save',
		'save-as',
		'edit-meta',
		'export',
		'find',
		'find-replace',
		'view-writing',
		'scene-cards',
		'story-mode',
		'toggle-sidebar',
		'statistics'
	];
	const PAGE_ITEMS = [
		'bold',
		'italic',
		'underline',
		'outline',
		'notes',
		'element-type:scene_heading',
		'element-type:action',
		'element-type:character',
		'element-type:dialogue',
		'element-type:parenthetical',
		'element-type:transition'
	];
	// Grey out what cannot be used now, and tick what is on
	$effect(() => {
		const hasScript = !!documentStore.document;
		const onPage = hasScript && activeView === 'writing';
		const disabled = [...(hasScript ? [] : SCRIPT_ITEMS), ...(onPage ? [] : PAGE_ITEMS)];
		const checked = [`theme:${themeStore.choice}`, `scheme:${inputScheme}`];
		if (isMalayalam) checked.push('malayalam');
		if (hasScript) {
			checked.push(
				{ writing: 'view-writing', cards: 'scene-cards', story: 'story-mode' }[activeView]
			);
			if (panelOpen) checked.push('toggle-sidebar');
		}
		if (onPage) {
			checked.push(`element-type:${editorStore.currentElementType}`);
			if (showOutlinePeek) checked.push('outline');
			if (showAnnotations) checked.push('notes');
		}
		invoke('update_menu', { disabled, checked }).catch((error) =>
			console.warn('Could not update the menu bar:', error)
		);
	});

	/** Close the script and go back to the welcome screen */
	async function closeScript() {
		if (!documentStore.document || titlePageUnsaved) return;
		if (!(await documentStore.closeDocument())) return;
		// Windows about the closed script go with it, and the next one starts fresh
		closeWindows();
		findReplaceOpen = false;
		importToast = null;
		activeView = 'writing';
	}

	const inputManager = InputModeManager.getInstance();
	// Reactive mirror of isMalayalam and scheme so command palette labels
	// stay in sync with ⌃Space + scheme toggles happening anywhere in the app.
	let isMalayalam = $state(inputManager.isMalayalam);
	let inputScheme = $state(inputManager.scheme);
	$effect(() =>
		inputManager.subscribe(() => {
			isMalayalam = inputManager.isMalayalam;
			inputScheme = inputManager.scheme;
		})
	);

	// Whenever a file is opened or saved to a new path, record it in the recent
	// list so the Welcome screen can surface it next launch.
	$effect(() => {
		const path = documentStore.currentPath;
		if (path) addRecentFile(path);
	});

	// Keep the OS window title in sync with the open document so the dock,
	// taskbar, and Cmd+Tab preview all show something meaningful instead of
	// the bundled app name.
	$effect(() => {
		const doc = documentStore.document;
		if (!doc) {
			getCurrentWindow()
				.setTitle('Scriptty')
				.catch(() => {});
			return;
		}
		let title: string;
		if (doc.type === 'series') {
			const seriesTitle = doc.series?.title || 'Untitled Series';
			const ep = documentStore.activeEpisode;
			const epLabel = ep
				? ep.title.trim()
					? `Ep ${ep.number} · ${ep.title}`
					: `Ep ${ep.number}`
				: '';
			title = epLabel ? `${seriesTitle} — ${epLabel}` : seriesTitle;
		} else {
			title = doc.meta.title || documentStore.displayTitle || 'Untitled';
		}
		getCurrentWindow()
			.setTitle(`${title} — Scriptty`)
			.catch(() => {});
	});

	// Word count for story view
	let storyWordCount = $derived(() => {
		const story = documentStore.activeStory;
		if (!story) return 0;
		const text = [story.idea, story.synopsis, story.treatment, story.narrative].join(' ').trim();
		if (!text) return 0;
		return text.split(/\s+/).length;
	});

	async function openFileDialog() {
		if (await titlePageInTheWay()) return;
		if (!(await documentStore.confirmIfDirty())) return;
		const path = await open({
			multiple: false,
			// Open dialog accepts native + both import formats. Single
			// combined top filter so writers don't have to switch dropdowns
			// on macOS to see their hand-offs. (#187 / #192)
			filters: [
				{
					name: 'Screenplay, Fountain, or Final Draft',
					extensions: ['screenplay', 'fountain', 'fdx']
				},
				{ name: 'Screenplay', extensions: ['screenplay'] },
				{ name: 'Fountain', extensions: ['fountain'] },
				{ name: 'Final Draft', extensions: ['fdx'] }
			]
		});
		if (typeof path !== 'string') return;
		const lower = path.toLowerCase();
		if (lower.endsWith('.fountain')) {
			const summary = await documentStore.importFountainAsFilm(path);
			if (summary)
				importToast = { summary: { kind: 'fountain', ...summary }, filename: basename(path) };
		} else if (lower.endsWith('.fdx')) {
			const summary = await documentStore.importFdxAsFilm(path);
			if (summary) importToast = { summary: { kind: 'fdx', ...summary }, filename: basename(path) };
		} else {
			await documentStore.openDocument(path);
			if (documentStore.currentPath) addRecentFile(documentStore.currentPath);
		}
	}

	/** Format-agnostic import flow used by the four File-menu entries.
	 *  `format` selects the dialog filter and the documentStore method;
	 *  `asEpisode` selects film vs episode. Dirty-state guard runs ahead
	 *  of the dialog for the film case (which replaces the current doc).
	 *  (#187 / #192) */
	async function pickAndImport(format: 'fountain' | 'fdx', asEpisode: boolean): Promise<boolean> {
		if (asEpisode) {
			if (!documentStore.document || documentStore.document.type !== 'series') {
				const formatLabel = format === 'fdx' ? 'Final Draft' : 'Fountain';
				await message(
					`Open a Series project first — ${formatLabel} files can only be imported as episodes into an existing series.`,
					{ title: 'No series open', kind: 'info' }
				);
				return false;
			}
		} else {
			if (!(await documentStore.confirmIfDirty())) return false;
		}
		const path = await open({
			multiple: false,
			filters: [
				format === 'fdx'
					? { name: 'Final Draft', extensions: ['fdx'] }
					: { name: 'Fountain', extensions: ['fountain'] }
			]
		});
		if (typeof path !== 'string') return false;

		let summary: AnyImportSummary | null = null;
		if (format === 'fountain') {
			const result = asEpisode
				? await documentStore.importFountainAsEpisode(path)
				: await documentStore.importFountainAsFilm(path);
			if (result) summary = { kind: 'fountain', ...result };
		} else {
			const result = asEpisode
				? await documentStore.importFdxAsEpisode(path)
				: await documentStore.importFdxAsFilm(path);
			if (result) summary = { kind: 'fdx', ...result };
		}
		if (summary) importToast = { summary, filename: basename(path) };
		return true;
	}

	function toggleOutlinePeek() {
		showOutlinePeek = !showOutlinePeek;
		localStorage.setItem('scriptty-outline-peek', String(showOutlinePeek));
	}

	function toggleAnnotations() {
		if (activeView !== 'writing') return;
		showAnnotations = !showAnnotations;
		localStorage.setItem('scriptty-annotations', String(showAnnotations));
	}

	/** Turn the block at the cursor into another screenplay element. Used by
	 *  Format → Element Type and by the command palette. */
	function convertElement(elementType: ElementType) {
		const view = editorStore.view;
		if (!view || activeView !== 'writing') return;
		convertCurrentBlockTo(elementType)(view.state, view.dispatch);
		view.focus();
	}

	async function checkForUpdates() {
		const result = await updateStore.check();
		if (result === 'current') {
			await message("You're on the latest version of Scriptty.", {
				title: 'No updates available',
				kind: 'info'
			});
		} else if (result === 'error') {
			await message(
				'Could not reach the update server. Check your internet connection and try again.',
				{ title: 'Update check failed', kind: 'warning' }
			);
		}
	}

	const ELEMENTS: { type: ElementType; label: string; hint?: string; keywords: string }[] = [
		{ type: 'scene_heading', label: 'Scene Heading', hint: '⌘1', keywords: 'slug scene' },
		{ type: 'action', label: 'Action', hint: '⌘2', keywords: 'description' },
		{ type: 'character', label: 'Character', hint: '⌘3', keywords: 'name cue' },
		{ type: 'parenthetical', label: 'Parenthetical', hint: '⌘5', keywords: 'wryly' },
		{ type: 'dialogue', label: 'Dialogue', hint: '⌘4', keywords: 'speech' },
		{ type: 'transition', label: 'Transition', hint: '⌘⇧T', keywords: 'cut to' }
	];

	let commands = $derived<Command[]>([
		// File
		{
			id: 'file.new-film',
			group: 'File',
			label: 'New Film…',
			hint: '⌘N',
			action: () => {
				showFilmDialog = true;
			}
		},
		{
			id: 'file.new-series',
			group: 'File',
			label: 'New Series…',
			hint: '⌘⇧N',
			action: () => {
				showSeriesDialog = true;
			}
		},
		{ id: 'file.open', group: 'File', label: 'Open…', hint: '⌘O', action: openFileDialog },
		{
			id: 'file.import',
			group: 'File',
			label: 'Import Screenplay…',
			keywords: 'import fountain fdx final draft highland slugline writerduet beat episode series',
			action: () => {
				showImportWizard = true;
			}
		},
		{
			id: 'file.save',
			group: 'File',
			label: 'Save',
			hint: '⌘S',
			action: () => documentStore.saveWithDialog()
		},
		{
			id: 'file.saveas',
			group: 'File',
			label: 'Save As…',
			hint: '⌘⇧S',
			action: () => documentStore.saveAsDialog()
		},
		...(documentStore.document
			? [
					{
						id: 'file.close',
						group: 'File',
						label: 'Close Script',
						hint: '⌘W',
						keywords: 'welcome home start recent',
						action: closeScript
					}
				]
			: []),
		{
			id: 'file.export',
			group: 'File',
			label: 'Export…',
			hint: '⌘⇧E',
			keywords: 'pdf fountain plain text hollywood indian',
			action: () => {
				showExport = true;
			}
		},
		{
			id: 'file.meta',
			group: 'File',
			label: 'Title Page…',
			keywords: 'metadata properties title author director contact draft',
			action: () => {
				showMetadata = true;
			}
		},

		// View
		{
			id: 'view.writing',
			group: 'View',
			label: 'Writing View',
			hint: '⌘⇧J',
			action: () => {
				activeView = 'writing';
			}
		},
		{
			id: 'view.cards',
			group: 'View',
			label: 'Scene Cards',
			hint: '⌘⇧K',
			action: () => {
				activeView = activeView === 'cards' ? 'writing' : 'cards';
			}
		},
		{
			id: 'view.story',
			group: 'View',
			label: 'Story Mode',
			hint: '⌘⇧L',
			action: () => {
				activeView = activeView === 'story' ? 'writing' : 'story';
			}
		},
		{
			id: 'view.sidebar',
			group: 'View',
			label: 'Toggle Sidebar',
			hint: '⌘\\',
			keywords: 'sidebar panel scenes episodes',
			action: togglePanel
		},
		{
			id: 'view.outline',
			group: 'View',
			label: 'Toggle Outline Peek',
			hint: '⌘⇧O',
			keywords: 'timeline strip',
			action: toggleOutlinePeek
		},
		{
			id: 'view.annotations',
			group: 'View',
			label: 'Toggle Scene Annotations',
			hint: '⌘⇧A',
			keywords: 'notes comments',
			action: toggleAnnotations
		},

		// Edit
		{
			id: 'edit.find',
			group: 'Edit',
			label: 'Find…',
			hint: '⌘F',
			action: () => openFind('find')
		},
		{
			id: 'edit.replace',
			group: 'Edit',
			label: 'Find and Replace…',
			hint: '⌘⇧H',
			action: () => openFind('replace')
		},
		{
			id: 'edit.stats',
			group: 'Edit',
			label: 'Script Statistics',
			hint: '⌘⇧I',
			keywords: 'count pages scenes',
			action: () => {
				showStatistics = true;
			}
		},
		{
			id: 'edit.annotate',
			group: 'Edit',
			label: 'Annotate Current Scene',
			hint: '⌘⇧D',
			action: () => {
				if (activeView !== 'writing') return;
				if (!showAnnotations) {
					showAnnotations = true;
					localStorage.setItem('scriptty-annotations', 'true');
				}
				editorRef?.editCurrentSceneAnnotation();
			}
		},

		// Element — only offered where they work: on the script page, and not on
		// the first scene heading, which a script always starts with
		...(activeView === 'writing' &&
		!(editorStore.currentSceneIndex === 0 && editorStore.currentElementType === 'scene_heading')
			? ELEMENTS.map((el) => ({
					id: `element.${el.type}`,
					group: 'Element',
					label: `Convert to ${el.label}`,
					hint: el.hint,
					keywords: `element type change ${el.keywords}`,
					element: el.type,
					action: () => convertElement(el.type)
				}))
			: []),

		// Settings
		{
			id: 'settings.open',
			group: 'Settings',
			label: 'Settings…',
			hint: '⌘,',
			keywords: 'language font scheme theme preferences',
			action: () => {
				showSettings = true;
			}
		},
		{
			id: 'settings.theme',
			group: 'Settings',
			label: `Switch to ${themeStore.isDark ? 'Light' : 'Dark'} Mode`,
			keywords: 'appearance',
			action: () => {
				themeStore.toggle();
			}
		},
		{
			id: 'settings.lang',
			group: 'Settings',
			label: `Switch to ${isMalayalam ? 'English' : 'Malayalam'} Input`,
			hint: '⌃Space',
			keywords: 'mal eng mode',
			action: () => {
				inputManager.toggle();
			}
		},
		{
			id: 'settings.scheme.mozhi',
			group: 'Settings',
			label:
				inputScheme === 'mozhi'
					? 'Malayalam Scheme: Mozhi (active)'
					: 'Use Malayalam Scheme: Mozhi',
			keywords: 'keyboard transliteration phonetic',
			action: () => {
				inputManager.setScheme('mozhi');
				if (!isMalayalam) inputManager.toggle();
			}
		},
		{
			id: 'settings.scheme.inscript2',
			group: 'Settings',
			label:
				inputScheme === 'inscript2'
					? 'Malayalam Scheme: Inscript 2 (active)'
					: 'Use Malayalam Scheme: Inscript 2',
			keywords: 'keyboard layout',
			action: () => {
				inputManager.setScheme('inscript2');
				if (!isMalayalam) inputManager.toggle();
			}
		},
		{
			id: 'settings.scheme.inscript1',
			group: 'Settings',
			label:
				inputScheme === 'inscript1'
					? 'Malayalam Scheme: Inscript 1 (active)'
					: 'Use Malayalam Scheme: Inscript 1',
			keywords: 'keyboard layout legacy',
			action: () => {
				inputManager.setScheme('inscript1');
				if (!isMalayalam) inputManager.toggle();
			}
		},

		// Help
		{
			id: 'help.guide',
			group: 'Help',
			label: 'How to Use Scriptty',
			keywords: 'help guide shortcuts',
			action: () => {
				showHelp = true;
			}
		},
		{
			id: 'help.about',
			group: 'Help',
			label: 'About Scriptty',
			action: () => {
				showAbout = true;
			}
		},
		{
			id: 'help.updates',
			group: 'Help',
			label: 'Check for Updates…',
			action: checkForUpdates
		}
	]);

	// Module-level guard — prevents newDocument() from firing again on HMR re-mount
	let appInitialized = false;
	// Set to true after menu-quit confirms — prevents onCloseRequested from prompting again
	let quitConfirmed = false;

	onMount(() => {
		// Initialize theme on first mount
		themeStore.init();

		// Kick off async startup in an IIFE so onMount itself stays synchronous.
		// Svelte's onMount only treats a synchronously-returned function as its
		// cleanup — returning a Promise would drop the cleanup on the floor.
		(async () => {
			if (!appInitialized) {
				appInitialized = true;
				// Check if the app was launched by double-clicking a .screenplay file.
				// The deep-link plugin buffers URLs on cold launch so getCurrent()
				// returns them reliably after the frontend mounts.
				let openedFile = false;
				try {
					const urls = await getDeepLinkUrls();
					if (urls && urls.length > 0) {
						for (const url of urls) {
							// On macOS, file associations come as file:// URLs
							const filePath = url.startsWith('file://')
								? decodeURIComponent(url.replace('file://', ''))
								: url;
							if (filePath.endsWith('.screenplay')) {
								await documentStore.openDocument(filePath);
								openedFile = true;
								break;
							}
						}
					}
				} catch {
					// Plugin may not be available in dev mode — ignore
				}
				if (openedFile && documentStore.currentPath) {
					addRecentFile(documentStore.currentPath);
				}
				// If nothing opened, fall through to the Welcome screen instead of
				// auto-creating a new doc — the user picks Film / Series / Open there.
			}
		})();

		// Check for a newer release once, a few seconds after launch so we don't
		// compete with file I/O or editor mount. Silent on failure — the app is
		// fully usable offline and we don't want a nag on first-run network issues.
		const updateCheckTimer = setTimeout(() => {
			updateStore.check();
		}, 3000);

		// Window-level keyboard shortcuts — works even when editor isn't focused.
		// Note: Cmd+N, Cmd+O, Cmd+S, Cmd+Shift+S are also handled by the native
		// menu accelerators (which emit Tauri events). We keep these keydown handlers
		// as a fallback — if the native menu intercepts the key first, the keydown
		// event won't reach the webview, so no double-execution occurs.
		function handleGlobalKeydown(event: KeyboardEvent) {
			// Cmd+K — Command palette (take precedence over all other shortcuts)
			if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === 'k') {
				event.preventDefault();
				showCommandPalette = !showCommandPalette;
				return;
			}
			// Cmd+Shift+S — Save As (must be checked BEFORE Cmd+S since both have metaKey+s)
			if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key === 's') {
				event.preventDefault();
				documentStore.saveAsDialog();
				return;
			}
			// Cmd+Shift+K — Toggle scene cards view
			if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key === 'k') {
				event.preventDefault();
				activeView = activeView === 'cards' ? 'writing' : 'cards';
				return;
			}
			// Cmd+S (Mac) / Ctrl+S (Windows/Linux)
			if ((event.metaKey || event.ctrlKey) && event.key === 's') {
				event.preventDefault();
				documentStore.saveWithDialog();
			}
			// Cmd+O (Mac) / Ctrl+O (Windows/Linux)
			// Guard against Shift so Cmd+Shift+O (outline toggle) doesn't fall through.
			if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.key === 'o') {
				event.preventDefault();
				openFileDialog();
			}
			// Cmd+Shift+L — Toggle Story Mode
			if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'l') {
				event.preventDefault();
				activeView = activeView === 'story' ? 'writing' : 'story';
				return;
			}
			// Cmd+Shift+I — Script Statistics
			if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'i') {
				event.preventDefault();
				showStatistics = true;
				return;
			}
			// Cmd+F — Open Find bar
			if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.key === 'f') {
				event.preventDefault();
				openFind('find');
				return;
			}
			// Cmd+Shift+H — Open Find and Replace bar
			// (Cmd+H is macOS "Hide Window", so we use Cmd+Shift+H)
			if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'h') {
				event.preventDefault();
				openFind('replace');
				return;
			}
			// Cmd+Shift+J — back to the script page
			if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'j') {
				event.preventDefault();
				activeView = 'writing';
				return;
			}
			// Ctrl+\ (Mac: Cmd+\) toggles left sidebar from any view (#171).
			// Per-view state — toggling in Cards/Story doesn't change Writing's pin.
			// ⌃⌘B did the same in earlier versions.
			if (
				((event.metaKey || event.ctrlKey) && event.key === '\\') ||
				(event.metaKey && event.ctrlKey && event.key.toLowerCase() === 'b')
			) {
				event.preventDefault();
				togglePanel();
				return;
			}
			// Cmd+Shift+A — Toggle annotations in writing view
			if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'a') {
				event.preventDefault();
				if (activeView === 'writing') {
					showAnnotations = !showAnnotations;
					localStorage.setItem('scriptty-annotations', String(showAnnotations));
				}
				return;
			}
			// Cmd+Shift+O — Toggle outline peek strip
			if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'o') {
				event.preventDefault();
				showOutlinePeek = !showOutlinePeek;
				localStorage.setItem('scriptty-outline-peek', String(showOutlinePeek));
				return;
			}
			// Cmd+Shift+D — Add/edit annotation for current scene
			if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'd') {
				event.preventDefault();
				if (activeView === 'writing') {
					// Ensure annotations are visible first
					if (!showAnnotations) {
						showAnnotations = true;
						localStorage.setItem('scriptty-annotations', 'true');
					}
					editorRef?.editCurrentSceneAnnotation();
				}
			}
		}

		window.addEventListener('keydown', handleGlobalKeydown);

		let unlistens: (() => void)[] = [];
		// Cleanup may run before the async IIFE below finishes populating
		// `unlistens`. Once that happens, the remaining `await listen(...)`
		// calls would resolve into a detached array and leak their handlers.
		// Flipping this flag in the cleanup — and checking it after each
		// await — lets us short-circuit and immediately unlisten anything
		// the backend already wired up.
		let cancelled = false;
		const track = (fn: () => void) => {
			if (cancelled) fn();
			else unlistens.push(fn);
		};

		// Listen for native menu events emitted from the Rust backend.
		// Each custom menu item (New, Open, Save, Save As) emits an event
		// that we handle here to call the appropriate store method.
		(async () => {
			const onMenu = async <T = null,>(id: string, run: (value: T) => unknown) =>
				track(await listen<T>(`menu-${id}`, (event) => run(event.payload)));

			// Unsaved changes are asked about once the new project has a name
			await onMenu('new-film', () => openWindow(() => (showFilmDialog = true)));
			await onMenu('new-series', () => openWindow(() => (showSeriesDialog = true)));
			await onMenu('open', openFileDialog);
			await onMenu('import-screenplay', () => openWindow(() => (showImportWizard = true)));
			await onMenu('save', () => documentStore.saveWithDialog());
			await onMenu('save-as', () => documentStore.saveAsDialog());
			await onMenu('edit-meta', () => openWindow(() => (showMetadata = true), true));
			await onMenu('export', () => openWindow(() => (showExport = true), true));

			await onMenu('close-script', async () => {
				if (documentStore.document) await closeScript();
				else await getCurrentWindow().close();
			});
			// Both ask about unsaved changes before the window goes
			const closeApp = async () => {
				if (!(await documentStore.confirmIfDirty())) return;
				quitConfirmed = true;
				await getCurrentWindow().close();
			};
			await onMenu('close-window', closeApp);
			await onMenu('quit', closeApp);

			await onMenu('undo', () => runHistory('undo'));
			await onMenu('redo', () => runHistory('redo'));
			await onMenu('find', () => openFind('find'));
			await onMenu('find-replace', () => openFind('replace'));

			await onMenu('bold', () => format('bold'));
			await onMenu('italic', () => format('italic'));
			await onMenu('underline', () => format('underline'));
			await onMenu<ElementType>('element-type', convertElement);
			await onMenu('malayalam', () => inputManager.toggle());
			await onMenu<InputScheme>('scheme', (scheme) => inputManager.setScheme(scheme));

			const goTo = (view: typeof activeView) => {
				if (documentStore.document) activeView = view;
			};
			await onMenu('view-writing', () => goTo('writing'));
			await onMenu('scene-cards', () => goTo(activeView === 'cards' ? 'writing' : 'cards'));
			await onMenu('story-mode', () => goTo(activeView === 'story' ? 'writing' : 'story'));
			await onMenu('toggle-sidebar', togglePanel);
			await onMenu('outline', toggleOutlinePeek);
			await onMenu('notes', toggleAnnotations);
			await onMenu('statistics', () => openWindow(() => (showStatistics = true), true));
			await onMenu('commands', () => (showCommandPalette = !showCommandPalette));
			await onMenu<ThemeChoice>('theme', (choice) => themeStore.set(choice));

			await onMenu('settings', () => openWindow(() => (showSettings = true)));
			await onMenu('about', () => openWindow(() => (showAbout = true)));
			await onMenu('help-guide', () => openWindow(() => (showHelp = true)));
			await onMenu('check-updates', checkForUpdates);

			// The Rust export pipeline emits `font-fallback` when a document's
			// font slug isn't in the bundled set — we surface a native dialog so
			// the user knows the exported PDF won't match what they expected
			// instead of shipping a silently different-looking file (issue #50).
			track(
				await listen<{ requested: string; fallback: string }>('font-fallback', (event) => {
					const { requested, fallback } = event.payload;
					message(
						`The font "${requested}" isn't bundled with this version of Scriptty, so "${fallback}" was used for the export instead. Pick a bundled font in Settings if the PDF should match your document.`,
						{ title: 'Font not available', kind: 'warning' }
					).catch(() => {});
				})
			);

			// Handle file open when app is already running (warm launch).
			// The deep-link plugin calls this when macOS sends an Apple Event
			// for opening a .screenplay file while the app is in the foreground.
			try {
				track(
					await onOpenUrl(async (urls) => {
						for (const url of urls) {
							const filePath = url.startsWith('file://')
								? decodeURIComponent(url.replace('file://', ''))
								: url;
							if (filePath.endsWith('.screenplay')) {
								if (await titlePageInTheWay()) return;
								if (!(await documentStore.confirmIfDirty())) return;
								await documentStore.openDocument(filePath);
								break;
							}
						}
					})
				);
			} catch {
				// Plugin may not be available in dev mode — ignore
			}

			// Intercept window close to prompt for unsaved changes
			track(
				await getCurrentWindow().onCloseRequested(async (event) => {
					if (quitConfirmed) return; // Already confirmed via menu-quit
					if (!(await documentStore.confirmIfDirty())) {
						event.preventDefault();
					}
				})
			);
		})();

		return () => {
			cancelled = true;
			clearTimeout(updateCheckTimer);
			window.removeEventListener('keydown', handleGlobalKeydown);
			unlistens.forEach((fn) => fn());
		};
	});
</script>

{#if !documentStore.document}
	<WelcomeScreen onOpen={handleOpenFromWelcome} />
{:else}
	<div class="app">
		<TitleBar
			onToggleSidebar={togglePanel}
			onCloseScript={closeScript}
			{activeView}
			onViewChange={(v) => {
				activeView = v;
			}}
			onShowExport={() => {
				showExport = true;
			}}
			onShowMetadata={() => {
				showMetadata = true;
			}}
			onShowStatistics={() => {
				showStatistics = true;
			}}
		/>
		<main class="workspace">
			<!-- Sidebar lives at the workspace level so it overlays whichever
         view is active (Writing / Cards / Story) — fixes #171. The panel
         is position:absolute and anchors to .workspace's relative box. -->
			<LeftPanel isOpen={panelOpen} {activeView} />
			{#if activeView === 'cards'}
				<div
					class="view-host"
					onclickcapture={(e) => {
						// Click-outside-to-close the sidebar in Cards view. The
						// sidebar is overlay-positioned, so clicks on the cards
						// canvas reach this host. We close only when the panel is
						// open and the click didn't land inside it.
						if (!panelOpen) return;
						const target = e.target as HTMLElement | null;
						if (target?.closest('.left-panel')) return;
						closePanel();
					}}
				>
					<SceneCardsView />
				</div>
			{/if}
			{#if activeView === 'story'}
				<StoryModeView />
			{/if}
			<div class="editor-area" class:hidden={activeView !== 'writing'}>
				<Editor
					bind:findReplaceOpen
					bind:findReplaceMode
					{showAnnotations}
					isActive={activeView === 'writing'}
					bind:this={editorRef}
				/>
			</div>
		</main>
		{#if showOutlinePeek && activeView === 'writing'}
			<OutlinePeek />
		{/if}
		<StatusBar
			onOpenPalette={() => {
				showCommandPalette = true;
			}}
			onOpenSettings={() => {
				showSettings = true;
			}}
			onShowHelp={() => {
				showHelp = true;
			}}
		>
			{#snippet rightContent()}
				{#if activeView === 'writing'}
					<span class="status-info element-info">
						{#if hasElementIcon(editorStore.currentElementType)}
							<ElementIcon type={editorStore.currentElementType} size={14} />
						{/if}
						{editorStore.currentElement}
					</span>
				{:else if activeView === 'story'}
					<span class="status-info">{storyWordCount()} words</span>
				{/if}
			{/snippet}
		</StatusBar>
	</div>
{/if}

<AboutModal bind:open={showAbout} />
<HelpModal
	bind:open={showHelp}
	onShowAbout={() => {
		showAbout = true;
	}}
/>
<StatisticsModal bind:open={showStatistics} onWrite={() => (activeView = 'writing')} />
<SettingsModal bind:open={showSettings} bind:showAnnotations />
<ExportModal
	bind:open={showExport}
	onEditMetadata={() => {
		showMetadata = true;
	}}
/>
<!-- MetadataModal renders last so it stacks above ExportModal when the
     "Edit metadata" link inside the export flow opens it. -->
<MetadataModal bind:open={showMetadata} bind:unsaved={titlePageUnsaved} />
<CommandPalette bind:open={showCommandPalette} {commands} />
<UpdateToast />
<ImportSummaryToast
	summary={importToast?.summary ?? null}
	filename={importToast?.filename ?? ''}
	onDismiss={dismissImportToast}
/>
<NewProjectDialog bind:open={showFilmDialog} kind="film" onConfirm={handleCreateFilmFromDialog} />
<NewProjectDialog
	bind:open={showSeriesDialog}
	kind="series"
	onConfirm={handleCreateSeriesFromDialog}
/>
<ImportWizardModal
	bind:open={showImportWizard}
	onStart={(fmt, asEpisode) => pickAndImport(fmt, asEpisode)}
/>

<style>
	.app {
		width: 100vw;
		height: 100vh;
		background: var(--surface-base);
		overflow: hidden;
		display: flex;
		flex-direction: column;
	}

	.workspace {
		flex: 1;
		display: flex;
		flex-direction: row;
		overflow: hidden;
		/* Anchor for the absolutely-positioned LeftPanel (#171) — without
       this the panel would resolve against the .main flex column and
       sit above the title bar / status bar. */
		position: relative;
	}

	/* Wraps the Cards view so the click-capture handler can dismiss the
     sidebar without intercepting clicks inside the panel itself. Fills
     the workspace exactly the way SceneCardsView did before. */
	.view-host {
		flex: 1;
		display: flex;
		min-width: 0;
		min-height: 0;
	}

	.editor-area {
		position: relative;
		display: flex;
		flex-direction: row;
		flex: 1;
		overflow: hidden;
	}

	.editor-area.hidden {
		display: none;
	}

	.status-info {
		color: var(--text-secondary);
		font-size: 12px;
	}

	.element-info {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
</style>
