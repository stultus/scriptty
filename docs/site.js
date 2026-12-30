import {
	LAYOUTS,
	MozhiEngine,
	fontsReady,
	pageArtSvg,
	setFrontPage,
	surpriseArt,
	svgUrl
} from './scriptty.js';

const WORDS = {
	en: {
		other: 'Other computers',
		all: 'All downloads',
		intelMac: 'Download for Intel Macs',
		send: 'Send the link to my computer',
		copied: 'Link copied',
		note: 'Scriptty runs on Mac, Windows and Linux.',
		version: (v) => `Version ${v}.`,
		page: (title) => `Front page of a script called ${title}`,
		get: {
			macos_arm: 'Download for Mac',
			macos_intel: 'Download for Mac (Intel)',
			windows: 'Download for Windows',
			linux_appimage: 'Download for Linux',
			linux_deb: 'Download for Linux (.deb)'
		}
	},
	ml: {
		other: 'മറ്റു കമ്പ്യൂട്ടറുകൾ',
		all: 'എല്ലാ ഡൗൺലോഡുകളും',
		intelMac: 'Intel Mac-നുള്ളത്',
		send: 'ലിങ്ക് കമ്പ്യൂട്ടറിലേക്ക് അയയ്ക്കുക',
		copied: 'ലിങ്ക് പകർത്തി',
		note: 'Mac, Windows, Linux കമ്പ്യൂട്ടറുകളിൽ Scriptty പ്രവർത്തിക്കും.',
		version: (v) => `പതിപ്പ് ${v}.`,
		page: (title) => `${title} എന്ന തിരക്കഥയുടെ മുഖപേജ്`,
		get: {
			macos_arm: 'Mac-ൽ ഡൗൺലോഡ് ചെയ്യുക',
			macos_intel: 'Mac-ൽ ഡൗൺലോഡ് ചെയ്യുക (Intel)',
			windows: 'Windows-ൽ ഡൗൺലോഡ് ചെയ്യുക',
			linux_appimage: 'Linux-ൽ ഡൗൺലോഡ് ചെയ്യുക',
			linux_deb: 'Linux-ൽ ഡൗൺലോഡ് ചെയ്യുക (.deb)'
		}
	}
}[document.documentElement.lang === 'ml' ? 'ml' : 'en'];

const track = (name, details) => window.gtag?.('event', name, details);

/* ── Downloads ──────────────────────────────────────────────
   downloads.json is rewritten by the release workflow, so the page always
   offers the newest installers. Without it, the plain link in the HTML still
   leads to the latest release on GitHub. */
const PLATFORMS = {
	macos_arm: 'Mac with Apple silicon',
	macos_intel: 'Mac with Intel',
	windows: 'Windows',
	linux_appimage: 'Linux (AppImage)',
	linux_deb: 'Linux (.deb)'
};
let version = '';

