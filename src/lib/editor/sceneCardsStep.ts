// Keeps the notes on scene cards with their scenes through Undo and Redo.
//
// Cards point at scenes by place (0 for the first), so moving, copying or
// deleting a scene also changes the cards. Those changes travel with the script
// change as a step that leaves the text alone. Undo runs every step backwards,
// this one included, and the editor then updates the cards to match.
import type { Node as PMNode } from 'prosemirror-model';
import type { Transaction } from 'prosemirror-state';
import { Step, StepResult } from 'prosemirror-transform';
import type { SceneCard } from '$lib/stores/documentStore.svelte';

/** The notes of a scene that is out of the script. A step and its reverse share
 *  one of these, so what goes back is what was there when the scene left. */
export interface HeldCard {
	card: SceneCard | null;
}

export type SceneChange =
	| { kind: 'move'; from: number; to: number }
	| { kind: 'insert' | 'remove'; at: number; held: HeldCard };

class SceneCardsStep extends Step {
	constructor(readonly change: SceneChange) {
		super();
	}
	apply(doc: PMNode): StepResult {
		return StepResult.ok(doc);
	}
	invert(): Step {
		const c = this.change;
		if (c.kind === 'move') return new SceneCardsStep({ kind: 'move', from: c.to, to: c.from });
		return new SceneCardsStep({ ...c, kind: c.kind === 'insert' ? 'remove' : 'insert' });
	}
	map(): Step {
		return this;
	}
	toJSON(): { stepType: string; change: SceneChange } {
		return { stepType: 'sceneCards', change: this.change };
	}
}

/** Add a change of the cards to the script change that causes it */
export function withCards(tr: Transaction, change: SceneChange): Transaction {
	return tr.step(new SceneCardsStep(change)) as Transaction;
}

function applyChange(cards: SceneCard[], change: SceneChange): SceneCard[] {
	const place = (card: SceneCard, at: number) =>
		at === card.scene_index ? card : { ...card, scene_index: at };
	if (change.kind === 'move') {
		const { from, to } = change;
		return cards.map((card) => {
			const at = card.scene_index;
			if (at === from) return place(card, to);
			if (at > from && at <= to) return place(card, at - 1);
			if (at >= to && at < from) return place(card, at + 1);
			return card;
		});
	}
	const { at, held } = change;
	if (change.kind === 'insert') {
		const moved = cards.map((c) => (c.scene_index >= at ? place(c, c.scene_index + 1) : c));
		return held.card ? [...moved, { ...held.card, scene_index: at }] : moved;
	}
	const leaving = cards.find((c) => c.scene_index === at);
	held.card = leaving ? { ...leaving } : null;
	return cards
		.filter((c) => c.scene_index !== at)
		.map((c) => (c.scene_index > at ? place(c, c.scene_index - 1) : c));
}

/** True if a change to the script already says what happens to the cards */
export function changesCards(tr: Transaction): boolean {
	return tr.steps.some((step) => step instanceof SceneCardsStep);
}

/** The cards after a change to the script, or null if it does not touch them */
export function cardsAfter(
	transactions: readonly Transaction[],
	cards: SceneCard[]
): SceneCard[] | null {
	const steps = transactions
		.flatMap((tr) => tr.steps)
		.filter((step) => step instanceof SceneCardsStep);
	if (steps.length === 0) return null;
	return steps.reduce((now, step) => applyChange(now, step.change), cards);
}
