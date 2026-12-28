// How long a script is on paper, without making the PDF.
//
// A page of a screenplay is mostly space: short lines, narrow dialogue and a gap
// before every speech. So this adds up lines and gaps the way the Hollywood PDF
// lays them out, rather than counting letters. The numbers are in points and
// were measured against PDFs made by src-tauri/src/screenplay/pdf.rs; if that
// layout changes, these must follow.

export interface ScriptNode {
	type?: string;
	content?: Array<{ text?: string }>;
}

/** Height of the text area of an A4 page */
const PAGE = 700;
/** From one line to the next */
const LINE = 18;
/** Speeches are kept whole, which leaves gaps at the ends of pages */
const PAGE_BREAK_GAPS = 1.16;
/** Dialogue runs in a narrower column than action */
const DIALOGUE_COLUMN = 0.5;

/** How many letters fill a full-width line: English, and Malayalam */
const LETTERS = {
	manjari: { latin: 75, malayalam: 63 },
	noto: { latin: 66, malayalam: 55 }
};

function countLines(text: string, column: number, font: string): number {
	const letters = font === 'manjari' ? LETTERS.manjari : LETTERS.noto;
	let malayalam = 0;
	for (let i = 0; i < text.length; i++) {
		const code = text.charCodeAt(i);
		if (code >= 0x0d00 && code <= 0x0d7f) malayalam++;
	}
	const filled = malayalam / letters.malayalam + (text.length - malayalam) / letters.latin;
	return Math.max(1, Math.ceil(filled / column));
}

/** The words of one line of the script. */
export function nodeText(node: ScriptNode): string {
	return (node.content ?? []).map((c) => c.text ?? '').join('');
}

/** The space one line of the script takes, as a part of a page. */
export function pagesForNode(node: ScriptNode, font: string): number {
	const text = nodeText(node).trim();
	if (!text) return 0;
	let height: number;
	switch (node.type) {
		case 'scene_heading':
			height = 52 + (countLines(text, 1, font) - 1) * LINE;
			break;
		case 'character':
			height = 47;
			break;
		case 'parenthetical':
			height = 26;
			break;
		case 'dialogue':
			height = countLines(text, DIALOGUE_COLUMN, font) * LINE;
			break;
		case 'transition':
			height = 35;
			break;
		default:
			height = 5 + countLines(text, 1, font) * LINE;
	}
	return (height / PAGE) * PAGE_BREAK_GAPS;
}

/** The length of a whole script or a part of it, in pages. */
export function pagesFor(nodes: ScriptNode[], font: string): number {
	return nodes.reduce((sum, node) => sum + pagesForNode(node, font), 0);
}

/** A page is measured in eighths when planning a shoot. No scene is shorter
 *  than one. */
export function toEighths(pages: number): number {
	return Math.max(1, Math.round(pages * 8));
}

/** "about 12 pages", for a whole script */
export function describePages(pages: number): string {
	const whole = Math.max(1, Math.round(pages));
	return `about ${whole} ${whole === 1 ? 'page' : 'pages'}`;
}

/** "0.7 pages", for one scene */
export function describeScenePages(pages: number): string {
	return `${Math.max(0.1, pages).toFixed(1)} pages`;
}
