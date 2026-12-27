"use strict";

const axios = require("axios");
const fs = require("fs");
const path = require("path");
const { spawn, execFileSync } = require("child_process");
const { pipeline } = require("stream/promises");
const { Transform } = require("stream");

// ================= SHARED HELPERS =================

const NOOBS_BASE = (process.env.GHOST_API_URL || "https://www.noobs-api.pro.bd").replace(/\/+$/, "");
const DEFAULT_UA =
	"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const MAX_UPLOAD_BYTES = 24.5 * 1024 * 1024; // Messenger attachment limit (~25MB)
const MAX_FFMPEG_BYTES = 22 * 1024 * 1024;
const MIN_MEDIA_BYTES = 4096;

const YT_REGEX =
	/(?:https?:\/\/)?(?:m\.|www\.|music\.)?(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|live\/|shorts\/|watch\?(?:.*&)?v=))([\w-]{11})/i;

const VIDEO_ACTIONS = new Set(["-v", "v", "video", "vid", "mp4"]);
const AUDIO_ACTIONS = new Set(["-a", "a", "audio", "mp3", "music", "song"]);
const INFO_ACTIONS = new Set(["-i", "i", "info", "detail", "details"]);

const CACHE_DIR = path.join(__dirname, "cache");
if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });

function getUI() {
	try {
		return global.utils?.ui || require("../../func/premiumUI.js");
	} catch {
		return null;
	}
}

function getGifEngine() {
	try {
		return require("../../func/gifEngine.js");
	} catch {
		return null;
	}
}

function formatBox(title, lines = [], opts = {}) {
	const ui = getUI();
	if (ui && typeof ui.box === "function") {
		return ui.box({
			title,
			icon: opts.icon || "",
			subtitle: opts.subtitle || "",
			sections: opts.sections || [],
			lines,
			footer: opts.footer || "",
			protect: opts.protect || []
		});
	}
	const out = [`╭───〔 ★ ${title} ★ 〕`];
	for (const l of lines) {
		if (l) out.push(`├ ${l}`);
	}
	if (opts.footer) out.push(`├ ${opts.footer}`);
	out.push("╰──────");
	return out.join("\n");
}

function getPrefix(event) {
	try {
		if (typeof global.utils?.getPrefix === "function" && event?.threadID) {
			return global.utils.getPrefix(event.threadID);
		}
	} catch {}
	return global.GoatBot?.config?.prefix || "!";
}

function extractVideoID(input) {
	const m = String(input || "").match(YT_REGEX);
	return m ? m[1] : null;
}

function cleanTitle(raw, fallback = "YouTube Media") {
	let s = String(raw || "").replace(/\s+/g, " ").trim();
	if (!s) return fallback;
	// Strip noisy file extension suffixes like " (360p, h264).mp4" or ".mp3"
	s = s
		.replace(/\s*\(\d{3,4}p(?:,\s*[a-z0-9]+)?\)\.(?:mp4|webm|mkv)$/i, "")
		.replace(/\.(?:mp4|mp3|m4a|opus|webm|aac)$/i, "")
		.trim();
	return s || fallback;
}

function extractQualityTag(rawTitle, defaultTag = "MP4") {
	const m = String(rawTitle || "").match(/\((\d{3,4}p)(?:,\s*([a-z0-9]+))?\)/i);
	if (m) return m[2] ? `${m[1]} • ${m[2].toUpperCase()}` : m[1];
	return defaultTag;
}

function formatBytes(bytes) {
	const n = Number(bytes) || 0;
	if (n <= 0) return "";
	if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
	return `${Math.round(n / 1024)} KB`;
}

function makeTempPath(tag, ext) {
	const safeExt = String(ext || "bin").replace(/[^a-z0-9]/gi, "").toLowerCase() || "bin";
	return path.join(
		CACHE_DIR,
		`ytb_${tag}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${safeExt}`
	);
}

function safeUnlink(fp) {
	if (!fp) return;
	try {
		if (fs.existsSync(fp)) fs.unlinkSync(fp);
	} catch {}
}

function scheduleUnlink(fp, delayMs = 20000) {
	if (!fp) return;
	const t = setTimeout(() => safeUnlink(fp), delayMs);
	if (typeof t.unref === "function") t.unref();
}

function reactSafe(api, event, emoji) {
	if (!api || typeof api.setMessageReaction !== "function" || !event?.messageID) return;
	try {
		api.setMessageReaction(emoji, event.messageID, () => {}, true);
	} catch {}
}

function extractErrorMessage(err) {
	if (!err) return "Unknown error";
	const status = err.response?.status;
	if (status === 429) return "API rate limit reached (429). Please retry in a few seconds.";
	const data = err.response?.data;
	if (data && typeof data === "object" && !Buffer.isBuffer(data)) {
		const m = data.error || data.message || data.detail;
		if (m) return String(m);
	}
	if (err.code === "ECONNABORTED" || /timeout/i.test(err.message || "")) {
		return "Request timed out while contacting noobs-api.pro.bd.";
	}
	return String(err.message || "Request failed").slice(0, 220);
}

// ================= NOOBS-API.PRO.BD CLIENT =================

async function searchYouTube(query, limit = 6) {
	const { data } = await axios.get(`${NOOBS_BASE}/mostakim/ytSearch`, {
		params: { search: query },
		timeout: 30000,
		headers: { Accept: "application/json", "User-Agent": DEFAULT_UA }
	});

	const rawList = Array.isArray(data)
		? data
		: Array.isArray(data?.data)
			? data.data
			: Array.isArray(data?.results)
				? data.results
				: Array.isArray(data?.videos)
					? data.videos
					: [];

	const seen = new Set();
	const results = [];
	for (const item of rawList) {
		if (!item) continue;
		const url = item.url || item.link || (item.videoId ? `https://www.youtube.com/watch?v=${item.videoId}` : "");
		const id = extractVideoID(url) || (typeof item.videoId === "string" && /^[\w-]{11}$/.test(item.videoId) ? item.videoId : null);
		if (!id || seen.has(id)) continue;
		seen.add(id);

		results.push({
			id,
			title: String(item.title || query).replace(/\s+/g, " ").trim(),
			duration: String(item.timestamp || item.duration || "N/A").trim() || "N/A",
			channel: String(item.author?.name || item.author || item.channel || "").trim(),
			thumbnail: item.thumbnail || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
			url: `https://www.youtube.com/watch?v=${id}`
		});
		if (results.length >= limit) break;
	}
	return results;
}

