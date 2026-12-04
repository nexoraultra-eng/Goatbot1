const { createCanvas, loadImage } = require("canvas");
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const F = 'Arial, Helvetica, "Liberation Sans", "DejaVu Sans", sans-serif';
const W = 1152, H = 648, K = 0.75;          // ছোট সাইজে আঁকা = দ্রুত
const AVATARS = new Map();                    // প্রোফাইল পিক ক্যাশ (১০ মিনিট)
let BG = null;                                // ব্যাকগ্রাউন্ড একবারই আঁকা হয়

module.exports = {
	config: {
		name: "balance", aliases: ["bal", "money", "taka"], version: "8.0", author: "Zihad",
		countDown: 3, role: 0, description: "Hex-tech balance card (fast)", category: "economy",
		guide: "{pn} | {pn} @tag | reply | {pn} <uid>"
	},

	onStart: async function ({ event, args, message, usersData }) {
		try {
			let uid = event.senderID;
			const m = Object.keys(event.mentions || {});
			if (m.length) uid = m[0];
			else if (event.messageReply) uid = event.messageReply.senderID;
			else if (/^\d{6,}$/.test(args[0] || "")) uid = args[0];

			const [d, av] = await Promise.all([usersData.get(uid), getAvatar(uid, usersData)]);
			const money = Number((d && d.money) || 0), name = (d && d.name) || "User";

			const c = createCanvas(W, H), x = c.getContext("2d");
			x.drawImage(getBg(), 0, 0);
			x.scale(K, K);
			drawFront(x, fmt(money), money.toLocaleString("en-US") + " $", name, av);

			const dir = path.join(__dirname, "cache");
			fs.ensureDirSync(dir);
			const file = path.join(dir, `bal_${uid}_${Date.now()}.jpg`);
			fs.writeFileSync(file, c.toBuffer("image/jpeg", { quality: 0.9 }));
			await message.reply({ attachment: fs.createReadStream(file) });
			setTimeout(() => fs.unlink(file).catch(() => {}), 10000);
		} catch (e) {
			console.log("[balance]", e);
			message.reply("❌ " + (e.message || e));
		}
	}
};

async function getAvatar(uid, usersData) {
	const hit = AVATARS.get(uid);
	if (hit && Date.now() - hit.t < 600000) return hit.img;
	const urls = [`https://graph.facebook.com/${uid}/picture?width=400&height=400&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`];
	try { urls.unshift(await usersData.getAvatarUrl(uid)); } catch (e) {}
	try {
		// সবগুলো একসাথে চেষ্টা, যেটা আগে আসে সেটাই
		const img = await Promise.any(urls.map(async u => {
			const r = await axios.get(u, { responseType: "arraybuffer", timeout: 6000 });
			return loadImage(Buffer.from(r.data));
		}));
		AVATARS.set(uid, { img, t: Date.now() });
		return img;
	} catch (e) { return null; }
}

function fmt(n) {
	const u = ["", "K", "M", "B", "T", "Q", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
	if (!isFinite(n)) return "∞";
	const s = n < 0 ? "-" : ""; n = Math.abs(n);
	if (n < 1000) return s + Math.floor(n);
	const i = Math.min(Math.floor(Math.log10(n) / 3), u.length - 1);
	return s + String(Math.floor(n / 10 ** (i * 3) * 10) / 10).replace(/\.0$/, "") + u[i];
}

function hex(x, cx, cy, r) {
	x.beginPath();
	for (let k = 0; k < 6; k++) x[k ? "lineTo" : "moveTo"](cx + r * Math.cos(k * Math.PI / 3), cy + r * Math.sin(k * Math.PI / 3));
	x.closePath();
}

function round(x, a, b, w, h, r) {
	x.beginPath(); x.moveTo(a + r, b);
	x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r);
	x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
}

function fit(x, text, size, max, bold = "bold ") {
	do x.font = `${bold}${size}px ${F}`; while (x.measureText(text).width > max && (size -= 2) > 12);
}

function getBg() {
	if (!BG) {
		BG = createCanvas(W, H);
		const x = BG.getContext("2d");
		x.scale(K, K);
		drawBack(x);
	}
	return BG;
}

