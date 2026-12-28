// Theme store — manages dark/light mode toggle with localStorage persistence.
// Uses Svelte 5 $state rune for reactivity.

const STORAGE_KEY = 'scriptty-theme';
type Theme = 'dark' | 'light';
export type ThemeChoice = Theme | 'system';

function getInitialTheme(): Theme {
	if (typeof window === 'undefined') return 'dark';
	const stored = localStorage.getItem(STORAGE_KEY);
	if (stored === 'dark' || stored === 'light') return stored;
	return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

class ThemeStore {
	current = $state<Theme>('dark');
	/** What the writer picked. 'system' follows the computer's own setting. */
	choice = $state<ThemeChoice>('system');

	init() {
		const stored = localStorage.getItem(STORAGE_KEY);
		this.choice = stored === 'dark' || stored === 'light' ? stored : 'system';
		this.current = getInitialTheme();
		this.apply();
		window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
			if (this.choice === 'system') this.set('system');
		});
	}

	toggle() {
		this.set(this.current === 'dark' ? 'light' : 'dark');
	}

	set(choice: ThemeChoice) {
		this.choice = choice;
		if (choice === 'system') localStorage.removeItem(STORAGE_KEY);
		else localStorage.setItem(STORAGE_KEY, choice);
		this.current = getInitialTheme();
		this.apply();
	}

	get isDark(): boolean {
		return this.current === 'dark';
	}

	private apply() {
		document.documentElement.setAttribute('data-theme', this.current);
	}
}

export const themeStore = new ThemeStore();
