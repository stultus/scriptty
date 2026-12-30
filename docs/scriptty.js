// src/lib/editor/input/mozhi.ts
function e() {
	let e = /* @__PURE__ */ new Map();
	e.set("്a", ""), e.set("്e", "െ"), e.set("്i", "ി"), e.set("്o", "ൊ"), e.set("്u", "ു"), e.set("്A", "ാ"), e.set("്E", "േ"), e.set("്I", "ീ"), e.set("്O", "ോ"), e.set("്U", "ൂ"), e.set("്Y", "ൈ"), e.set("െe", "ീ"), e.set("ൊo", "ൂ"), e.set("ിi", "ീ"), e.set("ിe", "ീ"), e.set("ുu", "ൂ"), e.set("ുo", "ൂ"), e.set("്r", "്ര്"), e.set("k", "ക്"), e.set("g", "ഗ്"), e.set("j", "ജ്"), e.set("T", "ട്"), e.set("D", "ഡ്"), e.set("d", "ദ്"), e.set("p", "പ്"), e.set("f", "ഫ്"), e.set("b", "ബ്"), e.set("y", "യ്"), e.set("v", "വ്"), e.set("w", "വ്"), e.set("z", "ശ്"), e.set("S", "ശ്"), e.set("s", "സ്"), e.set("h", "ഹ്"), e.set("x", "ക്ഷ്"), e.set("R", "റ്"), e.set("t", "റ്റ്"), e.set("c", "ക്‍"), e.set("ക്h", "ഖ്"), e.set("ഗ്h", "ഘ്"), e.set("ക്‍h", "ച്"), e.set("ച്h", "ഛ്"), e.set("ജ്h", "ഝ്"), e.set("ട്h", "ഠ്"), e.set("ഡ്h", "ഢ്"), e.set("റ്റ്h", "ത്"), e.set("ത്h", "ഥ്"), e.set("ദ്h", "ധ്"), e.set("പ്h", "ഫ്"), e.set("ബ്h", "ഭ്"), e.set("സ്h", "ഷ്"), e.set("ശ്h", "ഴ്"), e.set("ൻg", "ങ്"), e.set("ൻj", "ഞ്"), e.set("ൻh", "ഞ്"), e.set("N", "ൺ"), e.set("n", "ൻ"), e.set("m", "ം"), e.set("r", "ർ"), e.set("l", "ൽ"), e.set("L", "ൾ"), e.set("a", "അ"), e.set("അa", "ആ"), e.set("A", "ആ"), e.set("e", "എ"), e.set("E", "ഏ"), e.set("എe", "ഈ"), e.set("i", "ഇ"), e.set("ഇi", "ഈ"), e.set("ഇe", "ഈ"), e.set("അi", "ഐ"), e.set("I", "ഐ"), e.set("o", "ഒ"), e.set("ഒo", "ഊ"), e.set("O", "ഓ"), e.set("അu", "ഔ"), e.set("ഒu", "ഔ"), e.set("u", "ഉ"), e.set("ഉu", "ഊ"), e.set("U", "ഊ"), e.set("H", "ഃ"), e.set("റ്h", "ഋ"), e.set("ർ^", "ഋ"), e.set("ഋ^", "ൠ"), e.set("ൽ^", "ഌ"), e.set("ഌ^", "ൡ"), e.set("1", "൧"), e.set("2", "൨"), e.set("3", "൩"), e.set("4", "൪"), e.set("5", "൫"), e.set("6", "൬"), e.set("7", "൭"), e.set("8", "൮"), e.set("9", "൯"), e.set("0", "൦"), e.set("ൻt", "ന്റ്"), e.set("ന്റ്h", "ന്ത്"), e.set("ൻk", "ങ്ക്"), e.set("ൻn", "ന്ന്"), e.set("ൺN", "ണ്ണ്"), e.set("ൾL", "ള്ള്"), e.set("ൽl", "ല്ല്"), e.set("ംm", "മ്മ്"), e.set("ൻm", "ന്മ്"), e.set("ന്ന്g", "ങ്ങ്"), e.set("ൻd", "ന്ദ്"), e.set("ൺm", "ണ്മ്"), e.set("ൽp", "ല്പ്"), e.set("ംp", "മ്പ്"), e.set("റ്റ്t", "ട്ട്"), e.set("ൻT", "ണ്ട്"), e.set("ൺT", "ണ്ട്"), e.set("്ര്^", "ൃ"), e.set("ൻc", "ൻ‍"), e.set("ൻ‍h", "ഞ്ച്"), e.set("ൺD", "ണ്ഡ്"), e.set("B", "ബ്ബ്"), e.set("C", "ക്ക്‍"), e.set("F", "ഫ്"), e.set("G", "ഗ്ഗ്"), e.set("J", "ജ്ജ്"), e.set("K", "ക്ക്"), e.set("M", "മ്മ്"), e.set("P", "പ്പ്"), e.set("Q", "ക്യൂ"), e.set("V", "വ്വ്"), e.set("W", "വ്വ്"), e.set("X", "ക്ഷ്"), e.set("Y", "യ്യ്"), e.set("Z", "ശ്ശ്"), e.set("്L", "്ല്"), e.set("~", "്‌"), e.set("്~", "്‌"), e.set("‌~", "‌"), e.set("ം~", "മ്"), e.set("ക്‍c", "ക്ക്‍"), e.set("ക്ക്‍h", "ച്ച്"), e.set("q", "ക്യൂ"), e.set("_", "‌");
	for (let t of /* @__PURE__ */ "ക.ഖ.ഗ.ഘ.ങ.ച.ഛ.ജ.ഝ.ഞ.ട.ഠ.ഡ.ഢ.ണ.ത.ഥ.ദ.ധ.ന.പ.ഫ.ബ.ഭ.മ.യ.ര.ല.വ.ശ.ഷ.സ.ഹ.ള.ഴ.റ.റ്റ".split(".")) e.set(t + "a", t + "ാ"), e.set(t + "e", t + "േ"), e.set(t + "i", t + "ൈ"), e.set(t + "o", t + "ോ"), e.set(t + "u", t + "ൗ");
	for (let [t, n] of [
		["ൺ", "ണ"],
		["ൻ", "ന"],
		["ം", "മ"],
		["ർ", "ര"],
		["ൽ", "ല"],
		["ൾ", "ള"],
		["്‍", ""]
	]) e.set(t + "a", n), e.set(t + "e", n + "െ"), e.set(t + "i", n + "ി"), e.set(t + "o", n + "ൊ"), e.set(t + "u", n + "ു"), e.set(t + "A", n + "ാ"), e.set(t + "E", n + "േ"), e.set(t + "I", n + "ീ"), e.set(t + "O", n + "ോ"), e.set(t + "U", n + "ൂ"), e.set(t + "Y", n + "ൈ"), e.set(t + "r", n + "്ര്"), e.set(t + "y", n + "്യ്"), e.set(t + "v", n + "്വ്"), e.set(t + "w", n + "്വ്"), e.set(t + "~", n + "്‌");
	return e;
}
var t = class {
	hash;
	maxKeyLength;
	cyrBuffer;
	constructor() {
		this.hash = e(), this.maxKeyLength = 0;
		for (let e of this.hash.keys()) e.length > this.maxKeyLength && (this.maxKeyLength = e.length);
		this.cyrBuffer = "";
	}
	reset() {
		this.cyrBuffer = "";
	}
	processKey(e) {
		let t = this.cyrBuffer + e, n = this.transliterate(t), r = 0, i = Math.min(this.cyrBuffer.length, n.length);
		for (let e = 0; e < i && this.cyrBuffer[e] === n[e]; e++) r++;
		let a = this.cyrBuffer.length - r, o = n.slice(r);
		return this.cyrBuffer = n.slice(Math.max(0, n.length - this.maxKeyLength)), a === 0 && o === e ? null : {
			text: o,
			deleteBack: a
		};
	}
	transliterate(e) {
		let t = "", n = 0;
		for (; n < e.length;) {
			let r = !1, i = Math.min(this.maxKeyLength, e.length - n);
			for (let a = i; a > 0; a--) {
				let i = e.substring(n, n + a), o = this.hash.get(i);
				if (o !== void 0) {
					t += o, n += a, r = !0;
					break;
				}
			}
			r || (t += e[n], n++);
		}
		return t;
	}
}, n = [
	{
		id: "poster",
		name: "Poster"
	},
	{
		id: "cover",
		name: "Cover"
	},
	{
		id: "words",
		name: "Words"
	}
], r = [
	{
		id: "none",
		name: "None"
	},
	{
		id: "hills",
		name: "Hills"
	},
	{
		id: "water",
		name: "Water"
	},
	{
		id: "rain",
		name: "Rain"
	},
	{
		id: "kolam",
		name: "Kolam"
	},
	{
		id: "light",
		name: "Light"
	},
	{
		id: "threads",
		name: "Threads"
	},
	{
		id: "shapes",
		name: "Shapes"
	}
], i = [
	{
		id: "night",
		name: "Night",
		ground: "#0b1d5b",
		line: "#ffffff",
		spot: "#ffc940"
	},
	{
		id: "monsoon",
		name: "Monsoon",
		ground: "#0d4a40",
		line: "#e6f4ea",
		spot: "#f6b73c"
	},
	{
		id: "laterite",
		name: "Laterite",
		ground: "#b33d27",
		line: "#ffeedd",
		spot: "#ffc56b"
	},
	{
		id: "turmeric",
		name: "Turmeric",
		ground: "#f5b81f",
		line: "#33200a",
		spot: "#c22f1d"
	},
	{
		id: "dusk",
		name: "Dusk",
		ground: "#4a2b69",
		line: "#fbe7ee",
		spot: "#ff8a5c"
	},
	{
		id: "morning",
		name: "Morning",
		ground: "#cfe0ff",
		line: "#0b1d5b",
		spot: "#f2603c"
	},
	{
		id: "ink",
		name: "Black and white",
		ground: "#ffffff",
		line: "#16181d",
		spot: "#16181d"
	}
];
function a(e) {
	let t = e | 0;
	return () => {
		t = t + 0x6d2b79f5 | 0;
		let e = Math.imul(t ^ t >>> 15, 1 | t);
		return (((e = e + Math.imul(e ^ e >>> 7, 61 | e) ^ e) ^ e >>> 14) >>> 0) / 4294967296;
	};
}
var o = (e) => String(Math.round(e * 10) / 10), s = (e, t, n) => `<path d='${e}' fill='none' stroke='${t}' stroke-width='${n}' stroke-linecap='round'/>`, c = (e, t, n, r) => `<circle cx='${o(e)}' cy='${o(t)}' r='${o(n)}' fill='${r}'/>`, l = {
	none: () => "",
	hills(e, { ground: t, line: n, spot: r }) {
		let i = Array.from({ length: 6 }, () => ({
			x: e() * 595,
			wide: 40 + e() * 95,
			high: .35 + e() * .65
		})), a = (e) => i.reduce((t, n) => t + n.high * Math.exp(-(((e - n.x) / n.wide) ** 2)), 0), l = Array.from({ length: 100 }, (e, t) => t * 6), u = (150 + e() * 50) / Math.max(...l.map(a)), d = l.slice(20, 80).reduce((e, t) => a(t) < a(e) ? t : e), f = 44 + e() * 26, p = c(d, Math.max(f + 34, 236 - a(d) * u - f * (.1 + e())), f, r);
		for (let r = 0; r < 22; r++) {
			let i = 236 + r * 9.6, c = r === 0 ? 0 : (e() - .5) * 54, l = (1 - r / 24) ** 1.15, d = "";
			for (let e = -5; e <= 600; e += 7) {
				let t = i - a(e - c) * u * l + Math.sin(e / 19 + r * 2) * 1.6;
				d += `${d ? "L" : "M"}${e} ${o(t)}`;
			}
			p += `<path d='${d}V449H-5Z' fill='${t}'/>` + s(d, n, 1.1);
		}
		return p;
	},
	water(e, { line: t, spot: n }) {
		let r = 190 + e() * 215, i = 92 + e() * 36, a = 232 + e() * 24, c = `<path d='M${o(r - i)} ${o(a)}A${o(i)} ${o(i)} 0 0 1 ${o(r + i)} ${o(a)}Z' fill='${n}'/>`, l = (440 - a) / 16;
		for (let u = 1; u <= 15; u++) {
			let d = a + u * l, f = i * (1.06 - u * .05) * (.55 + e() * .6), p = (e() - .5) * 34;
			c += s(`M${o(r - f + p)} ${o(d)}H${o(r + f + p)}`, n, 6.4 - u * .2);
			let m = -30 + e() * 50;
			for (; m < 595;) {
				let n = 20 + e() * 90;
				Math.abs(m + n / 2 - r) > f + n / 2 + 22 && (c += s(`M${o(m)} ${o(d)}h${o(n)}`, t, 1.1)), m += n + 24 + e() * 90;
			}
		}
		return c + s(`M0 ${o(a)}H${o(r - i - 18)}M${o(r + i + 18)} ${o(a)}H595`, t, 1.1);
	},
	rain(e, { line: t, spot: n }) {
		let r = (e() > .5 ? 1 : -1) * (.14 + e() * .26), i = 90 + e() * 415, a = "";
		for (let c = 0; c < 430; c++) {
			let c = e() * 775 - 90, l = e() ** 1.25 * 370 - 40, u = 16 + e() * 62, d = Math.abs(c - i - r * (200 - l)) < 46 && e() > .35;
			a += s(`M${o(c)} ${o(l)}l${o(-r * u)} ${o(u)}`, d ? n : t, e() > .88 ? 2.8 : 1);
		}
		for (let r = 0; r < 13; r++) {
			let s = 20 + (r + e() * .9) * 555 / 13, c = 392 + e() * 34, l = 13 + e() * 24;
			for (let r of e() > .4 ? [1, .5] : [1]) a += `<ellipse cx='${o(s)}' cy='${o(c)}' rx='${o(l * r)}' ry='${o(l * r * .24)}' fill='none' stroke='${Math.abs(s - i) < 60 ? n : t}' stroke-width='1.1'/>`;
		}
		return a;
	},
	kolam(e, { line: t, spot: n }) {
		let r = 59.5, i = r / 2, a = .34 + e() * .32, l = Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => e() > a)), u = "", d = (e, t, n, r, a) => {
			u += `M${o(e)} ${o(t)}A${o(i)} ${o(i)} 0 0 ${a} ${o(n)} ${o(r)}`;
		}, f = "";
		for (let e = 0; e < 8; e++) {
			for (let t = 0; t < 10; t++) {
				let a = t >= 5, o = e >= 4, s = l[o ? 7 - e : e][a ? 9 - t : t], u = t * r, p = -18 + e * r;
				s === (a !== o) ? (d(u + i, p, u + r, p + i, 0), d(u, p + i, u + i, p + r, 1)) : (d(u + i, p, u, p + i, 1), d(u + r, p + i, u + i, p + r, 0)), e > 0 && (f += c(u, p, 5, n));
			}
			e > 0 && (f += c(595, -18 + e * r, 5, n));
		}
		return s(u, t, 3.4) + f;
	},
	light(e, { line: t, spot: n }) {
		let r = e() > .5, i = r ? 74 : 521, a = 262 + e() * 90, l = .5 + e() * .18, u = -.2 - e() * .2, d = r ? 1 : -1, f = "";
		for (let r = 0; r < 74; r++) {
			let c = u + (r / 73 - .5) * 2 * l, p = 46 + e() ** 3 * 330, m = Math.cos(c) * d, h = Math.sin(c), g = e();
			f += s(`M${o(i + m * p)} ${o(a + h * p)}L${o(i + m * 720)} ${o(a + h * 720)}`, g > .93 ? n : t, g > .84 ? 4.2 : 1.1);
		}
		return f + c(i, a, 17, n) + `<circle cx='${i}' cy='${o(a)}' r='29' fill='none' stroke='${t}' stroke-width='1.6'/>`;
	},
	threads(e, { line: t, spot: n }) {
		let r = [
			0,
			1,
			2,
			3,
			4
		], i = r.map(() => 70 + e() * 300), a = e() > .5 ? 1 : -1, c = i.map((t) => {
			e() > .45 && (a = -a);
			let n = 110 + e() * 150;
			return t + n * a > 400 || t + n * a < 40 ? t - n * a : t + n * a;
		}), l = 635 / (r.length - 1), u = 6 + Math.floor(e() * 46), d = "", f = "";
		for (let e = 0; e < 58; e++) {
			let a = e / 57, p = r.map((e) => i[e] + (c[e] - i[e]) * a), m = `M-20 ${o(p[0])}`;
			for (let e = 1; e < r.length; e++) {
				let t = -20 + (e - 1) * l;
				m += `C${o(t + l / 2)} ${o(p[e - 1])} ${o(t + l / 2)} ${o(p[e])} ${o(t + l)} ${o(p[e])}`;
			}
			e === u ? f = s(m, n, 4) : d += s(m, t, 1);
		}
		return d + f;
	},
	shapes(e, { ground: t, line: n, spot: r }) {
		let i = "", a = Math.floor(e() * 5) + 5 * (1 + Math.floor(e() * 2));
		for (let l = 0; l < 20; l++) {
			let u = l % 5 * 119, d = -36 + Math.floor(l / 5) * 119, f = `${o(u + 59.5)} ${o(d + 59.5)}`, p = `transform='rotate(${Math.floor(e() * 4) * 90} ${f})'`, m = Math.floor(e() * 7), h = o(119), g = o(59.5);
			if (l === a) i += c(u + 59.5, d + 59.5, 59.5, r);
			else if (m === 0) i += `<path ${p} d='M${o(u)} ${o(d)}h${h}a${h} ${h} 0 0 1 -${h} ${h}z' fill='${n}'/>`;
			else if (m === 1) i += `<path ${p} d='M${o(u)} ${o(d)}a${g} ${g} 0 0 0 ${h} 0z' fill='${n}'/>`;
			else if (m === 2) {
				let e = "";
				for (let t = 1; t <= 8; t++) e += `M${o(u + (t - .5) * (119 / 8))} ${o(d)}v${h}`;
				i += `<g ${p}>${s(e, n, 2).replace("round", "butt")}</g>`;
			} else if (m === 3) {
				let e = "";
				for (let t = 1; t <= 5; t++) {
					let n = o(119 * t / 5 - 1);
					e += `M${o(u + Number(n))} ${o(d)}A${n} ${n} 0 0 1 ${o(u)} ${o(d + Number(n))}`;
				}
				i += `<g ${p}>${s(e, n, 2)}</g>`;
			} else m === 4 ? i += c(u + 59.5, d + 59.5, 59.5, n) + c(u + 59.5, d + 59.5, 23.8, t) : m === 5 && (i += `<path ${p} d='M${o(u)} ${o(d)}h${h}l-${h} ${h}z' fill='${n}'/>`);
		}
		return i;
	}
};
function u(e, t, n) {
	let r = (e, t) => parseInt(e.slice(1 + t * 2, 3 + t * 2), 16);
	return "#" + [
		0,
		1,
		2
	].map((i) => Math.round(r(e, i) * (1 - n) + r(t, i) * n)).map((e) => e.toString(16).padStart(2, "0")).join("");
}
function d(e, t, n, r, i) {
	let a = t.id === "morning" || t.id === "turmeric" ? t.line : t.ground, s = n ? {
		night: u(t.ground, t.line, .24),
		dusk: u(t.ground, t.line, .48),
		dawn: u(t.spot, t.line, .5),
		day: t.spot,
		none: u(t.ground, t.line, .72)
	} : t.id === "ink" ? {
		night: "#16181d",
		dusk: "#6d7280",
		dawn: "#a9adb8",
		day: "#d9dbe1",
		none: "#c3c6cf"
	} : {
		night: a,
		dusk: u(a, "#ffffff", .42),
		dawn: u(t.spot, "#ffffff", .45),
		day: t.spot,
		none: u(a, "#ffffff", .72)
	}, c = Math.min(2, 200 / Math.max(1, e.length)), l = (e) => Math.max(e.pages, .05), d = e.reduce((e, t) => e + l(t), 0), f = (595 - c * (e.length - 1)) / d, p = 0;
	return e.map((e) => {
		let t = l(e) * f, n = `<rect x='${p.toFixed(2)}' y='${o(r)}' width='${t.toFixed(2)}' height='${o(i)}' fill='${s[e.light ?? "none"]}'/>`;
		return p += t + c, n;
	}).join("");
}
var f = (e) => i.find((t) => t.id === e.color) ?? i[0], p = (e) => n.find((t) => t.id === e.layout)?.id ?? "poster";
function m(e, t, n = []) {
	let i = f(e), s = p(e), c = r.find((t) => t.id === e.design)?.id ?? "none", u = s === "cover", m = `<rect width='595' height='842' fill='${u ? i.ground : "#ffffff"}'/>`;
	if (s === "words") m += d(n.length ? n : [{
		light: "day",
		pages: 1
	}], i, !1, t.top, t.bottom - t.top);
	else {
		let r = n.length > 1 ? t.bottom - 16 : t.bottom;
		m += `<defs><clipPath id='panel'><rect y='${o(t.top)}' width='595' height='${o(r - t.top)}'/></clipPath></defs><g clip-path='url(#panel)'><rect width='595' height='842' fill='${i.ground}'/><g transform='translate(0 ${o(r - 440)})'>${l[c](a(e.seed), i)}</g></g>`, n.length > 1 && (m += d(n, i, u, r + 4, 12));
	}
	return `<svg xmlns='http://www.w3.org/2000/svg' width='595' height='842' viewBox='0 0 595 842'>${m}</svg>`;
}
var h = (e) => `data:image/svg+xml,${encodeURIComponent(e)}`, g = () => Math.floor(Math.random() * 1e6), _ = (e) => function(e, t, n) {
	let a = r.filter((e) => e.id !== "none" && e.id !== n?.design), o = i.filter((e) => e.id !== "ink" && e.id !== n?.color);
	return {
		layout: n?.layout ?? "poster",
		design: a[Math.floor(e() * a.length)].id,
		color: o[Math.floor(e() * o.length)].id,
		seed: t
	};
}(Math.random, g(), e), v = 48, y = 499, b = 798, x = "#16181d", S = "#5c6170", C = null;
function w(e) {
	return C ??= document.createElement("canvas").getContext("2d"), (t, n, r) => C ? (C.font = `${r ? 700 : 400} 100px "${e}"`, C.measureText(t).width * n / 100) : t.length * n * .6;
}
async function T(e) {
	await Promise.all([400, 700].map((t) => document.fonts.load(`${t} 20px "${e}"`, "aഅ")));
}
function E(e, t) {
	if (t(e)) return [e];
	let n = [...new Intl.Segmenter("ml", { granularity: "grapheme" }).segment(e)], r = [""];
	for (let { segment: e } of n) {
		let n = r[r.length - 1];
		n && !t(n + e) ? r.push(e) : r[r.length - 1] = n + e;
	}
	return r;
}
function D(e, t, n) {
	let r = [];
	for (let i of e.split("\n")) {
		let e = "";
		for (let a of i.split(/\s+/).filter(Boolean).flatMap((e) => E(e, (e) => n(e, t)))) e && !n(`${e} ${a}`, t) ? (r.push(e), e = a) : e = e ? `${e} ${a}` : a;
		e && r.push(e);
	}
	return r;
}
function O(e, t, n, r) {
	let i = /[\u0d00-\u0d7f]/.test(e) ? 1.3 : 1.08;
	for (let a = n;; a -= 2) {
		let n = (e, t) => r(e, a, !0) <= t, o = D(e, y, n), s = e.split(/\s+/).every((e) => n(e, y)), c = a > 34 ? 3 : 5;
		if (a > 22 && (!s || o.length > c || o.length * a * i > t)) continue;
		let l = o;
		for (let t = y; o.length > 1 && t > y * .4 && e.split(/\s+/).every((e) => n(e, t)); t -= 8) {
			let r = D(e, t, n);
			if (r.length > o.length) break;
			l = r;
		}
		return {
			size: a,
			lines: l,
			lead: a * i
		};
	}
}
function k(e) {
	let t = e.trim(), n = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
	if (!n) return t;
	let r = new Date(+n[1], n[2] - 1, +n[3]);
	return r.getMonth() !== n[2] - 1 || r.getDate() !== +n[3] ? t : r.toLocaleDateString("en-GB", {
		day: "numeric",
		month: "long",
		year: "numeric"
	});
}
function A(e, t, n, r = [], i = "Untitled") {
	let a = p(n), o = a === "cover" ? f(n).line : x, s = a === "cover" ? o : S, c = w(t), l = [], u = (e, t, n, r, i, a = !1, s = o) => l.push({
		field: e,
		text: t,
		x: n,
		y: r,
		size: i,
		bold: a,
		color: s,
		width: c(t, i, a)
	}), d = D(e.footnote, y, (e, t) => c(e, 8.5, !1) <= t);
	d.forEach((e, t) => u("footnote", e, v, b - (d.length - 1 - t) * 12.5, 8.5, !1, s));
	let h = b - (d.length ? d.length * 12.5 + 16 : 0), g = e.author.trim(), _ = e.director.trim(), C = [];
	g && g.toLowerCase() === _.toLowerCase() ? C.push({
		label: "Written and directed by",
		field: "author",
		entries: [{
			field: "author",
			text: g,
			strong: !0
		}]
	}) : (g && C.push({
		label: "Written by",
		field: "author",
		entries: [{
			field: "author",
			text: g,
			strong: !0
		}]
	}), _ && C.push({
		label: "Directed by",
		field: "director",
		entries: [{
			field: "director",
			text: _,
			strong: !0
		}]
	}));
	let T = [];
	e.draft_number > 0 && T.push({
		field: "draft_number",
		text: `Draft ${e.draft_number}`,
		strong: !0
	}), e.draft_date.trim() && T.push({
		field: "draft_date",
		text: k(e.draft_date)
	}), e.registration_number.trim() && T.push({
		field: "registration_number",
		text: `Reg. ${e.registration_number.trim()}`
	}), T.length && C.push({
		label: "Screenplay",
		field: "draft_number",
		entries: T
	}), e.contact.trim() && C.push({
		label: "Contact",
		field: "contact",
		entries: [{
			field: "contact",
			text: e.contact.trim()
		}]
	});
	let E = Math.max(3, C.length), A = (y - 18 * (E - 1)) / E, j = C.map((e) => e.entries.flatMap((e) => {
		let t = e.strong ? 13.5 : 10.5;
		return D(e.text, A, (n, r) => c(n, t, !!e.strong) <= r).map((n) => ({
			...e,
			text: n,
			size: t
		}));
	})), M = h - Math.max(0, ...j.map((e) => e.length)) * 16.5 - 3;
	C.forEach((e, t) => {
		let n = v + t * (A + 18);
		u(e.field, e.label, n, M, 9, !1, s), j[t].forEach((e, t) => {
			u(e.field, e.text, n, M + 19 + t * 16.5 - 2.5, e.size, e.strong);
		});
	});
	let N = {
		poster: {
			top: 0,
			bottom: 456
		},
		cover: {
			top: 262,
			bottom: M - 34
		},
		words: {
			top: Math.min(500, M - 120),
			bottom: M - 40
		}
	}[a], P = a === "poster" ? N.bottom + 26 : 50, F = a === "poster" ? M - 36 : N.top - 28, I = D(e.tagline, y * .8, (e, t) => c(e, 16, !1) <= t), L = F - P - (I.length ? I.length * 22 + 14 : 0), R = {
		poster: 124,
		cover: 124,
		words: 172
	}[a], z = O(e.title.trim() || i, L, R, c), B = P + z.size * .92;
	for (let e of z.lines) u("title", e, v - z.size * .05, B, z.size, !0), B += z.lead;
	B += 20 - z.lead + z.size * .36;
	for (let e of I) u("tagline", e, v, B + 9, 16, !1, s), B += 22;
	return {
		art: m(n, N, r),
		lines: l
	};
}
export { n as LAYOUTS, t as MozhiEngine, T as fontsReady, m as pageArtSvg, A as setFrontPage, _ as surpriseArt, h as svgUrl };
