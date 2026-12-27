// Scriptty's Mozhi engine, compiled from src/lib/editor/input/mozhi.ts for the "try it" demo.
// Do not edit by hand: change the source and recompile with TypeScript (target ES2022).
function buildConversionHash() {
	const hash = new Map();
	hash.set('്a', '');
	hash.set('്e', 'െ');
	hash.set('്i', 'ി');
	hash.set('്o', 'ൊ');
	hash.set('്u', 'ു');
	hash.set('്A', 'ാ');
	hash.set('്E', 'േ');
	hash.set('്I', 'ീ');
	hash.set('്O', 'ോ');
	hash.set('്U', 'ൂ');
	hash.set('്Y', 'ൈ');
	hash.set('െe', 'ീ');
	hash.set('ൊo', 'ൂ');
	hash.set('ിi', 'ീ');
	hash.set('ിe', 'ീ');
	hash.set('ുu', 'ൂ');
	hash.set('ുo', 'ൂ');
	hash.set('്r', '്ര്');
	hash.set('k', 'ക്');
	hash.set('g', 'ഗ്');
	hash.set('j', 'ജ്');
	hash.set('T', 'ട്');
	hash.set('D', 'ഡ്');
	hash.set('d', 'ദ്');
	hash.set('p', 'പ്');
	hash.set('f', 'ഫ്');
	hash.set('b', 'ബ്');
	hash.set('y', 'യ്');
	hash.set('v', 'വ്');
	hash.set('w', 'വ്');
	hash.set('z', 'ശ്');
	hash.set('S', 'ശ്');
	hash.set('s', 'സ്');
	hash.set('h', 'ഹ്');
	hash.set('x', 'ക്ഷ്');
	hash.set('R', 'റ്');
	hash.set('t', 'റ്റ്');
	hash.set('c', 'ക്\u200D');
	hash.set('ക്h', 'ഖ്');
	hash.set('ഗ്h', 'ഘ്');
	hash.set('ക്\u200Dh', 'ച്');
	hash.set('ച്h', 'ഛ്');
	hash.set('ജ്h', 'ഝ്');
	hash.set('ട്h', 'ഠ്');
	hash.set('ഡ്h', 'ഢ്');
	hash.set('റ്റ്h', 'ത്');
	hash.set('ത്h', 'ഥ്');
	hash.set('ദ്h', 'ധ്');
	hash.set('പ്h', 'ഫ്');
	hash.set('ബ്h', 'ഭ്');
	hash.set('സ്h', 'ഷ്');
	hash.set('ശ്h', 'ഴ്');
	hash.set('ൻg', 'ങ്');
	hash.set('ൻj', 'ഞ്');
	hash.set('ൻh', 'ഞ്');
	hash.set('N', 'ൺ');
	hash.set('n', 'ൻ');
	hash.set('m', 'ം');
	hash.set('r', 'ർ');
	hash.set('l', 'ൽ');
	hash.set('L', 'ൾ');
	hash.set('a', 'അ');
	hash.set('അa', 'ആ');
	hash.set('A', 'ആ');
	hash.set('e', 'എ');
	hash.set('E', 'ഏ');
	hash.set('എe', 'ഈ');
	hash.set('i', 'ഇ');
	hash.set('ഇi', 'ഈ');
	hash.set('ഇe', 'ഈ');
	hash.set('അi', 'ഐ');
	hash.set('I', 'ഐ');
	hash.set('o', 'ഒ');
	hash.set('ഒo', 'ഊ');
	hash.set('O', 'ഓ');
	hash.set('അu', 'ഔ');
	hash.set('ഒu', 'ഔ');
	hash.set('u', 'ഉ');
	hash.set('ഉu', 'ഊ');
	hash.set('U', 'ഊ');
	hash.set('H', 'ഃ');
	hash.set('റ്h', 'ഋ');
	hash.set('ർ^', 'ഋ');
	hash.set('ഋ^', 'ൠ');
	hash.set('ൽ^', 'ഌ');
	hash.set('ഌ^', 'ൡ');
	hash.set('1', '൧');
	hash.set('2', '൨');
	hash.set('3', '൩');
	hash.set('4', '൪');
	hash.set('5', '൫');
	hash.set('6', '൬');
	hash.set('7', '൭');
	hash.set('8', '൮');
	hash.set('9', '൯');
	hash.set('0', '൦');
	hash.set('ൻt', 'ന്റ്');
	hash.set('ന്റ്h', 'ന്ത്');
	hash.set('ൻk', 'ങ്ക്');
	hash.set('ൻn', 'ന്ന്');
	hash.set('ൺN', 'ണ്ണ്');
	hash.set('ൾL', 'ള്ള്');
	hash.set('ൽl', 'ല്ല്');
	hash.set('ംm', 'മ്മ്');
	hash.set('ൻm', 'ന്മ്');
	hash.set('ന്ന്g', 'ങ്ങ്');
	hash.set('ൻd', 'ന്ദ്');
	hash.set('ൺm', 'ണ്മ്');
	hash.set('ൽp', 'ല്പ്');
	hash.set('ംp', 'മ്പ്');
	hash.set('റ്റ്t', 'ട്ട്');
	hash.set('ൻT', 'ണ്ട്');
	hash.set('ൺT', 'ണ്ട്');
	hash.set('്ര്^', 'ൃ');
	hash.set('ൻc', 'ൻ\u200D');
	hash.set('ൻ\u200Dh', 'ഞ്ച്');
	hash.set('ൺD', 'ണ്ഡ്');
	hash.set('B', 'ബ്ബ്');
	hash.set('C', 'ക്ക്\u200D');
	hash.set('F', 'ഫ്');
	hash.set('G', 'ഗ്ഗ്');
	hash.set('J', 'ജ്ജ്');
	hash.set('K', 'ക്ക്');
	hash.set('M', 'മ്മ്');
	hash.set('P', 'പ്പ്');
	hash.set('Q', 'ക്യൂ');
	hash.set('V', 'വ്വ്');
	hash.set('W', 'വ്വ്');
	hash.set('X', 'ക്ഷ്');
	hash.set('Y', 'യ്യ്');
	hash.set('Z', 'ശ്ശ്');
	hash.set('്L', '്ല്');
	hash.set('~', '്\u200C');
	hash.set('്~', '്\u200C');
	hash.set('\u200C~', '\u200C');
	hash.set('ം~', 'മ്');
	hash.set('ക്\u200Dc', 'ക്ക്\u200D');
	hash.set('ക്ക്\u200Dh', 'ച്ച്');
	hash.set('q', 'ക്യൂ');
	hash.set('_', '\u200C');
	const consonantList = [
		'ക',
		'ഖ',
		'ഗ',
		'ഘ',
		'ങ',
		'ച',
		'ഛ',
		'ജ',
		'ഝ',
		'ഞ',
		'ട',
		'ഠ',
		'ഡ',
		'ഢ',
		'ണ',
		'ത',
		'ഥ',
		'ദ',
		'ധ',
		'ന',
		'പ',
		'ഫ',
		'ബ',
		'ഭ',
		'മ',
		'യ',
		'ര',
		'ല',
		'വ',
		'ശ',
		'ഷ',
		'സ',
		'ഹ',
		'ള',
		'ഴ',
		'റ',
		'റ്റ'
	];
	for (const c of consonantList) {
		hash.set(c + 'a', c + 'ാ');
		hash.set(c + 'e', c + 'േ');
		hash.set(c + 'i', c + 'ൈ');
		hash.set(c + 'o', c + 'ോ');
		hash.set(c + 'u', c + 'ൗ');
	}
	const chilluEntries = [
		['ൺ', 'ണ'],
		['ൻ', 'ന'],
		['ം', 'മ'],
		['ർ', 'ര'],
		['ൽ', 'ല'],
		['ൾ', 'ള'],
		['്\u200D', '']
	];
	for (const [chillu, base] of chilluEntries) {
		hash.set(chillu + 'a', base);
		hash.set(chillu + 'e', base + 'െ');
		hash.set(chillu + 'i', base + 'ി');
		hash.set(chillu + 'o', base + 'ൊ');
		hash.set(chillu + 'u', base + 'ു');
		hash.set(chillu + 'A', base + 'ാ');
		hash.set(chillu + 'E', base + 'േ');
		hash.set(chillu + 'I', base + 'ീ');
		hash.set(chillu + 'O', base + 'ോ');
		hash.set(chillu + 'U', base + 'ൂ');
		hash.set(chillu + 'Y', base + 'ൈ');
		hash.set(chillu + 'r', base + '്ര്');
		hash.set(chillu + 'y', base + '്യ്');
		hash.set(chillu + 'v', base + '്വ്');
		hash.set(chillu + 'w', base + '്വ്');
		hash.set(chillu + '~', base + '്\u200C');
	}
	return hash;
}
export class MozhiEngine {
	hash;
	maxKeyLength;
	cyrBuffer;
	constructor() {
		this.hash = buildConversionHash();
		this.maxKeyLength = 0;
		for (const key of this.hash.keys()) {
			if (key.length > this.maxKeyLength) {
				this.maxKeyLength = key.length;
			}
		}
		this.cyrBuffer = '';
	}
	reset() {
		this.cyrBuffer = '';
	}
	processKey(key) {
		const input = this.cyrBuffer + key;
		const result = this.transliterate(input);
		let commonPrefix = 0;
		const minLen = Math.min(this.cyrBuffer.length, result.length);
		for (let i = 0; i < minLen; i++) {
			if (this.cyrBuffer[i] === result[i]) {
				commonPrefix++;
			} else {
				break;
			}
		}
		const deleteBack = this.cyrBuffer.length - commonPrefix;
		const newText = result.slice(commonPrefix);
		this.cyrBuffer = result.slice(Math.max(0, result.length - this.maxKeyLength));
		if (deleteBack === 0 && newText === key) {
			return null;
		}
		return { text: newText, deleteBack };
	}
	transliterate(src) {
		let output = '';
		let pos = 0;
		while (pos < src.length) {
			let matched = false;
			const maxLen = Math.min(this.maxKeyLength, src.length - pos);
			for (let len = maxLen; len > 0; len--) {
				const sub = src.substring(pos, pos + len);
				const mapped = this.hash.get(sub);
				if (mapped !== undefined) {
					output += mapped;
					pos += len;
					matched = true;
					break;
				}
			}
			if (!matched) {
				output += src[pos];
				pos++;
			}
		}
		return output;
	}
}
