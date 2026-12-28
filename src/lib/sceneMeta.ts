// Reads a scene heading such as "INT. TEA SHOP - NIGHT" into its parts, so the
// Cards view, the sidebar and the scene drawings all agree on them.
//
// Most scripts here are in Malayalam, so this never tries to understand the
// place. It only looks for the few fixed words that say inside or outside and
// what time it is, in English and in Malayalam.

export type SceneSetting = 'INT' | 'EXT' | 'INT_EXT' | null;
/** The light a scene is played in. Null when the heading does not say. */
export type SceneLight = 'dawn' | 'day' | 'dusk' | 'night' | null;

/** The moment the heading names, which can say more than the light does */
export type SceneMoment =
	'dawn' | 'morning' | 'day' | 'afternoon' | 'dusk' | 'night' | 'continuous' | 'later' | null;

export interface SceneMeta {
	setting: SceneSetting;
	/** The place, without INT./EXT. and the time */
	place: string;
	/** The time as the writer typed it, such as "NIGHT", "രാത്രി" or "LATER" */
	time: string;
	light: SceneLight;
	moment: SceneMoment;
}

// \b does not work next to Malayalam letters, so those are matched as part of
// the word: "രാത്രിയിൽ" is still night.
const TIMES: [RegExp, SceneLight, SceneMoment][] = [
	[/\b(NIGHT|MIDNIGHT)\b|രാത്രി/, 'night', 'night'],
	[/\b(DUSK|EVENING|SUNSET)\b|സന്ധ്യ|വൈകുന്നേര|വൈകിട്ട|വൈകീട്ട/, 'dusk', 'dusk'],
	[/\b(DAWN|SUNRISE)\b|പുലർച്ച/, 'dawn', 'dawn'],
	[/\bMORNING\b|രാവിലെ|പ്രഭാത/, 'dawn', 'morning'],
	[/\bAFTERNOON\b|ഉച്ചകഴിഞ്ഞ|ഉച്ചതിരിഞ്ഞ/, 'day', 'afternoon'],
	[/\b(DAY|NOON)\b|പകൽ|ഉച്ച/, 'day', 'day'],
	[/\b(LATER|MOMENTS)\b/, null, 'later'],
	[/\b(CONTINUOUS|SAME)\b|തുടർച്ച/, null, 'continuous']
];

const PREFIX =
	/^(INT\.?\s*\/\s*EXT\.?|EXT\.?\s*\/\s*INT\.?|I\/E\.?|INT\.?|EXT\.?|അകം\s*\/\s*പുറം|പുറം\s*\/\s*അകം|അകം\.?|പുറം\.?)(?=[\s\-–—]|$)/i;

// Older keyboards type ൽ, ർ, ൻ and so on as a letter, a virama and a joiner.
// Both spellings look the same on screen, so treat them the same here.
const OLD_CHILLU: Record<string, string> = { ണ: 'ൺ', ന: 'ൻ', ര: 'ർ', ല: 'ൽ', ള: 'ൾ' };
function comparable(text: string): string {
	return text
		.normalize('NFC')
		.replace(/([ണനരലള])്\u200d/g, (_, letter: string) => OLD_CHILLU[letter])
		.toUpperCase();
}

function parseSetting(prefix: string): SceneSetting {
	const p = prefix.toUpperCase();
	if (/I\/E|INT.*EXT|EXT.*INT|\//.test(p)) return 'INT_EXT';
	return p.startsWith('INT') || p.startsWith('അകം') ? 'INT' : 'EXT';
}

/** The time a piece of text names, or undefined if it names none. */
function findTime(text: string): { light: SceneLight; moment: SceneMoment } | undefined {
	const match = TIMES.find(([re]) => re.test(comparable(text)));
	return match && { light: match[1], moment: match[2] };
}

/** Read one scene heading. */
export function parseSceneMeta(heading: string): SceneMeta {
	const text = heading.trim();
	const prefix = PREFIX.exec(text)?.[0] ?? '';
	const setting = prefix ? parseSetting(prefix) : null;
	const place = text
		.slice(prefix.length)
		.replace(/^[\s\-–—]+/, '')
		.trim();

	// The time is what follows the last dash, if that is a time at all:
	// "HOUSE - KITCHEN" is a place and keeps its dash. Without a dash, the last
	// word may be the time, as in "INT. HOUSE NIGHT".
	const tail =
		/^(.*?)\s*(?:\s[-–—]\s?|[-–—]\s)([^-–—]*)$/.exec(place) ?? /^(.+)\s(\S+)$/.exec(place);
	const time = tail && findTime(tail[2]);
	if (tail && time) {
		return { setting, place: tail[1].trim(), time: tail[2].trim(), ...time };
	}
	return { setting, place, time: '', light: null, moment: null };
}

/** Read a list of headings in order. "CONTINUOUS" and "LATER" keep the light
 *  of the scene before them. */
export function parseSceneMetas(headings: string[]): SceneMeta[] {
	let previous: SceneLight = null;
	return headings.map((heading) => {
		const meta = parseSceneMeta(heading);
		if (meta.time && !meta.light) meta.light = previous;
		previous = meta.light;
		return meta;
	});
}

const SETTING_WORDS = {
	INT: 'Interior',
	EXT: 'Exterior',
	INT_EXT: 'Interior and exterior'
} as const;

/** "Exterior, night" — for people, not for the script. */
export function describeScene(meta: SceneMeta): string {
	const setting = meta.setting ? SETTING_WORDS[meta.setting] : '';
	const time = meta.time.toLowerCase();
	if (setting && time) return `${setting}, ${time}`;
	return setting || (time ? time.charAt(0).toUpperCase() + time.slice(1) : '');
}

/** Numbers between 0 and 1 that are always the same for the same place, so a
 *  place that comes back in the story is drawn the same way each time. */
export function placeNumbers(place: string): () => number {
	let seed = 2166136261;
	for (const char of comparable(place).replace(/\s+/g, ' ')) {
		seed = Math.imul(seed ^ (char.codePointAt(0) ?? 0), 16777619);
	}
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
