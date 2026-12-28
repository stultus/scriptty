// The pictures and colours of the front page. A drawing is made from a number, the seed, so a
// script keeps its own drawing for good and "Surprise me" can make a new one.
// This file is the only place that draws them: the window shows this SVG and
// the PDF prints the same one.
import type { SceneLight } from '$lib/sceneMeta';

/** What the script file keeps */
export interface TitleArt {
	/** How the whole page is arranged */
	layout: string;
	design: string;
	color: string;
	seed: number;
}

export const LAYOUTS = [
	{ id: 'poster', name: 'Poster' },
	{ id: 'cover', name: 'Cover' },
	{ id: 'words', name: 'Words' }
] as const;
export type LayoutId = (typeof LAYOUTS)[number]['id'];

export const DESIGNS = [
	{ id: 'none', name: 'None' },
	{ id: 'hills', name: 'Hills' },
	{ id: 'water', name: 'Water' },
	{ id: 'rain', name: 'Rain' },
	{ id: 'kolam', name: 'Kolam' },
	{ id: 'light', name: 'Light' },
	{ id: 'threads', name: 'Threads' },
	{ id: 'shapes', name: 'Shapes' }
] as const;
type DesignId = (typeof DESIGNS)[number]['id'];

interface Inks {
	ground: string;
	line: string;
	/** One strong colour, used once or twice in a drawing */
	spot: string;
}
export const COLORS = [
	{ id: 'night', name: 'Night', ground: '#0b1d5b', line: '#ffffff', spot: '#ffc940' },
	{ id: 'monsoon', name: 'Monsoon', ground: '#0d4a40', line: '#e6f4ea', spot: '#f6b73c' },
	{ id: 'laterite', name: 'Laterite', ground: '#b33d27', line: '#ffeedd', spot: '#ffc56b' },
	{ id: 'turmeric', name: 'Turmeric', ground: '#f5b81f', line: '#33200a', spot: '#c22f1d' },
	{ id: 'dusk', name: 'Dusk', ground: '#4a2b69', line: '#fbe7ee', spot: '#ff8a5c' },
	{ id: 'morning', name: 'Morning', ground: '#cfe0ff', line: '#0b1d5b', spot: '#f2603c' },
	{ id: 'ink', name: 'Black and white', ground: '#ffffff', line: '#16181d', spot: '#16181d' }
] as const;

/** Points. The page is 595 by 842; a drawing fills its width. */
export const PAGE_WIDTH = 595;
export const PAGE_HEIGHT = 842;
export const HEIGHT = 440;

type Random = () => number;