async function resolveVideoStream(videoID) {
	const watchUrl = `https://www.youtube.com/watch?v=${videoID}`;
	const errors = [];

	// Engine 1 (Primary): /m/ytDL
	try {
		const { data } = await axios.get(`${NOOBS_BASE}/m/ytDL`, {
			params: { url: watchUrl },
			timeout: 60000,
			headers: { Accept: "application/json", "User-Agent": DEFAULT_UA }
		});
		const streamUrl = data?.url || data?.downloadUrl || data?.videoUrl || data?.hd || data?.sd;
		if (data?.status !== false && typeof streamUrl === "string" && /^https?:\/\//i.test(streamUrl)) {
			return {
				streamUrl,
				rawTitle: data.title || "",
				title: cleanTitle(data.title, "YouTube Video"),
				quality: extractQualityTag(data.title, (data.quality || data.format || "MP4").toUpperCase()),
				duration: data.duration || "",
				thumbnail: data.thumbnail || `https://i.ytimg.com/vi/${videoID}/hqdefault.jpg`,
				engine: "ytDL"
			};
		}
		errors.push(data?.error || data?.message || "ytDL returned no stream URL");
	} catch (err) {
		errors.push(`ytDL: ${extractErrorMessage(err)}`);
	}

	// Engine 2 (Fallback): /m/alldl
	try {
		const { data } = await axios.get(`${NOOBS_BASE}/m/alldl`, {
			params: { url: watchUrl },
			timeout: 60000,
			headers: { Accept: "application/json", "User-Agent": DEFAULT_UA }
		});
		const streamUrl = data?.url || data?.hd || data?.sd || data?.video;
		if (data?.status !== false && typeof streamUrl === "string" && /^https?:\/\//i.test(streamUrl)) {
			return {
				streamUrl,
				rawTitle: data.title || "",
				title: cleanTitle(data.title, "YouTube Video"),
				quality: extractQualityTag(data.title, (data.format || "MP4").toUpperCase()),
				duration: data.duration || "",
				thumbnail: data.thumbnail || `https://i.ytimg.com/vi/${videoID}/hqdefault.jpg`,
				engine: "alldl"
			};
		}
		errors.push(data?.error || data?.message || "alldl returned no stream URL");
	} catch (err) {
		errors.push(`alldl: ${extractErrorMessage(err)}`);
	}

	throw new Error(errors.join(" | ") || "Failed to resolve YouTube video stream.");
}

async function resolveAudioStream(videoID, hintTitle = "") {
	const watchUrl = `https://www.youtube.com/watch?v=${videoID}`;
	const errors = [];

	// Engine 1 (Primary): /api/song
	try {
		const { data } = await axios.get(`${NOOBS_BASE}/api/song`, {
			params: { url: watchUrl },
			timeout: 60000,
			headers: { Accept: "application/json", "User-Agent": DEFAULT_UA }
		});
		const streamUrl = data?.url || data?.audioUrl || data?.audio || data?.mp3;
		if (data?.status !== false && typeof streamUrl === "string" && /^https?:\/\//i.test(streamUrl)) {
			return {
				streamUrl,
				title: cleanTitle(data.title || hintTitle, "YouTube Audio"),
				quality: "MP3 Audio",
				duration: data.duration || "",
				thumbnail: data.thumbnail || `https://i.ytimg.com/vi/${videoID}/hqdefault.jpg`,
				engine: "song"
			};
		}
		errors.push(data?.error || data?.message || "song API returned no audio URL");
	} catch (err) {
		errors.push(`song: ${extractErrorMessage(err)}`);
	}

	// Engine 2 (Fallback): /m/sing
	const queryTerm = hintTitle || watchUrl;
	try {
		const { data } = await axios.get(`${NOOBS_BASE}/m/sing`, {
			params: { q: queryTerm },
			timeout: 60000,
			headers: { Accept: "application/json", "User-Agent": DEFAULT_UA }
		});
		const streamUrl = data?.url || data?.audio || data?.audioUrl;
		if (data?.status !== false && typeof streamUrl === "string" && /^https?:\/\//i.test(streamUrl)) {
			return {
				streamUrl,
				title: cleanTitle(data.title || hintTitle, "YouTube Audio"),
				quality: "MP3 Audio",
				duration: data.duration || "",
				thumbnail: data.thumbnail || `https://i.ytimg.com/vi/${videoID}/hqdefault.jpg`,
				engine: "sing"
			};
		}
		errors.push(data?.error || data?.message || "sing API returned no audio URL");
	} catch (err) {
		errors.push(`sing: ${extractErrorMessage(err)}`);
	}

	// Engine 3 (Fallback): /shazam?format=json
	if (hintTitle) {
		try {
			const { data } = await axios.get(`${NOOBS_BASE}/shazam`, {
				params: { q: hintTitle, format: "json" },
				timeout: 60000,
				headers: { Accept: "application/json", "User-Agent": DEFAULT_UA }
			});
			const streamUrl = data?.audioUrl || data?.url;
			if (data?.status !== false && typeof streamUrl === "string" && /^https?:\/\//i.test(streamUrl)) {
				return {
					streamUrl,
					title: cleanTitle(data.title || hintTitle, "YouTube Audio"),
					quality: "MP3 Audio",
					duration: data.duration || "",
					thumbnail: data.cover || `https://i.ytimg.com/vi/${videoID}/hqdefault.jpg`,
					engine: "shazam"
				};
			}
			errors.push(data?.error || "shazam returned no audio URL");
		} catch (err) {
			errors.push(`shazam: ${extractErrorMessage(err)}`);
		}
	}

	throw new Error(errors.join(" | ") || "Failed to resolve YouTube audio stream.");
}