async function detectPlatform() {
	const uaData = navigator.userAgentData;
	const ua = navigator.userAgent.toLowerCase();
	// iPads call themselves Macs, but have a touch screen.
	if (/iphone|ipad|android/.test(ua) || (/mac/.test(ua) && navigator.maxTouchPoints > 1)) {
		return 'phone';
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

/** A phone cannot run Scriptty, so it offers to pass the link on instead. */
function sendButton() {
	const button = document.createElement('button');
	button.type = 'button';
	button.className = 'btn';
	button.textContent = WORDS.send;
	button.addEventListener('click', async () => {
		const url = document.querySelector('link[rel=canonical]').href;
		const method = navigator.share ? 'share' : 'copy';
		try {
			if (navigator.share) await navigator.share({ title: 'Scriptty', url });
			else {
				await navigator.clipboard.writeText(url);
				button.textContent = WORDS.copied;
			}
			track('share', { method, content_type: 'app', item_id: 'scriptty' });
		} catch {
			/* Closed without sending */
		}
	});
	return button;
}

async function showDownloads() {
	const res = await fetch(new URL('downloads.json', import.meta.url));
	if (!res.ok) throw new Error(`downloads.json: ${res.status}`);
	const { version: latest, release_url, assets } = await res.json();
	const detected = await detectPlatform();
	const mine = detected === 'macos_unknown' ? 'macos_arm' : detected;
	const known = mine in PLATFORMS;
	version = latest;

	const label = document.getElementById('version-label');
	if (label) label.textContent = WORDS.version(version);
	const news = document.querySelector('[data-release-link]');
	if (news) news.href = release_url;

	for (const box of document.querySelectorAll('[data-downloads]')) {
		const menu = document.createElement('details');
		const summary = document.createElement('summary');
		const list = document.createElement('ul');
		summary.textContent = known ? WORDS.other : WORDS.all;
		for (const [key, name] of Object.entries(PLATFORMS)) {
			if (key === mine) continue;
			const item = document.createElement('li');
			item.append(link(key, name, assets[key] || release_url));
			list.append(item);
		}
		menu.append(summary, list);
		if (known) {
			box.replaceChildren(link(mine, WORDS.get[mine], assets[mine] || release_url, 'btn'));
			if (detected === 'macos_unknown') {
				box.append(link('macos_intel', WORDS.intelMac, assets.macos_intel || release_url));
			}
		} else if (detected === 'phone') {
			box.replaceChildren(sendButton());
		}
		box.append(menu);
		if (detected === 'phone') {
			const note = document.createElement('span');
			note.className = 'small';
			note.textContent = WORDS.note;
			box.append(note);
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

// The pages name the Mac's keys
if (!/mac|iphone|ipad/i.test(navigator.userAgent)) {
	for (const key of document.querySelectorAll('kbd')) {
		if (key.textContent === 'Cmd') key.textContent = 'Ctrl';
	}
}

/* ── Download clicks (GA4) ──────────────────────────────────
   Every installer link carries data-download-platform. The event name and its
   platform, url and version fields match every earlier version of this site,
   so the reports stay in one piece. */
document.addEventListener('click', (e) => {
	closeMenus(e.target.closest('.get details'));
	const a = e.target.closest('a[data-download-platform]');
	if (a) track('download', { platform: a.dataset.downloadPlatform, url: a.href, version });
});

/* ── The app's own Mozhi typing, in any text box ──────────── */
function mozhiBox(box, lang) {
	const engine = new MozhiEngine();
	let malayalam = true;

	function insert(text, deleteBack = 0) {
		const start = Math.max(0, box.selectionStart - deleteBack);
		const room = box.maxLength - (box.value.length - (box.selectionEnd - start));
		if (text.length > room) return;
		box.setRangeText(text, start, box.selectionEnd, 'end');
	}
	function type(key) {
		const out = /\s/.test(key) ? null : engine.processKey(key);
		if (/\s/.test(key)) engine.reset();
		if (out) insert(out.text, out.deleteBack);
		else insert(key);
		box.dispatchEvent(new Event('typed'));
	}
	function setMalayalam(on) {
		malayalam = on;
		engine.reset();
		lang.textContent = on ? 'മലയാളം' : 'English';
		lang.setAttribute('aria-pressed', String(on));
	}

	box.addEventListener('beforeinput', (e) => {
		if (malayalam && !e.isComposing && e.inputType === 'insertText' && e.data?.length === 1) {
			e.preventDefault();
			type(e.data);
		} else if (!e.isComposing) {
			engine.reset();
		}
	});
	box.addEventListener('input', () => box.dispatchEvent(new Event('typed')));
	// Phone keyboards deliver a whole word at a time.
	box.addEventListener('compositionend', (e) => {
		if (!malayalam || !/^[\x21-\x7e]+$/.test(e.data)) return;
		engine.reset();
		const word = e.data;
		setTimeout(() => {
			const end = box.selectionStart;
			if (box.value.slice(end - word.length, end) !== word) return;
			insert('', word.length);
			for (const key of word) type(key);
			engine.reset();
		});
	});
	for (const event of ['pointerdown', 'blur']) box.addEventListener(event, () => engine.reset());
	box.addEventListener('keydown', (e) => {
		if (e.ctrlKey && e.code === 'Space') {
			e.preventDefault();
			setMalayalam(!malayalam);
		} else if (/^(Arrow|Home|End)/.test(e.key)) {
			engine.reset();
		}
	});
	lang.addEventListener('click', () => {
		setMalayalam(!malayalam);
		box.focus();
	});
	return { type, setMalayalam };
}

/* ── The front page in the opening ──────────────────────────
   Drawn by the app's own code. The opening takes its colours from the page. */
const maker = document.getElementById('maker');
if (maker) {
	// Behind the page, a little away from its own colour so that it stands out
	const FIELDS = {
		night: ['#0b1744', '#ffffff', '#ffc940', '#0f1b47'],
		monsoon: ['#08322b', '#e6f4ea', '#f6b73c', '#08322b'],
		laterite: ['#7d2413', '#ffeedd', '#ffc56b', '#4a1206'],
		turmeric: ['#ffd566', '#33200a', '#b32616', '#ffffff'],
		dusk: ['#331b4c', '#fbe7ee', '#ff8a5c', '#331b4c'],
		morning: ['#e8eefb', '#0b1d5b', '#0b1d5b', '#ffffff']
	};
	// The scenes of the script in the pictures below: how long, and in what light
	const SCENES = [
		[0.72, 'night'],
		[0.37, 'night'],
		[0.26, 'night'],
		[0.41, 'night'],
		[0.12, 'dawn'],
		[0.37, 'day'],
		[0.15, 'day'],
		[0.38, 'dusk'],
		[0.12, 'night'],
		[0.15, 'night']
	].map(([pages, light]) => ({ pages, light }));
	const TITLES = ['അവസാന ബസ്', 'Monsoon Road', 'രണ്ടാം ചായ', 'The Long Ferry', 'ഇടവഴി'];

	const page = document.getElementById('page');
	const ribbon = document.getElementById('ribbon');
	const field = document.querySelector('.field');
	const name = document.getElementById('name');
	const theme = document.querySelector('meta[name=theme-color]');
	let art = { layout: 'poster', design: 'shapes', color: 'morning', seed: 37 };
	let turn = 0;
	let used = false;

	function draw() {
		const typed = name.value.trim();
		const title = typed || TITLES[turn % TITLES.length];
		const front = setFrontPage(
			{
				title,
				tagline: '',
				author: page.dataset.author,
				director: '',
				contact: '',
				draft_number: 1,
				draft_date: '',
				registration_number: '',
				footnote: ''
			},
			'Manjari',
			art,
			SCENES
		);
		const svg = (tag, set) => {
			const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
			for (const [key, value] of Object.entries(set)) el.setAttribute(key, value);
			return el;
		};
		page.setAttribute('aria-label', WORDS.page(title));
		page.replaceChildren(
			svg('image', { href: svgUrl(front.art), width: 595, height: 842 }),
			...front.lines.map((line) => {
				const text = svg('text', {
					x: line.x,
					y: line.y,
					'font-size': line.size,
					'font-weight': line.bold ? 700 : 400,
					fill: line.color
				});
				text.textContent = line.text;
				return text;
			})
		);
	}
	function paint() {
		const [ground, line, spot, onSpot] = FIELDS[art.color];
		field.style.setProperty('--field', ground);
		field.style.setProperty('--line', line);
		field.style.setProperty('--spot', spot);
		field.style.setProperty('--on-spot', onSpot);
		theme.content = ground;
		const strip = pageArtSvg({ ...art, layout: 'words' }, { top: 100, bottom: 200 }, SCENES);
		ribbon.innerHTML = strip
			.replace(/width='595' height='842' viewBox='[^']*'/, "viewBox='0 100 595 100'")
			.replace('<svg', "<svg preserveAspectRatio='none' aria-hidden='true'");
	}
	function tried() {
		if (!used) track('front_page_try', { method: name.value ? 'title' : 'surprise' });
		used = true;
	}
	const ready = fontsReady('Manjari');

	mozhiBox(name, document.getElementById('name-lang'));
	name.addEventListener('typed', () => {
		tried();
		ready.then(draw);
	});
	maker.addEventListener('submit', (e) => {
		e.preventDefault();
		turn++;
		tried();
		const next = LAYOUTS[(LAYOUTS.findIndex((l) => l.id === art.layout) + 1) % LAYOUTS.length];
		art = { ...surpriseArt(art), layout: next.id };
		paint();
		ready.then(draw);
	});
}

/* ── Try typing a line of dialogue ────────────────────────── */
const say = document.getElementById('say');
if (say) {
	const box = mozhiBox(say, document.getElementById('say-lang'));
	let typing = 0;
	let used = false;
	const tried = (method) => {
		if (!used) track('typing_try', { method });
		used = true;
	};
	say.addEventListener('beforeinput', () => {
		clearInterval(typing);
		tried('typed');
	});
	for (const button of document.querySelectorAll('[data-line]')) {
		button.addEventListener('click', () => {
			clearInterval(typing);
			tried('example');
			box.setMalayalam(true);
			say.value = '';
			const keys = [...button.dataset.line];
			if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
				keys.forEach(box.type);
				return;
			}
			typing = setInterval(() => {
				if (keys.length) box.type(keys.shift());
				else clearInterval(typing);
			}, 110);
		});
	}
}
