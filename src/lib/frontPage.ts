// Sets the front page of a script: how large the title is, where its lines
// break, and where every other word goes. The result is a list of short lines
// with exact places in points. The window draws that list and the PDF prints
// it, so what the writer sees is what comes out.
import {
	PAGE_HEIGHT,
	PAGE_WIDTH,
	artFor,
	colorOf,
	layoutOf,
	pageArtSvg,
	type RibbonScene,
	type TitleArt
} from '$lib/titleArt';
import { parseSceneMetas } from '$lib/sceneMeta';
import { nodeText, pagesForNode, type ScriptNode } from '$lib/screenplayLength';

export interface FrontPageWords {
	title: string;
	tagline: string;
	author: string;
	director: string;
	contact: string;
	draft_number: number;
	draft_date: string;
	registration_number: string;
	footnote: string;
}
export type FrontPageField = keyof FrontPageWords;

/** One line of text. `y` is the line the letters stand on. */
export interface TextLine {
	field: FrontPageField;
	text: string;
	x: number;
	y: number;
	size: number;
	bold: boolean;
	color: string;
	/** How wide it measured, for marking it in the window */
	width: number;
}

const MARGIN = 48;
const WIDTH = PAGE_WIDTH - MARGIN * 2;
const BOTTOM = PAGE_HEIGHT - 44;
const INK = '#16181d';
const QUIET = '#5c6170';

type Measure = (text: string, size: number, bold: boolean) => number;

let canvas: CanvasRenderingContext2D | null = null;
/** Measures with the fonts that also go into the PDF. They must be loaded:
 *  see `fontsReady`. */
function measureWith(family: string): Measure {
	canvas ??= document.createElement('canvas').getContext('2d');
	return (text, size, bold) => {
		if (!canvas) return text.length * size * 0.6;
		canvas.font = `${bold ? 700 : 400} 100px "${family}"`;
		return (canvas.measureText(text).width * size) / 100;
	};
}

export async function fontsReady(family: string): Promise<void> {
	await Promise.all([400, 700].map((w) => document.fonts.load(`${w} 20px "${family}"`, 'aഅ')));
}

/** Split a word that is wider than the column, never inside a letter. */
function splitLong(word: string, fits: (text: string) => boolean): string[] {
	if (fits(word)) return [word];
	const letters = [...new Intl.Segmenter('ml', { granularity: 'grapheme' }).segment(word)];
	const parts: string[] = [''];
	for (const { segment } of letters) {
		const last = parts[parts.length - 1];
		if (last && !fits(last + segment)) parts.push(segment);
		else parts[parts.length - 1] = last + segment;
	}
	return parts;
}

function wrap(text: string, width: number, fits: (text: string, width: number) => boolean) {
	const lines: string[] = [];
	for (const paragraph of text.split('\n')) {
		let line = '';
		for (const word of paragraph
			.split(/\s+/)
			.filter(Boolean)
			.flatMap((w) => splitLong(w, (t) => fits(t, width)))) {
			if (line && !fits(`${line} ${word}`, width)) {
				lines.push(line);
				line = word;
			} else line = line ? `${line} ${word}` : word;
		}
		if (line) lines.push(line);
	}
	return lines;
}

/** The largest size at which the title fits the room, in at most three lines,
 *  with lines of about the same length. */
function fitTitle(title: string, room: number, largest: number, measure: Measure) {
	const lead = /[\u0d00-\u0d7f]/.test(title) ? 1.3 : 1.08;
	for (let size = largest; ; size -= 2) {
		const fits = (text: string, width: number) => measure(text, size, true) <= width;
		const lines = wrap(title, WIDTH, fits);
		const whole = title.split(/\s+/).every((word) => fits(word, WIDTH));
		const most = size > 34 ? 3 : 5;
		if (size > 22 && (!whole || lines.length > most || lines.length * size * lead > room)) continue;
		// Narrow the column while the number of lines stays the same, so that
		// one short word is not left alone on the last line.
		let best = lines;
		for (let width = WIDTH; lines.length > 1 && width > WIDTH * 0.4; width -= 8) {
			if (!title.split(/\s+/).every((word) => fits(word, width))) break;
			const next = wrap(title, width, fits);
			if (next.length > lines.length) break;
			best = next;
		}
		return { size, lines: best, lead: size * lead };
	}
}

/** `2026-03-08` as "8 March 2026". Anything else stays as it was typed. */
export function printedDate(raw: string): string {
	const date = raw.trim();
	const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
	if (!parts) return date;
	const day = new Date(+parts[1], +parts[2] - 1, +parts[3]);
	// A day that does not exist (31 June) prints as it was typed
	if (day.getMonth() !== +parts[2] - 1 || day.getDate() !== +parts[3]) return date;
	return day.toLocaleDateString('en-GB', {
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	});
}

export interface FrontPage {
	/** Everything that is not words, as an SVG the size of the page */
	art: string;
	lines: TextLine[];
}