async function fetchVideoInfo(videoID, seed = null) {
	const watchUrl = `https://www.youtube.com/watch?v=${videoID}`;
	const info = {
		id: videoID,
		url: watchUrl,
		shortUrl: `https://youtu.be/${videoID}`,
		title: seed?.title || "YouTube Video",
		channel: seed?.channel || "YouTube Creator",
		duration: seed?.duration || "",
		thumbnail: seed?.thumbnail || `https://i.ytimg.com/vi/${videoID}/hqdefault.jpg`,
		thumbQuality: "HQ"
	};

	const [thumbRes, oembedRes] = await Promise.allSettled([
		axios.get(`${NOOBS_BASE}/image/ytthumb`, {
			params: { url: watchUrl, quality: "max", format: "json" },
			timeout: 12000,
			headers: { Accept: "application/json", "User-Agent": DEFAULT_UA }
		}),
		axios.get("https://www.youtube.com/oembed", {
			params: { url: watchUrl, format: "json" },
			timeout: 10000,
			headers: { Accept: "application/json", "User-Agent": DEFAULT_UA }
		})
	]);

	if (thumbRes.status === "fulfilled" && thumbRes.value?.data?.url) {
		info.thumbnail = thumbRes.value.data.url;
		info.thumbQuality = String(thumbRes.value.data.quality || "HD").replace(/default/i, "").toUpperCase() || "HD";
	}
	if (oembedRes.status === "fulfilled" && oembedRes.value?.data) {
		const oe = oembedRes.value.data;
		if (oe.title) info.title = String(oe.title).trim();
		if (oe.author_name) info.channel = String(oe.author_name).trim();
	}

	return info;
}

// ================= STREAMING & FFMPEG COMPRESSION =================

let _ffmpegBin = null;
function getFfmpegBin() {
	if (_ffmpegBin !== null) return _ffmpegBin;
	try {
		execFileSync("ffmpeg", ["-version"], { stdio: "ignore", timeout: 3000 });
		_ffmpegBin = "ffmpeg";
		return _ffmpegBin;
	} catch {}
	try {
		const staticBin = require("ffmpeg-static");
		if (staticBin && fs.existsSync(staticBin)) {
			_ffmpegBin = staticBin;
			return _ffmpegBin;
		}
	} catch {}
	_ffmpegBin = false;
	return _ffmpegBin;
}

async function downloadStreamCapped(url, filePath, maxBytes = MAX_UPLOAD_BYTES) {
	const res = await axios.get(url, {
		responseType: "stream",
		timeout: 120000,
		maxRedirects: 5,
		headers: { "User-Agent": DEFAULT_UA },
		validateStatus: () => true
	});

	if (res.status !== 200) {
		res.data?.destroy?.();
		throw new Error(res.status === 410 ? "Stream link expired (410)" : `Stream HTTP ${res.status}`);
	}

	const ct = String(res.headers["content-type"] || "").toLowerCase();
	if (ct.includes("text/html") || ct.includes("application/json")) {
		res.data?.destroy?.();
		throw new Error(`Invalid media response (${ct.split(";")[0]})`);
	}

	const declaredLen = Number(res.headers["content-length"] || 0);
	if (declaredLen > maxBytes) {
		res.data?.destroy?.();
		const err = new Error(`File exceeds ${formatBytes(maxBytes)} limit (${formatBytes(declaredLen)})`);
		err.code = "TOO_LARGE";
		err.declaredBytes = declaredLen;
		throw err;
	}

	let received = 0;
	const limiter = new Transform({
		transform(chunk, _enc, cb) {
			received += chunk.length;
			if (received > maxBytes) {
				const err = new Error(`File exceeded ${formatBytes(maxBytes)} during download`);
				err.code = "TOO_LARGE";
				cb(err);
				return;
			}
			cb(null, chunk);
		}
	});

	try {
		await pipeline(res.data, limiter, fs.createWriteStream(filePath));
	} catch (err) {
		safeUnlink(filePath);
		throw err;
	}

	const size = fs.existsSync(filePath) ? fs.statSync(filePath).size : 0;
	if (size < MIN_MEDIA_BYTES) {
		safeUnlink(filePath);
		throw new Error("Downloaded media file is corrupted or too small.");
	}
	return size;
}

function compressVideoWithFfmpeg(streamUrl, outPath) {
	return new Promise((resolve, reject) => {
		const bin = getFfmpegBin();
		if (!bin) return reject(new Error("ffmpeg unavailable"));

		const args = [
			"-y",
			"-loglevel", "error",
			"-headers", `User-Agent: ${DEFAULT_UA}\r\n`,
			"-i", streamUrl,
			"-t", "420",
			"-c:v", "libx264",
			"-preset", "ultrafast",
			"-crf", "28",
			"-vf", "scale=-2:'min(360,ih)'",
			"-c:a", "aac",
			"-b:a", "64k",
			"-movflags", "+faststart",
			"-fs", String(MAX_FFMPEG_BYTES),
			outPath
		];

		let stderr = "";
		let settled = false;
		const proc = spawn(bin, args, { stdio: ["ignore", "ignore", "pipe"] });

		const timer = setTimeout(() => {
			if (!settled) {
				try { proc.kill("SIGKILL"); } catch {}
			}
		}, 105000);
		if (typeof timer.unref === "function") timer.unref();

		proc.stderr.on("data", chunk => {
			if (stderr.length < 800) stderr += chunk.toString("utf8");
		});

		proc.on("error", err => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			safeUnlink(outPath);
			reject(err);
		});

		proc.on("close", code => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			if (fs.existsSync(outPath)) {
				const size = fs.statSync(outPath).size;
				if (size >= MIN_MEDIA_BYTES && size <= MAX_UPLOAD_BYTES) {
					return resolve(size);
				}
				safeUnlink(outPath);
			}
			reject(new Error(stderr.trim() || `ffmpeg exited ${code}`));
		});
	});
}

// ================= PREMIUM CANVAS VISUAL CARDS =================