// ---- স্থির ব্যাকগ্রাউন্ড (hexagon, dots, ring) — ১৫৩৬x৮৬৪ স্পেসে ----
function drawBack(x) {
	x.fillStyle = "#fff"; x.fillRect(0, 0, 1536, 864);

	for (let a = 560; a < 1536; a += 40) for (let b = 10; b < 864; b += 40) {
		const r = 5.5 * (1 - Math.abs(a - 1010) / 520) * (b < 300 ? 1 : b > 560 ? .8 : .45);
		if (r < .8) continue;
		x.fillStyle = (a + b) % 80 ? "rgba(37,150,225,.8)" : "rgba(34,211,238,.85)";
		x.beginPath(); x.arc(a, b, r, 0, 7); x.fill();
	}

	const L = ["#f6f8fc", "#cfdcec"], B = ["#35b6ec", "#2a62d9"], C = ["#26d0ee", "#1a8fe0"];
	[[130, 760, 95, L], [330, 820, 70, L], [480, 700, 55, L], [90, 90, 70, L], [250, 40, 50, L],
	[770, 220, 58, L], [1330, 150, 115, L], [640, 375, 65, L], [790, 430, 125, L], [980, 400, 100, L],
	[960, 610, 115, L], [690, 585, 65, L], [780, 640, 60, L], [1180, 700, 130, L], [1130, 790, 100, L],
	[1010, 60, 70, L], [640, 790, 70, L], [935, 175, 125, B], [1500, 320, 120, B], [1490, 700, 125, B],
	[1390, 830, 110, B], [590, 430, 60, C]]
		.forEach(([a, b, r, c]) => {
			x.save(); hex(x, a, b, r);
			x.shadowColor = "rgba(40,70,110,.3)"; x.shadowBlur = 24; x.shadowOffsetY = 10;
			const g = x.createLinearGradient(a - r, b - r, a + r, b + r);
			g.addColorStop(0, c[0]); g.addColorStop(1, c[1]);
			x.fillStyle = g; x.fill(); x.restore();
		});

	const cx = 1205, cy = 421; let s = 7;
	const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
	const gl = x.createRadialGradient(cx, cy, 200, cx, cy, 420);
	gl.addColorStop(0, "rgba(120,220,245,.35)"); gl.addColorStop(1, "rgba(120,220,245,0)");
	x.fillStyle = gl; x.fillRect(cx - 420, cy - 420, 840, 840);
	const col = a => { const t = (Math.cos(a - 2.36) + 1) / 2; return `rgb(${Math.round(34 + 13 * t)},${Math.round(214 - 91 * t)},${Math.round(238 - 6 * t)})`; };
	[[262, 32, .22, .2, .07, .06], [322, 22, .2, .3, .1, .3], [368, 12, .1, .15, .3, .5]].forEach(([r, w, l0, l1, g0, g1]) => {
		for (let a = rnd() * .3; a < 6.28;) {
			const len = l0 + rnd() * l1;
			x.save(); x.shadowColor = "rgba(0,70,140,.4)"; x.shadowBlur = 12; x.shadowOffsetY = 6;
			x.strokeStyle = col(a + len / 2); x.lineWidth = w * (.8 + rnd() * .35);
			x.beginPath(); x.arc(cx, cy, r, a, a + len); x.stroke(); x.restore();
			a += len + g0 + rnd() * g1;
		}
	});

	x.save(); x.shadowColor = "rgba(0,60,120,.4)"; x.shadowBlur = 30; x.shadowOffsetY = 8;
	x.fillStyle = "#fff"; x.beginPath(); x.arc(cx, cy, 224, 0, 7); x.fill(); x.restore();
	x.strokeStyle = "#bfeaf7"; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, 218, 0, 7); x.stroke();
}

// ---- প্রতিবার বদলায়: প্রোফাইল পিক + কার্ড ----
function drawFront(x, text, full, name, av) {
	const cx = 1205, cy = 421;
	x.save(); x.beginPath(); x.arc(cx, cy, 211, 0, 7); x.clip();
	if (av) {
		const k = Math.min(av.width, av.height);
		x.drawImage(av, (av.width - k) / 2, (av.height - k) / 2, k, k, cx - 211, cy - 211, 422, 422);
	} else {
		x.fillStyle = "#2a8fe0"; x.fillRect(cx - 211, cy - 211, 422, 422);
		x.fillStyle = "#fff"; x.font = `bold 200px ${F}`; x.textAlign = "center"; x.textBaseline = "middle";
		x.fillText((name[0] || "?").toUpperCase(), cx, cy + 8);
	}
	x.restore();

	x.save(); x.shadowColor = "rgba(20,60,110,.3)"; x.shadowBlur = 45; x.shadowOffsetY = 20;
	x.fillStyle = "#fff"; round(x, 40, 200, 510, 410, 34); x.fill(); x.restore();
	const bd = x.createLinearGradient(40, 200, 550, 610);
	bd.addColorStop(0, "#8ff0ff"); bd.addColorStop(1, "#7fb2f2");
	x.strokeStyle = bd; x.lineWidth = 4; round(x, 40, 200, 510, 410, 34); x.stroke();

	x.textAlign = "left"; x.textBaseline = "alphabetic";
	x.fillStyle = "#44566a"; fit(x, name, 42, 440); x.fillText(name, 75, 285);
	x.strokeStyle = "#e1e6ec"; x.lineWidth = 2; x.beginPath(); x.moveTo(75, 315); x.lineTo(515, 315); x.stroke();
	x.fillStyle = "#1cc5e0"; x.font = `bold 30px ${F}`; x.fillText("B A L A N C E", 75, 375);
	fit(x, text, 160, 440);
	const g = x.createLinearGradient(75, 0, 75 + x.measureText(text).width, 0);
	g.addColorStop(0, "#14c8e8"); g.addColorStop(1, "#2a62d9");
	x.fillStyle = g; x.fillText(text, 75, 515);
	x.fillStyle = "#6b7b8f"; fit(x, full, 34, 440, ""); x.fillText(full, 75, 568);
	const bar = x.createLinearGradient(75, 0, 515, 0);
	bar.addColorStop(0, "#22d3ee"); bar.addColorStop(1, "#2563e0");
	x.fillStyle = bar; round(x, 75, 585, 440, 7, 3.5); x.fill();
}

try { getBg(); } catch (e) {}                 // বট চালুর সময়ই ব্যাকগ্রাউন্ড তৈরি
