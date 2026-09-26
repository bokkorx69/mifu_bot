"use strict";

const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const BASE_URL = "https://nkx-gen.neokex.xyz";
const API_KEY = "nkxgen";
const TIMEOUT = 300000;
const MODEL = "nano-banana-2";

const RATIOS = [
	"1:1",
	"16:9",
	"9:16",
	"4:3",
	"3:4",
	"3:2",
	"2:3",
	"21:9",
	"4:5",
	"5:4"
];

const client = axios.create({
	baseURL: BASE_URL,
	timeout: TIMEOUT,
	validateStatus: () => true,
	headers: {
		"X-API-Key": API_KEY
	}
});

function react(api, id, emoji) {
	try {
		api.setMessageReaction(
			emoji,
			id,
			() => {},
			true
		);
	} catch {}
}

function findFlag(args, names) {
	for (let i = 0; i < args.length; i++) {
		if (names.includes(args[i].toLowerCase())) {
			const value = args[i + 1];

			if (
				value === undefined ||
				value.startsWith("--")
			) {
				return {
					found: true,
					value: null,
					index: i
				};
			}

			return {
				found: true,
				value,
				index: i
			};
		}
	}

	return {
		found: false,
		value: null,
		index: -1
	};
}

function extractImageUrl(event) {
	const sources = [
		event.messageReply?.attachments,
		event.attachments
	];

	for (const attachments of sources) {
		if (!Array.isArray(attachments))
			continue;

		const photo = attachments.find(
			a =>
				a.type === "photo" ||
				a.type === "sticker"
		);

		if (photo) {
			const url =
				photo.url ||
				photo.largePreviewUrl ||
				photo.previewUrl;

			if (url)
				return url;
		}
	}

	return null;
}

function formatError(res) {
	const d = res.data;

	if (d && typeof d === "object") {
		if (
			d.detail &&
			typeof d.detail === "object" &&
			!Array.isArray(d.detail)
		) {
			return (
				d.detail.error ||
				d.error ||
				"𝐍𝐨𝐭 𝐞𝐧𝐨𝐮𝐠𝐡 𝐜𝐫𝐞𝐝𝐢𝐭𝐬 𝐫𝐢𝐠𝐡𝐭 𝐧𝐨𝐰 💔"
			);
		}

		if (typeof d.detail === "string")
			return d.detail;

		if (Array.isArray(d.detail)) {
			return d.detail
				.map(x => x.msg || x)
				.join("; ");
		}

		if (d.error)
			return d.error;

		if (d.hint)
			return d.hint;
	}

	if (res.status === 401)
		return "𝐈𝐧𝐯𝐚𝐥𝐢𝐝 𝐀𝐏𝐈 𝐤𝐞𝐲 💔";

	if (res.status === 402)
		return "𝐍𝐨𝐭 𝐞𝐧𝐨𝐮𝐠𝐡 𝐜𝐫𝐞𝐝𝐢𝐭𝐬 𝐫𝐢𝐠𝐡𝐭 𝐧𝐨𝐰 💔";

	if (res.status === 504)
		return "𝐆𝐞𝐧𝐞𝐫𝐚𝐭𝐢𝐨𝐧 𝐭𝐢𝐦𝐞𝐝 𝐨𝐮𝐭 💔";

	if (
		res.status === 502 ||
		res.status === 503
	) {
		return "𝐒𝐞𝐫𝐯𝐞𝐫 𝐢𝐬 𝐛𝐮𝐬𝐲, 𝐭𝐫𝐲 𝐚𝐠𝐚𝐢𝐧 💔";
	}

	return `𝐑𝐞𝐪𝐮𝐞𝐬𝐭 𝐟𝐚𝐢𝐥𝐞𝐝 (${res.status}) 💔`;
}

async function download(url) {
	const cacheDir = path.join(
		__dirname,
		"cache"
	);

	await fs.ensureDir(cacheDir);

	const ext = (
		url
			.split("?")[0]
			.split(".")
			.pop() || "jpg"
	).slice(0, 4);

	const filePath = path.join(
		cacheDir,
		`nanobana2_${Date.now()}.${ext}`
	);

	const file = await axios.get(url, {
		responseType: "arraybuffer",
		timeout: 120000
	});

	await fs.writeFile(
		filePath,
		Buffer.from(file.data)
	);

	return filePath;
}

async function postWithRetry(url, payload) {
	for (let attempt = 0; attempt < 6; attempt++) {
		const res = await client.post(
			url,
			payload
		);

		if (res.status !== 402)
			return res;

		const wait =
			(
				res.data &&
				res.data.retry_after_seconds
			) || 30;

		await new Promise(resolve =>
			setTimeout(
				resolve,
				Math.min(
					wait * 1000,
					90000
				)
			)
		);
	}

	return client.post(url, payload);
}