function wrapTextLines(ctx, text, maxWidth, maxLines = 2) {
	const words = String(text || "").trim().split(/\s+/).filter(Boolean);
	if (!words.length) return [""];
	const lines = [];
	let current = "";

	for (const word of words) {
		const candidate = current ? `${current} ${word}` : word;
		if (ctx.measureText(candidate).width <= maxWidth) {
			current = candidate;
		} else {
			if (current) lines.push(current);
			if (lines.length >= maxLines) {
				// Ellipsize last line
				let last = lines[lines.length - 1];
				while (last.length > 3 && ctx.measureText(last + "…").width > maxWidth) {
					last = last.slice(0, -1);
				}
				lines[lines.length - 1] = last.trimEnd() + "…";
				return lines;
			}
			current = word;
		}
	}
	if (current && lines.length < maxLines) {
		let line = current;
		if (ctx.measureText(line).width > maxWidth) {
			while (line.length > 3 && ctx.measureText(line + "…").width > maxWidth) {
				line = line.slice(0, -1);
			}
			line = line.trimEnd() + "…";
		}
		lines.push(line);
	}
	return lines;
}

function drawYouTubePlayBadge(ctx, x, y, w, h, roundRect) {
	const grad = ctx.createLinearGradient(x, y, x + w, y + h);
	grad.addColorStop(0, "#ff1e42");
	grad.addColorStop(1, "#e11d48");
	ctx.fillStyle = grad;
	roundRect(ctx, x, y, w, h, Math.round(h * 0.3));
	ctx.fill();

	// Crisp centered play triangle
	const cx = x + w * 0.53;
	const cy = y + h * 0.5;
	const r = Math.min(w, h) * 0.24;
	ctx.fillStyle = "#ffffff";
	ctx.beginPath();
	ctx.moveTo(cx - r * 0.72, cy - r);
	ctx.lineTo(cx + r * 1.05, cy);
	ctx.lineTo(cx - r * 0.72, cy + r);
	ctx.closePath();
	ctx.fill();
}

async function loadThumbImage(ge, url) {
	if (!url || !ge?.safeLoadImage) return null;
	try {
		return await Promise.race([
			ge.safeLoadImage(url, 6000),
			new Promise(resolve => setTimeout(() => resolve(null), 6500))
		]);
	} catch {
		return null;
	}
}

