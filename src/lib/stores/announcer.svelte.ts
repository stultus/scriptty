// Tells people who use a screen reader what just changed on screen, such as
// where a scene went. +layout.svelte holds the one place it is read out from.

class Announcer {
	text = $state('');

	say(text: string) {
		// The same words twice in a row are not read again unless they differ
		this.text = this.text === text ? `${text}\u00a0` : text;
	}
}

export const announcer = new Announcer();