/** The same seed always gives the same row of numbers between 0 and 1. */
function numbersFrom(seed: number): Random {
	let state = seed | 0;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const at = (n: number) => String(Math.round(n * 10) / 10);
const stroke = (d: string, color: string, width: number) =>
	`<path d='${d}' fill='none' stroke='${color}' stroke-width='${width}' stroke-linecap='round'/>`;
const disc = (x: number, y: number, r: number, color: string) =>
	`<circle cx='${at(x)}' cy='${at(y)}' r='${at(r)}' fill='${color}'/>`;

const DRAW: Record<DesignId, (next: Random, inks: Inks) => string> = {
	none: () => '',

	/** Ridge after ridge, each hiding the one behind it, and a sun */
	hills(next, { ground, line, spot }) {
		const peaks = Array.from({ length: 6 }, () => ({
			x: next() * PAGE_WIDTH,
			wide: 40 + next() * 95,
			high: 0.35 + next() * 0.65
		}));
		const rise = (x: number) =>
			peaks.reduce((sum, p) => sum + p.high * Math.exp(-(((x - p.x) / p.wide) ** 2)), 0);
		// However the peaks add up, the highest one stays on the page, and the
		// sun stands over the lowest place between them.
		const places = Array.from({ length: 100 }, (_, i) => i * 6);
		const tallest = (150 + next() * 50) / Math.max(...places.map(rise));
		const sunX = places.slice(20, 80).reduce((a, b) => (rise(b) < rise(a) ? b : a));
		const r = 44 + next() * 26;
		const first = 236;
		let out = disc(
			sunX,
			Math.max(r + 34, first - rise(sunX) * tallest - r * (0.1 + next())),
			r,
			spot
		);
		const rows = 22;
		for (let row = 0; row < rows; row++) {
			const base = first + row * 9.6;
			const drift = row === 0 ? 0 : (next() - 0.5) * 54;
			const size = (1 - row / (rows + 2)) ** 1.15;
			let d = '';
			for (let x = -5; x <= PAGE_WIDTH + 5; x += 7) {
				const y = base - rise(x - drift) * tallest * size + Math.sin(x / 19 + row * 2) * 1.6;
				d += `${d ? 'L' : 'M'}${x} ${at(y)}`;
			}
			out += `<path d='${d}V${HEIGHT + 9}H-5Z' fill='${ground}'/>` + stroke(d, line, 1.1);
		}
		return out;
	},

	/** A sun going down, and its light broken up on the water */
	water(next, { line, spot }) {
		const x = 190 + next() * 215;
		const r = 92 + next() * 36;
		const horizon = 232 + next() * 24;
		let out = `<path d='M${at(x - r)} ${at(horizon)}A${at(r)} ${at(r)} 0 0 1 ${at(x + r)} ${at(horizon)}Z' fill='${spot}'/>`;
		const rows = 15;
		const gap = (HEIGHT - horizon) / (rows + 1);
		for (let row = 1; row <= rows; row++) {
			const y = horizon + row * gap;
			const half = r * (1.06 - row * 0.05) * (0.55 + next() * 0.6);
			const shift = (next() - 0.5) * 34;
			out += stroke(
				`M${at(x - half + shift)} ${at(y)}H${at(x + half + shift)}`,
				spot,
				6.4 - row * 0.2
			);
			let from = -30 + next() * 50;
			while (from < PAGE_WIDTH) {
				const long = 20 + next() * 90;
				if (Math.abs(from + long / 2 - x) > half + long / 2 + 22) {
					out += stroke(`M${at(from)} ${at(y)}h${at(long)}`, line, 1.1);
				}
				from += long + 24 + next() * 90;
			}
		}
		return (
			out +
			stroke(`M0 ${at(horizon)}H${at(x - r - 18)}M${at(x + r + 18)} ${at(horizon)}H595`, line, 1.1)
		);
	},

	/** Slanting rain, a few drops catching the light, and rings where it lands */
	rain(next, { line, spot }) {
		const lean = (next() > 0.5 ? 1 : -1) * (0.14 + next() * 0.26);
		const lit = 90 + next() * 415;
		let out = '';
		for (let i = 0; i < 430; i++) {
			const x = next() * (PAGE_WIDTH + 180) - 90;
			const y = next() ** 1.25 * 370 - 40;
			const long = 16 + next() * 62;
			const near = Math.abs(x - lit - lean * (200 - y)) < 46 && next() > 0.35;
			out += stroke(
				`M${at(x)} ${at(y)}l${at(-lean * long)} ${at(long)}`,
				near ? spot : line,
				next() > 0.88 ? 2.8 : 1
			);
		}
		for (let i = 0; i < 13; i++) {
			const x = 20 + ((i + next() * 0.9) * (PAGE_WIDTH - 40)) / 13;
			const y = 392 + next() * 34;
			const wide = 13 + next() * 24;
			for (const ring of next() > 0.4 ? [1, 0.5] : [1]) {
				out += `<ellipse cx='${at(x)}' cy='${at(y)}' rx='${at(wide * ring)}' ry='${at(wide * ring * 0.24)}' fill='none' stroke='${Math.abs(x - lit) < 60 ? spot : line}' stroke-width='1.1'/>`;
			}
		}
		return out;
	},

	/** Lines looped around dots, the same on all four sides */
	kolam(next, { line, spot }) {
		const cols = 10;
		const size = PAGE_WIDTH / cols;
		const rows = 8;
		const top = (HEIGHT - rows * size) / 2;
		const half = size / 2;
		const lean = 0.34 + next() * 0.32;
		const turns = Array.from({ length: rows / 2 }, () =>
			Array.from({ length: cols / 2 }, () => next() > lean)
		);
		let d = '';
		const arc = (x1: number, y1: number, x2: number, y2: number, sweep: 0 | 1) => {
			d += `M${at(x1)} ${at(y1)}A${at(half)} ${at(half)} 0 0 ${sweep} ${at(x2)} ${at(y2)}`;
		};
		let dots = '';
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const flipX = col >= cols / 2;
				const flipY = row >= rows / 2;
				const turn = turns[flipY ? rows - 1 - row : row][flipX ? cols - 1 - col : col];
				const x = col * size;
				const y = top + row * size;
				// Two quarter circles join the middles of a tile's four sides.
				// Mirroring a tile once swaps which corners they go around.
				if (turn !== (flipX !== flipY)) {
					arc(x + half, y, x, y + half, 1);
					arc(x + size, y + half, x + half, y + size, 0);
				} else {
					arc(x + half, y, x + size, y + half, 0);
					arc(x, y + half, x + half, y + size, 1);
				}
				if (row > 0) dots += disc(x, y, 5, spot);
			}
			if (row > 0) dots += disc(PAGE_WIDTH, top + row * size, 5, spot);
		}
		return stroke(d, line, 3.4) + dots;
	},

	/** Light thrown from a projector */
	light(next, { line, spot }) {
		const fromLeft = next() > 0.5;
		const x = fromLeft ? 74 : PAGE_WIDTH - 74;
		const y = 262 + next() * 90;
		const spread = 0.5 + next() * 0.18;
		const tilt = -0.2 - next() * 0.2;
		const facing = fromLeft ? 1 : -1;
		let out = '';
		const rays = 74;
		for (let i = 0; i < rays; i++) {
			const angle = tilt + (i / (rays - 1) - 0.5) * 2 * spread;
			const start = 46 + next() ** 3 * 330;
			const dx = Math.cos(angle) * facing;
			const dy = Math.sin(angle);
			const thick = next();
			out += stroke(
				`M${at(x + dx * start)} ${at(y + dy * start)}L${at(x + dx * 720)} ${at(y + dy * 720)}`,
				thick > 0.93 ? spot : line,
				thick > 0.84 ? 4.2 : 1.1
			);
		}
		return (
			out +
			disc(x, y, 17, spot) +
			`<circle cx='${x}' cy='${at(y)}' r='29' fill='none' stroke='${line}' stroke-width='1.6'/>`
		);
	},

	/** Many threads that part, cross and meet */
	threads(next, { line, spot }) {
		const knots = [0, 1, 2, 3, 4];
		const one = knots.map(() => 70 + next() * 300);
		// The two edges change sides now and then, which makes the crossings
		let side = next() > 0.5 ? 1 : -1;
		const two = one.map((y) => {
			if (next() > 0.45) side = -side;
			const away = 110 + next() * 150;
			return y + away * side > 400 || y + away * side < 40 ? y - away * side : y + away * side;
		});
		const step = (PAGE_WIDTH + 40) / (knots.length - 1);
		const count = 58;
		const bright = 6 + Math.floor(next() * (count - 12));
		let out = '';
		let top = '';
		for (let i = 0; i < count; i++) {
			const mix = i / (count - 1);
			const y = knots.map((k) => one[k] + (two[k] - one[k]) * mix);
			let d = `M-20 ${at(y[0])}`;
			for (let k = 1; k < knots.length; k++) {
				const from = -20 + (k - 1) * step;
				d += `C${at(from + step / 2)} ${at(y[k - 1])} ${at(from + step / 2)} ${at(y[k])} ${at(from + step)} ${at(y[k])}`;
			}
			if (i === bright) top = stroke(d, spot, 4);
			else out += stroke(d, line, 1);
		}
		return out + top;
	},

	/** Large plain shapes on a grid */
	shapes(next, { ground, line, spot }) {
		const size = PAGE_WIDTH / 5;
		const rows = 4;
		const top = HEIGHT - rows * size;
		let out = '';
		const sun = Math.floor(next() * 5) + 5 * (1 + Math.floor(next() * 2));
		for (let i = 0; i < 5 * rows; i++) {
			const x = (i % 5) * size;
			const y = top + Math.floor(i / 5) * size;
			const mid = `${at(x + size / 2)} ${at(y + size / 2)}`;
			const turn = `transform='rotate(${Math.floor(next() * 4) * 90} ${mid})'`;
			const kind = Math.floor(next() * 7);
			const s = at(size);
			const h = at(size / 2);
			if (i === sun) {
				out += disc(x + size / 2, y + size / 2, size / 2, spot);
			} else if (kind === 0) {
				out += `<path ${turn} d='M${at(x)} ${at(y)}h${s}a${s} ${s} 0 0 1 -${s} ${s}z' fill='${line}'/>`;
			} else if (kind === 1) {
				out += `<path ${turn} d='M${at(x)} ${at(y)}a${h} ${h} 0 0 0 ${s} 0z' fill='${line}'/>`;
			} else if (kind === 2) {
				let d = '';
				for (let k = 1; k <= 8; k++) d += `M${at(x + (k - 0.5) * (size / 8))} ${at(y)}v${s}`;
				out += `<g ${turn}>${stroke(d, line, 2).replace('round', 'butt')}</g>`;
			} else if (kind === 3) {
				let rings = '';
				for (let k = 1; k <= 5; k++) {
					const q = at((size * k) / 5 - 1);
					rings += `M${at(x + Number(q))} ${at(y)}A${q} ${q} 0 0 1 ${at(x)} ${at(y + Number(q))}`;
				}
				out += `<g ${turn}>${stroke(rings, line, 2)}</g>`;
			} else if (kind === 4) {
				out +=
					disc(x + size / 2, y + size / 2, size / 2, line) +
					disc(x + size / 2, y + size / 2, size / 5, ground);
			} else if (kind === 5) {
				out += `<path ${turn} d='M${at(x)} ${at(y)}h${s}l-${s} ${s}z' fill='${line}'/>`;
			}
		}
		return out;
	}
};