async function renderSearchCard(items, query, mode) {
	const ge = getGifEngine();
	const backend = ge?.getCanvasBackend?.();
	if (!backend) return null;

	const { FONTS, roundRect, drawCoverImage, truncateText } = ge;
	const W = 1200;
	const cols = 3;
	const rows = Math.ceil(items.length / cols);
	const headerH = 112;
	const footerH = 62;
	const padX = 34;
	const gapX = 24;
	const gapY = 22;
	const cardW = Math.floor((W - padX * 2 - gapX * (cols - 1)) / cols);
	const thumbH = Math.round((cardW - 20) * (9 / 16));
	const cardH = thumbH + 92;
	const H = headerH + rows * cardH + Math.max(0, rows - 1) * gapY + footerH + 22;

	const canvas = backend.createCanvas(W, H);
	const ctx = canvas.getContext("2d");

	// Deep cyber obsidian-crimson-violet backdrop
	const bg = ctx.createLinearGradient(0, 0, W, H);
	bg.addColorStop(0, "#060714");
	bg.addColorStop(0.5, "#110820");
	bg.addColorStop(1, "#061124");
	ctx.fillStyle = bg;
	roundRect(ctx, 0, 0, W, H, 28);
	ctx.fill();

	ctx.save();
	roundRect(ctx, 0, 0, W, H, 28);
	ctx.clip();

	// Subtle futuristic dot/grid lines
	ctx.strokeStyle = "rgba(168, 85, 247, 0.06)";
	ctx.lineWidth = 1;
	for (let x = 0; x < W; x += 48) {
		ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
	}
	for (let y = 0; y < H; y += 48) {
		ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
	}

	// Ambient neon glows
	const g1 = ctx.createRadialGradient(170, 80, 10, 170, 80, 380);
	g1.addColorStop(0, "rgba(255, 30, 66, 0.22)");
	g1.addColorStop(1, "transparent");
	ctx.fillStyle = g1;
	ctx.fillRect(0, 0, W, H);

	const g2 = ctx.createRadialGradient(W - 150, H - 90, 10, W - 150, H - 90, 420);
	g2.addColorStop(0, "rgba(168, 85, 247, 0.22)");
	g2.addColorStop(1, "transparent");
	ctx.fillStyle = g2;
	ctx.fillRect(0, 0, W, H);
	ctx.restore();

	// Outer glowing frame
	const frameGrad = ctx.createLinearGradient(0, 0, W, H);
	frameGrad.addColorStop(0, "#ff2d55cc");
	frameGrad.addColorStop(0.5, "#a855f7bb");
	frameGrad.addColorStop(1, "#22d3eecc");
	ctx.strokeStyle = frameGrad;
	ctx.lineWidth = 2.5;
	roundRect(ctx, 2, 2, W - 4, H - 4, 26);
	ctx.stroke();

	// Header bar
	drawYouTubePlayBadge(ctx, padX, 28, 58, 40, roundRect);

	ctx.fillStyle = "#f8fafc";
	ctx.font = `700 28px ${FONTS.bold}`;
	ctx.textAlign = "left";
	ctx.textBaseline = "alphabetic";
	ctx.fillText("YOUTUBE STUDIO SEARCH", padX + 74, 52);

	ctx.fillStyle = "#cbd5e1";
	ctx.font = `500 16px ${FONTS.reg}`;
	ctx.fillText(truncateText(ctx, `Query: "${query}"`, W - padX * 2 - 320), padX + 74, 78);

	// Mode pill on top right
	const modeMeta =
		mode === "audio"
			? { label: "AUDIO • MP3", c1: "#a855f7", c2: "#ec4899" }
			: mode === "info"
				? { label: "INFO CARD", c1: "#06b6d4", c2: "#6366f1" }
				: { label: "VIDEO • MP4", c1: "#ff2d55", c2: "#f97316" };

	const pillW = 190;
	const pillH = 38;
	const pillX = W - padX - pillW;
	const pillY = 32;
	const pillGrad = ctx.createLinearGradient(pillX, pillY, pillX + pillW, pillY);
	pillGrad.addColorStop(0, modeMeta.c1);
	pillGrad.addColorStop(1, modeMeta.c2);
	ctx.fillStyle = pillGrad;
	roundRect(ctx, pillX, pillY, pillW, pillH, 19);
	ctx.fill();

	ctx.fillStyle = "#ffffff";
	ctx.font = `700 15px ${FONTS.bold}`;
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	ctx.fillText(modeMeta.label, pillX + pillW / 2, pillY + pillH / 2 + 1);

	// Subtle divider under header
	const divGrad = ctx.createLinearGradient(padX, 0, W - padX, 0);
	divGrad.addColorStop(0, "rgba(255, 45, 85, 0.55)");
	divGrad.addColorStop(0.5, "rgba(168, 85, 247, 0.45)");
	divGrad.addColorStop(1, "rgba(34, 211, 238, 0.55)");
	ctx.fillStyle = divGrad;
	ctx.fillRect(padX, headerH - 12, W - padX * 2, 1.5);

	// Load all thumbnails concurrently
	const thumbs = await Promise.all(items.map(it => loadThumbImage(ge, it.thumbnail)));

	// Draw 2x3 video cards
	items.forEach((item, idx) => {
		const col = idx % cols;
		const row = Math.floor(idx / cols);
		const cx = padX + col * (cardW + gapX);
		const cy = headerH + row * (cardH + gapY);

		// Card glass background
		ctx.fillStyle = "rgba(12, 15, 34, 0.86)";
		roundRect(ctx, cx, cy, cardW, cardH, 18);
		ctx.fill();
		ctx.strokeStyle = "rgba(168, 85, 247, 0.30)";
		ctx.lineWidth = 1.25;
		roundRect(ctx, cx, cy, cardW, cardH, 18);
		ctx.stroke();

		// Thumbnail area
		const tx = cx + 10;
		const ty = cy + 10;
		const tw = cardW - 20;
		const th = thumbH;

		ctx.save();
		roundRect(ctx, tx, ty, tw, th, 13);
		ctx.clip();
		if (thumbs[idx]) {
			drawCoverImage(ctx, thumbs[idx], tx, ty, tw, th);
		} else {
			const fallbackGrad = ctx.createLinearGradient(tx, ty, tx + tw, ty + th);
			fallbackGrad.addColorStop(0, "#1e1b4b");
			fallbackGrad.addColorStop(1, "#4c0519");
			ctx.fillStyle = fallbackGrad;
			ctx.fillRect(tx, ty, tw, th);
		}

		// Subtle bottom vignette for crisp badge contrast
		const vig = ctx.createLinearGradient(0, ty + th * 0.52, 0, ty + th);
		vig.addColorStop(0, "rgba(0,0,0,0)");
		vig.addColorStop(1, "rgba(4,6,18,0.72)");
		ctx.fillStyle = vig;
		ctx.fillRect(tx, ty, tw, th);
		ctx.restore();

		// Number badge (top-left of thumb)
		const numStr = String(idx + 1).padStart(2, "0");
		const badgeGrad = ctx.createLinearGradient(tx + 10, ty + 10, tx + 52, ty + 40);
		badgeGrad.addColorStop(0, "#ff2d55");
		badgeGrad.addColorStop(1, "#a855f7");
		ctx.fillStyle = badgeGrad;
		roundRect(ctx, tx + 10, ty + 10, 44, 28, 9);
		ctx.fill();

		ctx.fillStyle = "#ffffff";
		ctx.font = `700 15px ${FONTS.bold}`;
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillText(numStr, tx + 32, ty + 25);

		// Duration badge (bottom-right of thumb)
		if (item.duration && item.duration !== "N/A") {
			ctx.font = `600 13px ${FONTS.semi}`;
			const dw = Math.max(48, Math.ceil(ctx.measureText(item.duration).width) + 18);
			const dx = tx + tw - dw - 8;
			const dy = ty + th - 30;
			ctx.fillStyle = "rgba(4, 6, 18, 0.86)";
			roundRect(ctx, dx, dy, dw, 23, 7);
			ctx.fill();
			ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
			ctx.lineWidth = 1;
			roundRect(ctx, dx, dy, dw, 23, 7);
			ctx.stroke();

			ctx.fillStyle = "#f8fafc";
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillText(item.duration, dx + dw / 2, dy + 12);
		}

		// Wrapped video title (2 lines max)
		ctx.fillStyle = "#f1f5f9";
		ctx.font = `600 15.5px ${FONTS.semi}`;
		ctx.textAlign = "left";
		ctx.textBaseline = "alphabetic";
		const titleLines = wrapTextLines(ctx, item.title, cardW - 28, 2);
		titleLines.forEach((ln, li) => {
			ctx.fillText(ln, cx + 14, ty + th + 28 + li * 22);
		});

		// Subtle ID / tag line
		ctx.fillStyle = "#94a3b8";
		ctx.font = `500 12px ${FONTS.reg}`;
		ctx.fillText(`youtu.be/${item.id}`, cx + 14, cy + cardH - 12);
	});

	// Footer strip
	const fy = H - footerH + 8;
	ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
	roundRect(ctx, padX, fy, W - padX * 2, 40, 12);
	ctx.fill();
	ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
	ctx.lineWidth = 1;
	roundRect(ctx, padX, fy, W - padX * 2, 40, 12);
	ctx.stroke();

	ctx.fillStyle = "#e2e8f0";
	ctx.font = `600 14.5px ${FONTS.semi}`;
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	ctx.fillText(
		`Reply 1–${items.length} to select  •  Add "-a" for MP3  •  "-v" for MP4  •  "-i" for Info  •  Powered by noobs-api.pro.bd`,
		W / 2,
		fy + 20
	);

	const outPath = makeTempPath("search_card", "png");
	fs.writeFileSync(outPath, canvas.toBuffer("image/png"));
	return outPath;
}

