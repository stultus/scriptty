// The Recent list on the Welcome screen. Kept in localStorage, newest first.

const STORAGE_KEY = 'scriptty-recent-files';
const MAX_FILES = 6;

export interface RecentFile {
	path: string;
	name: string;
}

/** The last part of a path, for both `/` and Windows `\` separators. */
export function fileName(path: string): string {
	return path.split(/[\\/]/).pop() || path;
}

export function loadRecentFiles(): RecentFile[] {
	try {
		const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
		if (!Array.isArray(parsed)) return [];
		return parsed
			.filter((p): p is RecentFile => p && typeof p.path === 'string' && typeof p.name === 'string')
			.slice(0, MAX_FILES);
	} catch {
		return [];
	}
}

function store(files: RecentFile[]) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(files.slice(0, MAX_FILES)));
	} catch {
		// Storage full or unavailable. The list is a convenience, so carry on.
	}
}

/** Put a file at the top of the list. */
export function addRecentFile(path: string) {
	if (!path) return;
	const name = fileName(path).replace(/\.screenplay$/, '');
	store([{ path, name }, ...loadRecentFiles().filter((f) => f.path !== path)]);
}

export function removeRecentFile(path: string) {
	store(loadRecentFiles().filter((f) => f.path !== path));
}