export function setFrontPage(
	words: FrontPageWords,
	family: string,
	art: TitleArt,
	scenes: RibbonScene[] = [],
	emptyTitle = 'Untitled'
): FrontPage {
	const layout = layoutOf(art);
	// On a page full of colour the words take the colour of the drawn lines
	const ink = layout === 'cover' ? colorOf(art).line : INK;
	const quiet = layout === 'cover' ? ink : QUIET;
	const measure = measureWith(family);
	const out: TextLine[] = [];
	const put = (
		field: FrontPageField,
		text: string,
		x: number,
		y: number,
		size: number,
		bold = false,
		color: string = ink
	) => out.push({ field, text, x, y, size, bold, color, width: measure(text, size, bold) });

	// ─── The foot of the page, from the bottom up ───
	const note = wrap(words.footnote, WIDTH, (t, w) => measure(t, 8.5, false) <= w);
	note.forEach((line, i) =>
		put('footnote', line, MARGIN, BOTTOM - (note.length - 1 - i) * 12.5, 8.5, false, quiet)
	);
	const foot = BOTTOM - (note.length ? note.length * 12.5 + 16 : 0);

	// ─── Who, which draft and how to reach them, in columns ───
	const author = words.author.trim();
	const director = words.director.trim();
	type Entry = { field: FrontPageField; text: string; strong?: boolean };
	const columns: { label: string; field: FrontPageField; entries: Entry[] }[] = [];
	if (author && author.toLowerCase() === director.toLowerCase()) {
		columns.push({
			label: 'Written and directed by',
			field: 'author',
			entries: [{ field: 'author', text: author, strong: true }]
		});
	} else {
		if (author)
			columns.push({
				label: 'Written by',
				field: 'author',
				entries: [{ field: 'author', text: author, strong: true }]
			});
		if (director)
			columns.push({
				label: 'Directed by',
				field: 'director',
				entries: [{ field: 'director', text: director, strong: true }]
			});
	}
	const about: Entry[] = [];
	if (words.draft_number > 0)
		about.push({ field: 'draft_number', text: `Draft ${words.draft_number}`, strong: true });
	if (words.draft_date.trim())
		about.push({ field: 'draft_date', text: printedDate(words.draft_date) });
	if (words.registration_number.trim())
		about.push({ field: 'registration_number', text: `Reg. ${words.registration_number.trim()}` });
	if (about.length) columns.push({ label: 'Screenplay', field: 'draft_number', entries: about });
	if (words.contact.trim())
		columns.push({
			label: 'Contact',
			field: 'contact',
			entries: [{ field: 'contact', text: words.contact.trim() }]
		});

	const count = Math.max(3, columns.length);
	const gap = 18;
	const wide = (WIDTH - gap * (count - 1)) / count;
	const set = columns.map((column) =>
		column.entries.flatMap((entry) => {
			const size = entry.strong ? 13.5 : 10.5;
			const fits = (t: string, w: number) => measure(t, size, !!entry.strong) <= w;
			return wrap(entry.text, wide, fits).map((text) => ({ ...entry, text, size }));
		})
	);
	const tallest = Math.max(0, ...set.map((lines) => lines.length));
	const top = foot - tallest * 16.5 - 3;
	columns.forEach((column, i) => {
		const x = MARGIN + i * (wide + gap);
		put(column.field, column.label, x, top, 9, false, quiet);
		set[i].forEach((line, k) => {
			put(line.field, line.text, x, top + 19 + k * 16.5 - 2.5, line.size, line.strong);
		});
	});

	// ─── The picture, and the title in the room that is left ───
	const picture = {
		poster: { top: 0, bottom: 456 },
		cover: { top: 262, bottom: top - 34 },
		words: { top: Math.min(500, top - 120), bottom: top - 40 }
	}[layout];
	const from = layout === 'poster' ? picture.bottom + 26 : 50;
	const until = layout === 'poster' ? top - 36 : picture.top - 28;
	const tagline = wrap(words.tagline, WIDTH * 0.8, (t, w) => measure(t, 16, false) <= w);
	const room = until - from - (tagline.length ? tagline.length * 22 + 14 : 0);
	const largest = { poster: 124, cover: 124, words: 172 }[layout];
	const title = fitTitle(words.title.trim() || emptyTitle, room, largest, measure);
	let y = from + title.size * 0.92;
	for (const line of title.lines) {
		// Large letters carry more space on their left; pull them to the margin
		put('title', line, MARGIN - title.size * 0.05, y, title.size, true);
		y += title.lead;
	}
	y += 20 - title.lead + title.size * 0.36;
	for (const line of tagline) {
		put('tagline', line, MARGIN, y + 9, 16, false, quiet);
		y += 22;
	}
	return { art: pageArtSvg(art, picture, scenes), lines: out };
}

/** What the ribbon is made from: every scene, its length and its light. */
export function ribbonScenes(content: unknown, font: string): RibbonScene[] {
	const nodes = (content as { content?: ScriptNode[] } | null)?.content ?? [];
	const scenes: { heading: string; pages: number }[] = [];
	for (const node of nodes) {
		if (node.type === 'scene_heading') scenes.push({ heading: nodeText(node), pages: 0 });
		const scene = scenes[scenes.length - 1];
		if (scene) scene.pages += pagesForNode(node, font);
	}
	const metas = parseSceneMetas(scenes.map((scene) => scene.heading));
	return scenes.map((scene, i) => ({ pages: scene.pages, light: metas[i].light }));
}

/** The front page for the PDF, or null for a script without a title. */
export async function printFrontPage(
	meta: FrontPageWords & { created_at: string; title_art?: TitleArt | null },
	content: unknown,
	font: string,
	family: string
): Promise<FrontPage | null> {
	if (!meta.title.trim()) return null;
	await fontsReady(family);
	return setFrontPage(meta, family, artFor(meta), ribbonScenes(content, font));
}
