// Recognises the same scenes again after the script changes, so a card keeps its
// place on the page, and the cursor in it, when its scene moves or is renamed.
interface Known {
	heading: string;
	key: string;
}

export class SceneKeys {
	#known: Known[] = [];
	#next = 0;

	/** Give every scene the key it had before. A scene is the same one if its
	 *  heading is; failing that, if it is in the same place (a rename). */
	for(headings: string[]): string[] {
		const known = this.#known;
		const samePlaces = headings.length === known.length;
		const free = new Set(known);
		const keys: (string | null)[] = headings.map((heading, i) => {
			if (!samePlaces || known[i].heading !== heading) return null;
			free.delete(known[i]);
			return known[i].key;
		});
		const byHeading = new Map<string, Known[]>();
		for (const scene of free) {
			const list = byHeading.get(scene.heading);
			if (list) list.push(scene);
			else byHeading.set(scene.heading, [scene]);
		}
		headings.forEach((heading, i) => {
			const match = keys[i] === null ? byHeading.get(heading)?.shift() : undefined;
			if (!match) return;
			free.delete(match);
			keys[i] = match.key;
		});
		const result = keys.map((key, i) => {
			if (key !== null) return key;
			if (samePlaces && free.delete(known[i])) return known[i].key;
			return `scene-${this.#next++}`;
		});
		this.#known = headings.map((heading, i) => ({ heading, key: result[i] }));
		return result;
	}
}