async function renderInfoCard(info) {
	const ge = getGifEngine();
	const backend = ge?.getCanvasBackend?.();
	if (!backend) return null;

	const { FONTS, roundRect, drawCoverImage, truncateText } = ge;
	const W = 1120;
	const H = 480;
	const canvas = backend.createCanvas(W, H);
	const ctx = canvas.getContext("2d");

	const thumbImg = await loadThumbImage(ge, info.thumbnail);

	// Base background
	const bg = ctx.createLinearGradient(0, 0, W, H);
	bg.addColorStop(0, "#050714");
	bg.addColorStop(0.55, "#140924");
	bg.addColorStop(1, "#061428");
	ctx.fillStyle = bg;
	roundRect(ctx, 0, 0, W, H, 28);
	ctx.fill();

	// Dimmed ambient thumbnail wash
	ctx.save();
	roundRect(ctx, 0, 0, W, H, 28);
	ctx.clip();
	if (thumbImg) {
		ctx.globalAlpha = 0.16;
		drawCoverImage(ctx, thumbImg, 0, 0, W, H);
		ctx.globalAlpha = 1;
	}
	const overlay = ctx.createLinearGradient(0, 0, W, H);
	overlay.addColorStop(0, "rgba(6, 7, 20, 0.80)");
	overlay.addColorStop(1, "rgba(14, 7, 28, 0.90)");
	ctx.fillStyle = overlay;
	ctx.fillRect(0, 0, W, H);
	ctx.restore();

	// Glowing border
	const bGrad = ctx.createLinearGradient(0, 0, W, H);
	bGrad.addColorStop(0, "#ff2d55dd");
	bGrad.addColorStop(0.5, "#a855f7cc");
	bGrad.addColorStop(1, "#22d3eedd");
	ctx.strokeStyle = bGrad;
	ctx.lineWidth = 2.5;
	roundRect(ctx, 2, 2, W - 4, H - 4, 26);
	ctx.stroke();

	// Left 16:9 framed HD thumbnail
	const tx = 40;
	const ty = 98;
	const tw = 480;
	const th = 270;

	ctx.save();
	roundRect(ctx, tx, ty, tw, th, 20);
	ctx.clip();
	if (thumbImg) {
		drawCoverImage(ctx, thumbImg, tx, ty, tw, th);
	} else {
		const fg = ctx.createLinearGradient(tx, ty, tx + tw, ty + th);
		fg.addColorStop(0, "#1e1b4b");
		fg.addColorStop(1, "#881337");
		ctx.fillStyle = fg;
		ctx.fillRect(tx, ty, tw, th);
	}
	ctx.restore();

	ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
	ctx.lineWidth = 2;
	roundRect(ctx, tx, ty, tw, th, 20);
	ctx.stroke();

	// Center subtle play emblem
	drawYouTubePlayBadge(ctx, tx + tw / 2 - 34, ty + th / 2 - 24, 68, 48, roundRect);

	if (info.duration && info.duration !== "N/A") {
		ctx.font = `700 15px ${FONTS.bold}`;
		const dw = Math.max(60, Math.ceil(ctx.measureText(info.duration).width) + 22);
		ctx.fillStyle = "rgba(5, 7, 20, 0.88)";
		roundRect(ctx, tx + tw - dw - 12, ty + th - 38, dw, 28, 8);
		ctx.fill();
		ctx.fillStyle = "#ffffff";
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillText(info.duration, tx + tw - dw / 2 - 12, ty + th - 23);
	}

	// Header ribbon
	drawYouTubePlayBadge(ctx, 40, 34, 46, 32, roundRect);
	ctx.fillStyle = "#f8fafc";
	ctx.font = `700 22px ${FONTS.bold}`;
	ctx.textAlign = "left";
	ctx.textBaseline = "middle";
	ctx.fillText("YOUTUBE VIDEO INFORMATION", 100, 50);

	// Right details column
	const rx = 556;
	const rw = W - rx - 40;

	ctx.fillStyle = "#f8fafc";
	ctx.font = `700 25px ${FONTS.bold}`;
	ctx.textAlign = "left";
	ctx.textBaseline = "alphabetic";
	const tLines = wrapTextLines(ctx, info.title, rw, 3);
	tLines.forEach((ln, idx) => {
		ctx.fillText(ln, rx, 130 + idx * 34);
	});

	// Info stat tiles
	const stats = [
		{ label: "CHANNEL", value: info.channel || "YouTube Creator", accent: "#ff2d55" },
		{ label: "DURATION", value: info.duration || "Available on Watch", accent: "#a855f7" },
		{ label: "VIDEO ID", value: info.id, accent: "#22d3ee" },
		{ label: "THUMBNAIL", value: info.thumbQuality || "HD", accent: "#10b981" }
	];

	const tileGap = 14;
	const tileW = Math.floor((rw - tileGap) / 2);
	const tileH = 66;
	const baseY = 236;

	stats.forEach((st, i) => {
		const col = i % 2;
		const row = Math.floor(i / 2);
		const sx = rx + col * (tileW + tileGap);
		const sy = baseY + row * (tileH + tileGap);

		ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
		roundRect(ctx, sx, sy, tileW, tileH, 14);
		ctx.fill();
		ctx.strokeStyle = st.accent + "66";
		ctx.lineWidth = 1.25;
		roundRect(ctx, sx, sy, tileW, tileH, 14);
		ctx.stroke();

		ctx.fillStyle = st.accent;
		ctx.font = `700 11.5px ${FONTS.bold}`;
		ctx.textAlign = "left";
		ctx.textBaseline = "alphabetic";
		ctx.fillText(st.label, sx + 14, sy + 24);

		ctx.fillStyle = "#f1f5f9";
		ctx.font = `600 16px ${FONTS.semi}`;
		ctx.fillText(truncateText(ctx, st.value, tileW - 28), sx + 14, sy + 49);
	});

	// Footer
	ctx.fillStyle = "#94a3b8";
	ctx.font = `500 13.5px ${FONTS.reg}`;
	ctx.textAlign = "left";
	ctx.fillText(`URL: ${info.shortUrl}`, 40, H - 30);
	ctx.textAlign = "right";
	ctx.fillText("GHOSH BOT  •  noobs-api.pro.bd", W - 40, H - 30);

	const outPath = makeTempPath("info_card", "png");
	fs.writeFileSync(outPath, canvas.toBuffer("image/png"));
	return outPath;
}

// ================= SENDERS =================

function sendMessageAsync(api, form, threadID, replyToMessageID) {
	return new Promise((resolve, reject) => {
		api.sendMessage(
			form,
			threadID,
			(err, info) => (err ? reject(err) : resolve(info)),
			replyToMessageID
		);
	});
}