export interface RibbonScene {
	light: SceneLight;
	pages: number;
}

/** Mix two #rrggbb colours */
function mix(a: string, b: string, share: number): string {
	const part = (color: string, i: number) => parseInt(color.slice(1 + i * 2, 3 + i * 2), 16);
	return (
		'#' +
		[0, 1, 2]
			.map((i) => Math.round(part(a, i) * (1 - share) + part(b, i) * share))
			.map((n) => n.toString(16).padStart(2, '0'))
			.join('')
	);
}

/** The script itself as a ribbon: a mark for every scene, as long as the scene
 *  is, and light or dark with its time of day. No two scripts have the same. */
function ribbon(
	scenes: RibbonScene[],
	color: (typeof COLORS)[number],
	onGround: boolean,
	top: number,
	height: number
): string {
	const dark = color.id === 'morning' || color.id === 'turmeric' ? color.line : color.ground;
	const tones = onGround
		? {
				night: mix(color.ground, color.line, 0.24),
				dusk: mix(color.ground, color.line, 0.48),
				dawn: mix(color.spot, color.line, 0.5),
				day: color.spot,
				none: mix(color.ground, color.line, 0.72)
			}
		: color.id === 'ink'
			? { night: '#16181d', dusk: '#6d7280', dawn: '#a9adb8', day: '#d9dbe1', none: '#c3c6cf' }
			: {
					night: dark,
					dusk: mix(dark, '#ffffff', 0.42),
					dawn: mix(color.spot, '#ffffff', 0.45),
					day: color.spot,
					none: mix(dark, '#ffffff', 0.72)
				};
	const gap = Math.min(2, 200 / Math.max(1, scenes.length));
	const long = (scene: RibbonScene) => Math.max(scene.pages, 0.05);
	const total = scenes.reduce((sum, scene) => sum + long(scene), 0);
	const scale = (PAGE_WIDTH - gap * (scenes.length - 1)) / total;
	let x = 0;
	return scenes
		.map((scene) => {
			const wide = long(scene) * scale;
			const mark = `<rect x='${x.toFixed(2)}' y='${at(top)}' width='${wide.toFixed(2)}' height='${at(height)}' fill='${tones[scene.light ?? 'none']}'/>`;
			x += wide + gap;
			return mark;
		})
		.join('');
}

