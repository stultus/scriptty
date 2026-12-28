// Moves a whole scene to another place in the script. Used by the sidebar and
// the Cards view, for dragging and for the keyboard.
import { Fragment, type Node as PMNode } from 'prosemirror-model';
import { announcer } from '$lib/stores/announcer.svelte';
import { documentStore } from '$lib/stores/documentStore.svelte';
import { editorStore } from '$lib/stores/editorStore.svelte';

/**
 * Move the scene at place `from` to place `to`, counting from 0. A scene is its
 * heading and everything up to the next heading. It is one step for Undo, and
 * the notes on the scene cards move along. Returns false if nothing moved.
 */
export function moveScene(from: number, to: number): boolean {
	const view = editorStore.view;
	if (!view || from === to) return false;
	const doc = view.state.doc;

	const scenes: { index: number; offset: number }[] = [];
	doc.forEach((node, offset, index) => {
		if (node.type.name === 'scene_heading') scenes.push({ index, offset });
	});
	if (!scenes[from] || !scenes[to]) return false;

	const lastChild = scenes[from + 1]?.index ?? doc.childCount;
	const nodes: PMNode[] = [];
	for (let i = scenes[from].index; i < lastChild; i++) nodes.push(doc.child(i));
	const scene = Fragment.from(nodes);

	const start = scenes[from].offset;
	const end = scenes[from + 1]?.offset ?? doc.content.size;
	const tr = view.state.tr;
	if (to < from) {
		// Put it in first; that pushes the old copy down by the scene's length
		tr.insert(scenes[to].offset, scene);
		tr.delete(start + scene.size, end + scene.size);
	} else {
		const target = scenes[to + 1]?.offset ?? doc.content.size;
		tr.delete(start, end);
		tr.insert(target - (end - start), scene);
	}
	view.dispatch(tr);

	// Scene cards point at scenes by place, so every place in between shifts
	for (const card of documentStore.activeSceneCards) {
		const at = card.scene_index;
		if (at === from) card.scene_index = to;
		else if (at > from && at <= to) card.scene_index--;
		else if (at >= to && at < from) card.scene_index++;
	}
	documentStore.markDirty();
	documentStore.refreshLists();

	const first = documentStore.activeSettings?.scene_number_start ?? 1;
	const name = nodes[0].textContent.trim() || 'Untitled scene';
	announcer.say(`${name} is now scene ${first + to} of ${first + scenes.length - 1}`);
	return true;
}

/** Which way a key press moves a scene: Alt with an arrow. 0 for other keys. */
export function moveStep(event: KeyboardEvent): -1 | 0 | 1 {
	if (!event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return 0;
	if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') return -1;
	if (event.key === 'ArrowDown' || event.key === 'ArrowRight') return 1;
	return 0;
}
