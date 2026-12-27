import { MozhiEngine } from './mozhi.js';

/* ── Downloads ──────────────────────────────────────────────
   downloads.json is rewritten by the release workflow, so the page always
   offers the newest installers. Without it, the plain link in the HTML still
   leads to the latest release on GitHub. */
const PLATFORMS = {
	macos_arm: ['Download for Mac', 'Mac with Apple silicon'],
	macos_intel: ['Download for Mac (Intel)', 'Mac with Intel'],
	windows: ['Download for Windows', 'Windows'],
	linux_appimage: ['Download for Linux', 'Linux (AppImage)'],
	linux_deb: ['Download for Linux (.deb)', 'Linux (.deb)']
};

async function detectPlatform() {
	const uaData = navigator.userAgentData;
	const ua = navigator.userAgent.toLowerCase();
	// iPads call themselves Macs, but have a touch screen.
	if (/iphone|ipad|android/.test(ua) || (/mac/.test(ua) && navigator.maxTouchPoints > 1)) {
		return null;
	}
	if (ua.includes('mac')) {
		try {
			const info = await uaData?.getHighEntropyValues?.(['architecture']);
			if (info?.architecture === 'x86') return 'macos_intel';
			if (info?.architecture) return 'macos_arm';
		} catch {
			/* Not available */
		}
		// Safari and Firefox don't say which chip a Mac has.
		return 'macos_unknown';
	}
	if (ua.includes('windows')) return 'windows';
	if (ua.includes('linux')) return 'linux_appimage';
	return null;
}

function link(key, text, url, className) {
	const a = document.createElement('a');
	a.href = url;
	a.textContent = text;
	a.rel = 'noopener';
	a.dataset.downloadPlatform = key;
	if (className) a.className = className;
	return a;
}

async function showDownloads() {
	const res = await fetch('downloads.json');
	if (!res.ok) throw new Error(`downloads.json: ${res.status}`);
	const { version, release_url, assets } = await res.json();
	const detected = await detectPlatform();
	const unsureMac = detected === 'macos_unknown';
	const mine = unsureMac ? 'macos_arm' : detected;

	document.getElementById('version-label').textContent = `Version ${version}.`;
	document.querySelector('[data-release-link]').href = release_url;

	for (const box of document.querySelectorAll('[data-downloads]')) {
		const menu = document.createElement('details');
		const summary = document.createElement('summary');
		const list = document.createElement('ul');
		summary.textContent = mine ? 'Other computers' : 'Choose your computer';
		for (const [key, [, name]] of Object.entries(PLATFORMS)) {
			if (key === mine) continue;
			const item = document.createElement('li');
			item.append(link(key, name, assets[key] || release_url));
			list.append(item);
		}
		menu.append(summary, list);
		if (mine) {
			box.replaceChildren(link(mine, PLATFORMS[mine][0], assets[mine] || release_url, 'btn'), menu);
			if (unsureMac) {
				const intel = link(
					'macos_intel',
					'Download for Intel Macs',
					assets.macos_intel || release_url
				);
				menu.before(intel);
			}
		} else {
			summary.className = 'btn';
			const note = document.createElement('span');
			note.textContent = 'For Mac, Windows and Linux';
			box.replaceChildren(menu, note);
		}
	}
}
showDownloads().catch((err) => console.error(err));

// Close an open download menu on Escape or a click elsewhere.
function closeMenus(except) {
	for (const menu of document.querySelectorAll('.get details[open]')) {
		if (menu !== except) menu.open = false;
	}
}
document.addEventListener('keydown', (e) => {
	if (e.key !== 'Escape') return;
	const menu = document.querySelector('.get details[open]');
	if (!menu) return;
	menu.open = false;
	menu.querySelector('summary').focus();
});

/* ── Download click tracking (GA4) ──────────────────────────
   Every installer link carries data-download-platform. The event name and its
   platform, url and version fields match earlier versions of this site. */
document.addEventListener('click', (e) => {
	closeMenus(e.target.closest('.get details'));
	const a = e.target.closest('a[data-download-platform]');
	if (!a || typeof window.gtag !== 'function') return;
	window.gtag('event', 'download', {
		platform: a.dataset.downloadPlatform,
		url: a.href,
		version: document.getElementById('version-label').textContent.replace(/[^\d.]|\.$/g, '')
	});
});

/* ── Try it: the app's own Mozhi typing ───────────────────── */
const engine = new MozhiEngine();
const say = document.getElementById('say');
const lang = document.getElementById('lang');
let malayalam = true;
let typing = 0;

function insert(text, deleteBack = 0) {
	const start = Math.max(0, say.selectionStart - deleteBack);
	const room = say.maxLength - (say.value.length - (say.selectionEnd - start));
	if (text.length > room) return;
	say.setRangeText(text, start, say.selectionEnd, 'end');
}
function typeKey(key) {
	const out = /\s/.test(key) ? null : engine.processKey(key);
	if (/\s/.test(key)) engine.reset();
	if (out) insert(out.text, out.deleteBack);
	else insert(key);
}
function setMalayalam(on) {
	malayalam = on;
	engine.reset();
	lang.textContent = on ? 'Typing in Malayalam' : 'Typing in English';
	lang.setAttribute('aria-pressed', String(on));
}

say.addEventListener('beforeinput', (e) => {
	clearInterval(typing);
	if (malayalam && !e.isComposing && e.inputType === 'insertText' && e.data?.length === 1) {
		e.preventDefault();
		typeKey(e.data);
	} else if (!e.isComposing) {
		engine.reset();
	}
});
// Phone keyboards deliver a whole word at a time.
say.addEventListener('compositionend', (e) => {
	if (!malayalam || !/^[\x21-\x7e]+$/.test(e.data)) return;
	engine.reset();
	const word = e.data;
	setTimeout(() => {
		const end = say.selectionStart;
		if (say.value.slice(end - word.length, end) !== word) return;
		insert('', word.length);
		for (const key of word) typeKey(key);
		engine.reset();
	});
});
for (const type of ['pointerdown', 'blur']) say.addEventListener(type, () => engine.reset());
say.addEventListener('keydown', (e) => {
	if (e.ctrlKey && e.code === 'Space') {
		e.preventDefault();
		setMalayalam(!malayalam);
	} else if (/^(Arrow|Home|End)/.test(e.key)) {
		engine.reset();
	}
});
lang.addEventListener('click', () => {
	setMalayalam(!malayalam);
	say.focus();
});

for (const button of document.querySelectorAll('[data-line]')) {
	button.addEventListener('click', () => {
		clearInterval(typing);
		setMalayalam(true);
		say.value = '';
		const keys = [...button.dataset.line];
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			keys.forEach(typeKey);
			return;
		}
		typing = setInterval(() => {
			if (keys.length) typeKey(keys.shift());
			else clearInterval(typing);
		}, 110);
	});
}