export const colorOf = (art: TitleArt) => COLORS.find((c) => c.id === art.color) ?? COLORS[0];
export const layoutOf = (art: TitleArt): LayoutId =>
	LAYOUTS.find((l) => l.id === art.layout)?.id ?? 'poster';

/** Everything on the page except the words, as an SVG the size of the page.
 *  The picture fills the room between `top` and `bottom`, ribbon included. A
 *  design or colour from a newer Scriptty that this one does not know is left out. */
export function pageArtSvg(
	art: TitleArt,
	room: { top: number; bottom: number },
	scenes: RibbonScene[] = []
): string {
	const color = colorOf(art);
	const layout = layoutOf(art);
	const design = DESIGNS.find((d) => d.id === art.design)?.id ?? 'none';
	const cover = layout === 'cover';
	let out = `<rect width='${PAGE_WIDTH}' height='${PAGE_HEIGHT}' fill='${cover ? color.ground : '#ffffff'}'/>`;
	if (layout === 'words') {
		out += ribbon(
			scenes.length ? scenes : [{ light: 'day', pages: 1 }],
			color,
			false,
			room.top,
			room.bottom - room.top
		);
	} else {
		const end = scenes.length > 1 ? room.bottom - 16 : room.bottom;
		out +=
			`<defs><clipPath id='panel'><rect y='${at(room.top)}' width='${PAGE_WIDTH}' height='${at(end - room.top)}'/></clipPath></defs>` +
			`<g clip-path='url(#panel)'><rect width='${PAGE_WIDTH}' height='${PAGE_HEIGHT}' fill='${color.ground}'/>` +
			`<g transform='translate(0 ${at(end - HEIGHT)})'>${DRAW[design](numbersFrom(art.seed), color)}</g></g>`;
		if (scenes.length > 1) out += ribbon(scenes, color, cover, end + 4, 12);
	}
	return `<svg xmlns='http://www.w3.org/2000/svg' width='${PAGE_WIDTH}' height='${PAGE_HEIGHT}' viewBox='0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}'>${out}</svg>`;
}