async function sendInfoCard({ api, event, videoID, seed = null }) {
	reactSafe(api, event, "⏳");
	let cardPath = null;
	let fallbackThumbPath = null;
	try {
		const info = await fetchVideoInfo(videoID, seed);
		cardPath = await renderInfoCard(info).catch(() => null);

		let attachment = null;
		if (cardPath && fs.existsSync(cardPath)) {
			attachment = fs.createReadStream(cardPath);
		} else {
			try {
				fallbackThumbPath = makeTempPath("thumb", "jpg");
				await downloadStreamCapped(info.thumbnail, fallbackThumbPath, 8 * 1024 * 1024);
				attachment = fs.createReadStream(fallbackThumbPath);
			} catch {}
		}

		const body = formatBox(
			"YouTube Info",
			[
				`Title : ${info.title}`,
				`Channel : ${info.channel}`,
				info.duration && info.duration !== "N/A" ? `Duration : ${info.duration}` : null,
				`Video ID : ${info.id}`,
				`Watch : ${info.shortUrl}`
			].filter(Boolean),
			{ icon: "📺", protect: [info.shortUrl, info.id] }
		);

		await sendMessageAsync(
			api,
			attachment ? { body, attachment } : body,
			event.threadID,
			event.messageID
		);
		reactSafe(api, event, "✅");
	} catch (err) {
		reactSafe(api, event, "❌");
		await sendMessageAsync(
			api,
			formatBox("YouTube Info Error", [extractErrorMessage(err)], { icon: "❌" }),
			event.threadID,
			event.messageID
		);
	} finally {
		if (cardPath) scheduleUnlink(cardPath, 15000);
		if (fallbackThumbPath) scheduleUnlink(fallbackThumbPath, 15000);
	}
}

async function sendMedia({ api, event, videoID, mode, seed = null }) {
	const isAudio = mode === "audio";
	reactSafe(api, event, "⏳");

	let waitInfo = null;
	let filePath = null;
	try {
		waitInfo = await sendMessageAsync(
			api,
			formatBox(
				isAudio ? "YouTube Audio" : "YouTube Video",
				[
					seed?.title ? `Title : ${seed.title.slice(0, 100)}` : `Video ID : ${videoID}`,
					`Status : Fetching ${isAudio ? "MP3 audio" : "MP4 video"} from noobs-api.pro.bd...`
				],
				{ icon: isAudio ? "🎵" : "🎬", protect: [videoID] }
			),
			event.threadID,
			event.messageID
		).catch(() => null);

		const resolved = isAudio
			? await resolveAudioStream(videoID, seed?.title || "")
			: await resolveVideoStream(videoID);

		const ext = isAudio ? "mp3" : "mp4";
		filePath = makeTempPath(isAudio ? "aud" : "vid", ext);

		let finalSize = 0;
		let compressed = false;

		try {
			finalSize = await downloadStreamCapped(resolved.streamUrl, filePath, MAX_UPLOAD_BYTES);
		} catch (dlErr) {
			if (dlErr.code === "TOO_LARGE") {
				// For oversized videos, try fast ffmpeg compression to fit Messenger <= 22MB
				if (!isAudio && getFfmpegBin()) {
					const compPath = makeTempPath("vid_comp", "mp4");
					try {
						finalSize = await compressVideoWithFfmpeg(resolved.streamUrl, compPath);
						safeUnlink(filePath);
						filePath = compPath;
						compressed = true;
					} catch {
						safeUnlink(compPath);
					}
				}
				if (!finalSize) {
					reactSafe(api, event, "⚠️");
					const watchUrl = `https://youtu.be/${videoID}`;
					return await sendMessageAsync(
						api,
						formatBox(
							"File Too Large",
							[
								`Title : ${resolved.title}`,
								`Notice : File exceeds Messenger 25MB upload limit.`,
								`Stream : ${resolved.streamUrl}`,
								`Watch : ${watchUrl}`
							],
							{ icon: "⚠️", protect: [resolved.streamUrl, watchUrl] }
						),
						event.threadID,
						event.messageID
					);
				}
			} else {
				throw dlErr;
			}
		}

		const titleOut = seed?.title && resolved.title === "YouTube Video" ? seed.title : resolved.title;
		const durOut = resolved.duration || seed?.duration || "";
		const qualityOut = compressed ? "360p • Compressed" : resolved.quality;
		const body = formatBox(
			isAudio ? "YouTube Audio" : "YouTube Video",
			[
				`Title : ${titleOut.slice(0, 140)}`,
				durOut && durOut !== "N/A" ? `Duration : ${durOut}` : null,
				`Format : ${qualityOut}`,
				finalSize ? `Size : ${formatBytes(finalSize)}` : null
			].filter(Boolean),
			{ icon: isAudio ? "🎵" : "🎬" }
		);

		await sendMessageAsync(
			api,
			{ body, attachment: fs.createReadStream(filePath) },
			event.threadID,
			event.messageID
		);
		reactSafe(api, event, "✅");
	} catch (err) {
		reactSafe(api, event, "❌");
		await sendMessageAsync(
			api,
			formatBox(
				"YouTube Download Error",
				[
					extractErrorMessage(err),
					`Tip : Try again or use a shorter video.`
				],
				{ icon: "❌" }
			),
			event.threadID,
			event.messageID
		);
	} finally {
		if (filePath) scheduleUnlink(filePath, 20000);
		if (waitInfo?.messageID) {
			try { api.unsendMessage(waitInfo.messageID); } catch {}
		}
	}
}

// ================= COMMAND MODULE =================