module.exports = {
	config: {
		name: "nanobanana",
		aliases: [
			"nb",
			"nb2",
			"nanobana",
			"nanobanana2"
		],
		version: "2.0",
		author: "Bokkor x69",
		countDown: 10,
		role: 0,

		shortDescription:
			"𝐆𝐞𝐧𝐞𝐫𝐚𝐭𝐞 𝐢𝐦𝐚𝐠𝐞𝐬 𝐰𝐢𝐭𝐡 𝐍𝐚𝐧𝐨 𝐁𝐚𝐧𝐚𝐧𝐚 𝐀𝐈",

		longDescription:
			"𝐆𝐞𝐧𝐞𝐫𝐚𝐭𝐞 𝐚𝐧𝐝 𝐞𝐝𝐢𝐭 𝐡𝐢𝐠𝐡-𝐪𝐮𝐚𝐥𝐢𝐭𝐲 𝐢𝐦𝐚𝐠𝐞𝐬 𝐮𝐬𝐢𝐧𝐠 𝐍𝐚𝐧𝐨 𝐁𝐚𝐧𝐚𝐧𝐚 𝟐",

		category:
			"𝐀𝐈 & 𝐈𝐌𝐀𝐆𝐄 𝐆𝐄𝐍𝐄𝐑𝐀𝐓𝐈𝐎𝐍",

		guide:
			"{pn} <prompt>\n" +
			"{pn} <prompt> --ar 16:9\n" +
			"𝐑𝐞𝐩𝐥𝐲 𝐭𝐨 𝐚𝐧 𝐢𝐦𝐚𝐠𝐞 + {pn} <prompt>"
	},

	onStart: async function ({
		api,
		event,
		args
	}) {
		const {
			threadID,
			messageID
		} = event;

		if (!args.length) {
			return api.sendMessage(
				"𝐏𝐥𝐞𝐚𝐬𝐞 𝐩𝐫𝐨𝐯𝐢𝐝𝐞 𝐚 𝐩𝐫𝐨𝐦𝐩𝐭 𝐭𝐨 𝐠𝐞𝐧𝐞𝐫𝐚𝐭𝐞 𝐚𝐧 𝐢𝐦𝐚𝐠𝐞 >𝟑 🎀",
				threadID,
				messageID
			);
		}

		const arFlag = findFlag(
			args,
			["--ar"]
		);

		const skip = new Set();

		if (
			arFlag.found &&
			arFlag.index >= 0
		) {
			skip.add(
				args[arFlag.index]
			);

			if (
				arFlag.value !== null &&
				args[arFlag.index + 1] !== undefined
			) {
				skip.add(
					args[arFlag.index + 1]
				);
			}
		}

		const prompt = args
			.filter(
				a =>
					!skip.has(a) &&
					!a.startsWith("--")
			)
			.join(" ")
			.trim();

		if (!prompt) {
			return api.sendMessage(
				"𝐏𝐥𝐞𝐚𝐬𝐞 𝐚𝐝𝐝 𝐚 𝐩𝐫𝐨𝐦𝐩𝐭 >𝟑 🎀",
				threadID,
				messageID
			);
		}

		const reference =
			extractImageUrl(event);

		const ratio = RATIOS.includes(
			(arFlag.value || "").toLowerCase()
		)
			? arFlag.value.toLowerCase()
			: "1:1";

		try {
			react(
				api,
				messageID,
				"⏳"
			);

			const payload = {
				prompt,
				model: MODEL,
				ratio,
				resolution: "2k",
				wait: true
			};

			if (reference) {
				payload.image_urls = [
					reference
				];
			}

			const res =
				await postWithRetry(
					"/api/generate",
					payload
				);

			if (res.status >= 400) {
				react(
					api,
					messageID,
					"❌"
				);

				return api.sendMessage(
					`𝐒𝐨𝐫𝐫𝐲 𝐁𝐚𝐛𝐲 >𝟑 🎀\n${formatError(res)}`,
					threadID,
					messageID
				);
			}

			const url =
				res.data?.url ||
				res.data?.thumbnail;

			if (!url) {
				react(
					api,
					messageID,
					"❌"
				);

				return api.sendMessage(
					"𝐒𝐨𝐫𝐫𝐲 𝐁𝐚𝐛𝐲 >𝟑 🎀\n𝐍𝐨 𝐢𝐦𝐚𝐠𝐞 𝐰𝐚𝐬 𝐫𝐞𝐭𝐮𝐫𝐧𝐞𝐝 💔",
					threadID,
					messageID
				);
			}

			const filePath =
				await download(url);

			await api.sendMessage(
				{
					body:
						"𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐆𝐞𝐧𝐞𝐫𝐚𝐭𝐞𝐝 𝐈𝐦𝐚𝐠𝐞 >𝟑 🎀",
					attachment:
						fs.createReadStream(
							filePath
						)
				},
				threadID,
				messageID
			);

			react(
				api,
				messageID,
				"✅"
			);

			fs.remove(filePath)
				.catch(() => {});

		}
		catch (error) {
			console.error(
				"[NANOBANANA ERROR]:",
				error?.response?.data ||
				error.message ||
				error
			);

			react(
				api,
				messageID,
				"❌"
			);

			return api.sendMessage(
				"𝐒𝐨𝐫𝐫𝐲 𝐁𝐚𝐛𝐲 >𝟑 🎀\n𝐈 𝐜𝐨𝐮𝐥𝐝𝐧'𝐭 𝐠𝐞𝐧𝐞𝐫𝐚𝐭𝐞 𝐭𝐡𝐞 𝐢𝐦𝐚𝐠𝐞 𝐫𝐢𝐠𝐡𝐭 𝐧𝐨𝐰 💔",
				threadID,
				messageID
			);
		}
	}
};