/** Only the drawing, for the small pictures to choose from. */
export function drawingUrl(art: TitleArt): string {
	const color = colorOf(art);
	const design = DESIGNS.find((d) => d.id === art.design)?.id ?? 'none';
	return svgUrl(
		`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${PAGE_WIDTH} ${HEIGHT}'>` +
			`<rect width='${PAGE_WIDTH}' height='${HEIGHT}' fill='${color.ground}'/>` +
			`${DRAW[design](numbersFrom(art.seed), color)}</svg>`
	);
}

export const svgUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

export const newSeed = () => Math.floor(Math.random() * 1_000_000);

function pick(next: Random, seed: number, not?: TitleArt): TitleArt {
	// Black and white, and no drawing, are there for the writer to choose
	const designs = DESIGNS.filter((d) => d.id !== 'none' && d.id !== not?.design);
	const colors = COLORS.filter((c) => c.id !== 'ink' && c.id !== not?.color);
	return {
		layout: not?.layout ?? 'poster',
		design: designs[Math.floor(next() * designs.length)].id,
		color: colors[Math.floor(next() * colors.length)].id,
		seed
	};
}

/** Another drawing in another colour. The layout stays as the writer chose it. */
export const surpriseArt = (now?: TitleArt) => pick(Math.random, newSeed(), now);

/** The drawing of a script. One that has none chosen yet, such as an older or an
 *  imported file, gets one from the time it was made, so it is always the same. */
export function artFor(meta: {
	title: string;
	created_at: string;
	title_art?: TitleArt | null;
}): TitleArt {
	if (meta.title_art) return meta.title_art;
	let seed = 2166136261;
	for (const char of meta.created_at || meta.title) {
		seed = Math.imul(seed ^ (char.codePointAt(0) ?? 0), 16777619);
	}
	seed = (seed >>> 0) % 1_000_000;
	return pick(numbersFrom(seed), seed);
}
