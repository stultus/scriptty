// Malayalam typing for ordinary text boxes. The script editor has its own
// handling; every other box that takes text uses this as its keydown handler.
import { InputModeManager } from './InputModeManager';

const BREAKS = new Set([
	'Space',
	'Enter',
	'Tab',
	'Backspace',
	'Delete',
	'ArrowLeft',
	'ArrowRight',
	'ArrowUp',
	'ArrowDown',
	'Home',
	'End'
]);

/** Turn a key press into Malayalam when Malayalam is on. Ctrl+Space switches. */
export function typeMalayalam(event: KeyboardEvent) {
	const input = InputModeManager.getInstance();
	if (event.ctrlKey && event.code === 'Space') {
		event.preventDefault();
		input.toggle();
		return;
	}
	if (event.metaKey || event.ctrlKey) return;
	// A new word starts the Mozhi matching again
	if (BREAKS.has(event.code)) {
		input.resetMozhi();
		return;
	}
	if (!input.isMalayalam || event.key.length !== 1 || event.altKey) return;
	const result = input.processKey(event.key);
	if (result === null) return;

	event.preventDefault();
	const box = event.target as HTMLInputElement | HTMLTextAreaElement;
	const start = Math.max(0, (box.selectionStart ?? box.value.length) - result.deleteBack);
	const end = box.selectionEnd ?? box.value.length;
	box.value = box.value.substring(0, start) + result.text + box.value.substring(end);
	box.setSelectionRange(start + result.text.length, start + result.text.length);
	// Let the box's own input handler save the change
	box.dispatchEvent(new Event('input', { bubbles: true }));
}
