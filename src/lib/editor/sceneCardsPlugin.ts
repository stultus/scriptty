// Keeps the notes on scene cards with their scenes while the script is written.
//
// Cards point at scenes by place (0 for the first). A new heading in the middle
// of the script, or one that is cut, deleted or turned into action, shifts every
// scene after it. This plugin compares the headings before and after each change
// and adds the matching steps from sceneCardsStep.ts to it, so the cards follow
// and Undo takes both back together.
import type { Node as PMNode } from 'prosemirror-model';
import { Plugin } from 'prosemirror-state';
import type { Mappable } from 'prosemirror-transform';
import { isHistoryTransaction } from 'prosemirror-history';
import { changesCards, withCards, type HeldCard } from './sceneCardsStep';

interface Heading {
	/** Where its text starts and ends */
	start: number;
	end: number;
	text: string;
}

function headingsOf(doc: PMNode): Heading[] {
	const list: Heading[] = [];
	doc.forEach((node, offset) => {
		if (node.type.name !== 'scene_heading') return;
		const start = offset + 1;
		list.push({ start, end: start + node.content.size, text: node.textContent.trim() });
	});
	return list;
}

/** The place in the list of the heading that holds a position, or -1 */
function headingAt(list: Heading[], pos: number): number {
	let low = 0;
	let high = list.length - 1;
	while (low <= high) {
		const middle = (low + high) >> 1;
		if (pos < list[middle].start) high = middle - 1;
		else if (pos > list[middle].end) low = middle + 1;
		else return middle;
	}
	return -1;
}

/** For every heading now, the place it had before, or -1 if it is new */
function matchHeadings(before: Heading[], after: Heading[], maps: readonly Mappable[]): number[] {
	const origin = after.map(() => -1);
	const follow = (pos: number, side: number) =>
		headingAt(
			after,
			maps.reduce((at, map) => map.map(at, side), pos)
		);
	before.forEach((heading, i) => {
		// Follow the text first. If it now sits in no heading, look at what is
		// left of the old line, such as an empty heading after Enter.
		for (const side of [1, -1]) {
			const place = follow(heading.start, side);
			if (place < 0) continue;
			const other = origin[place];
			// Deleting from one heading to the next joins the two lines. The scene
			// that is left is the one whose heading can still be read.
			const readable = after[place].text !== '' && heading.text === after[place].text;
			if (other >= 0 && (!readable || before[other].text === heading.text)) continue;
			origin[place] = i;
			return;
		}
	});
	return origin;
}

export function sceneCardsPlugin(): Plugin {
	// Notes of the scenes that went out last, by heading. If the same heading
	// comes back, by paste or by turning the line into a heading again, it gets
	// its notes back.
	let lastOut = new Map<string, HeldCard>();

	return new Plugin({
		appendTransaction(transactions, oldState, newState) {
			if (!transactions.some((tr) => tr.docChanged)) return null;
			// Undo, and moves made in the sidebar or Cards, bring their own steps
			if (transactions.some((tr) => isHistoryTransaction(tr) || changesCards(tr))) return null;

			const before = headingsOf(oldState.doc);
			const after = headingsOf(newState.doc);
			const origin = matchHeadings(
				before,
				after,
				transactions.map((tr) => tr.mapping)
			);
			const kept = new Set(origin);
			const gone = before.map((_, i) => i).filter((i) => !kept.has(i));
			const added = origin.map((_, i) => i).filter((i) => origin[i] < 0);
			if (gone.length === 0 && added.length === 0) return null;

			const tr = newState.tr;
			const out = new Map<string, HeldCard>();
			// From the end, so the places still to come stay right
			for (const at of gone.reverse()) {
				const held: HeldCard = { card: null };
				if (before[at].text) out.set(before[at].text, held);
				withCards(tr, { kind: 'remove', at, held });
			}
			if (out.size > 0) lastOut = out;
			for (const at of added) {
				const text = after[at].text;
				const held = (text && lastOut.get(text)) || { card: null };
				lastOut.delete(text);
				withCards(tr, { kind: 'insert', at, held });
			}
			return tr;
		}
	});
}