module.exports = {
	config: {
		name: "ytb",
		version: "4.0.0",
		aliases: ["youtube", "yt"],
		author: "Mostakim",
		countDown: 5,
		role: 0,
		shortDescription: {
			en: "YouTube Video, Audio & Info (noobs-api.pro.bd)"
		},
		longDescription: {
			en: "Search YouTube with visual studio cards and download MP4 videos, MP3 audio, or HD video info via noobs-api.pro.bd."
		},
		category: "media",
		guide: {
			en:
				"  {pn} -v <name | link> : Download YouTube video (MP4)\n" +
				"  {pn} -a <name | link> : Download YouTube audio (MP3)\n" +
				"  {pn} -i <name | link> : View HD YouTube video info card\n" +
				"  {pn} <name>          : Canvas search list (reply 1-6 to download)"
		}
	},

	onStart: async function ({ api, args, event, commandName }) {
		const prefix = getPrefix(event);
		if (!args.length) {
			return sendMessageAsync(
				api,
				formatBox(
					"YouTube Studio",
					[
						`Video : ${prefix}ytb -v <name | link>`,
						`Audio : ${prefix}ytb -a <name | link>`,
						`Info : ${prefix}ytb -i <name | link>`,
						`Quick : ${prefix}ytb <song or video name>`
					],
					{
						icon: "🎬",
						footer: "Powered by noobs-api.pro.bd"
					}
				),
				event.threadID,
				event.messageID
			);
		}

		// Parse optional leading action flag (-v / -a / -i); default to video
		const first = String(args[0] || "").toLowerCase();
		const hasAction = VIDEO_ACTIONS.has(first) || AUDIO_ACTIONS.has(first) || INFO_ACTIONS.has(first);
		let mode = "video";
		let input = "";

		if (VIDEO_ACTIONS.has(first)) {
			mode = "video";
			input = args.slice(1).join(" ").trim();
		} else if (AUDIO_ACTIONS.has(first)) {
			mode = "audio";
			input = args.slice(1).join(" ").trim();
		} else if (INFO_ACTIONS.has(first)) {
			mode = "info";
			input = args.slice(1).join(" ").trim();
		} else {
			mode = "video";
			input = args.join(" ").trim();
		}

		if (!input) {
			return sendMessageAsync(
				api,
				formatBox(
					"YouTube Usage",
					[
						`Provide a video name or YouTube URL.`,
						`Example : ${prefix}ytb -v Alan Walker Faded`,
						`Example : ${prefix}ytb -a Kesariya`
					],
					{ icon: "⚠️" }
				),
				event.threadID,
				event.messageID
			);
		}

		// ---------- Direct YouTube URL ----------
		const directID = extractVideoID(input);
		if (directID) {
			if (mode === "info") {
				return sendInfoCard({ api, event, videoID: directID });
			}
			return sendMedia({ api, event, videoID: directID, mode });
		}

		// ---------- Keyword Search ----------
		reactSafe(api, event, "🔍");
		let results;
		try {
			results = await searchYouTube(input, 6);
		} catch (err) {
			reactSafe(api, event, "❌");
			return sendMessageAsync(
				api,
				formatBox("YouTube Search Error", [extractErrorMessage(err)], { icon: "❌" }),
				event.threadID,
				event.messageID
			);
		}

		if (!results.length) {
			reactSafe(api, event, "⭕");
			return sendMessageAsync(
				api,
				formatBox("YouTube Search", [`No videos found for "${input}".`], { icon: "🔍" }),
				event.threadID,
				event.messageID
			);
		}

		// Explicit flags download the first matching result directly; only plain `yt <query>` shows the Canvas list.
		if (hasAction) {
			const selected = results[0];
			if (mode === "info") {
				return sendInfoCard({ api, event, videoID: selected.id, seed: selected });
			}
			return sendMedia({ api, event, videoID: selected.id, mode, seed: selected });
		}

		// Render unified 2x3 Canvas Search Card (with graceful fallback to text-only if canvas fails)
		let cardPath = null;
		try {
			cardPath = await renderSearchCard(results, input, mode);
		} catch (cardErr) {
			console.error("[ytb] Canvas search card error:", cardErr.message || cardErr);
		}

		const modeLabel =
			mode === "audio" ? "Audio (MP3)" : mode === "info" ? "Video Info" : "Video (MP4)";

		const listLines = results.map((item, idx) => {
			const dur = item.duration && item.duration !== "N/A" ? ` (${item.duration})` : "";
			return `${idx + 1}. ${item.title.slice(0, 62)}${dur}`;
		});

		const body = formatBox(
			"YouTube Search",
			[
				`Query : ${input}`,
				`Mode : ${modeLabel}`
			],
			{
				icon: "🎬",
				sections: [
					{
						heading: `Top ${results.length} Results`,
						lines: listLines
					}
				],
				footer: `Reply 1-${results.length} (add -a for MP3, -v for MP4, -i for Info)`
			}
		);

		try {
			const sent = await sendMessageAsync(
				api,
				cardPath && fs.existsSync(cardPath)
					? { body, attachment: fs.createReadStream(cardPath) }
					: body,
				event.threadID,
				event.messageID
			);

			if (sent?.messageID && global.GoatBot?.onReply) {
				global.GoatBot.onReply.set(sent.messageID, {
					commandName: commandName || "ytb",
					messageID: sent.messageID,
					author: event.senderID,
					results,
					mode
				});
			}
			reactSafe(api, event, "✅");
		} catch (err) {
			reactSafe(api, event, "❌");
			console.error("[ytb] Send search result error:", err);
		} finally {
			if (cardPath) scheduleUnlink(cardPath, 15000);
		}
	},

	onReply: async function ({ event, api, Reply }) {
		if (Reply.author && String(event.senderID) !== String(Reply.author)) return;

		const raw = String(event.body || "").trim();
		const tokens = raw.split(/\s+/);
		const choice = parseInt(tokens[0], 10);
		const list = Reply.results || Reply.result || [];

		if (!Number.isInteger(choice) || choice < 1 || choice > list.length) {
			return sendMessageAsync(
				api,
				formatBox(
					"Invalid Choice",
					[`Please reply with a number from 1 to ${list.length}.`],
					{ icon: "❌" }
				),
				event.threadID,
				event.messageID
			);
		}

		// Allow overriding mode right inside the reply, e.g. "2 -a", "2 mp3", "3 -i"
		let chosenMode = Reply.mode || "video";
		const flagToken = String(tokens[1] || "").toLowerCase();
		if (flagToken) {
			if (AUDIO_ACTIONS.has(flagToken)) chosenMode = "audio";
			else if (VIDEO_ACTIONS.has(flagToken)) chosenMode = "video";
			else if (INFO_ACTIONS.has(flagToken)) chosenMode = "info";
		}

		const selected = list[choice - 1];
		try {
			if (Reply.messageID) api.unsendMessage(Reply.messageID);
		} catch {}

		if (chosenMode === "info") {
			return sendInfoCard({ api, event, videoID: selected.id, seed: selected });
		}

		return sendMedia({ api, event, videoID: selected.id, mode: chosenMode, seed: selected });
	}
};
