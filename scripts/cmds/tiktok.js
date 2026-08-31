"use strict";

const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
	config: {
		name: "tiktok",
		version: "1.1.0",
		role: 0,
		countDown: 5,
		author: "Bokkor x69",
		shortDescription: "Search TikTok videos",
		hasPrefix: false,
		category: "VIDEO",
		aliases: ["tik"],
		usage: "tiktok <search>",
		cooldown: 5
	},

	onStart: async function ({
		api,
		event,
		args
	}) {
		let filePath = null;

		try {
			/* =========================================
			   LOADING REACTION
			========================================= */

			api.setMessageReaction(
				"⏳",
				event.messageID,
				() => {},
				true
			);

			const query =
				args.join(" ").trim();

			if (!query) {
				api.setMessageReaction(
					"❌",
					event.messageID,
					() => {},
					true
				);

				return api.sendMessage(
					"𝐔𝐬𝐚𝐠𝐞: 𝐭𝐢𝐤𝐭𝐨𝐤 <𝐬𝐞𝐚𝐫𝐜𝐡>",
					event.threadID,
					event.messageID
				);
			}

			/* =========================================
			   API REQUEST
			========================================= */

			const API_URL =
				"https://core.apis-noob-x69.rf.gd/api/tiktok";

			const response =
				await axios.get(
					API_URL,
					{
						params: {
							q: query,
							limit: 1,
							lang: "en"
						},

						timeout: 15000,

						headers: {
							Accept:
								"application/json",

							"User-Agent":
								"Mozilla/5.0"
						}
					}
				);

			const data =
				response.data;

			/* =========================================
			   CHECK API RESPONSE
			========================================= */

			if (
				data?.status !== "success" ||
				!Array.isArray(
					data?.response
				) ||
				!data.response.length
			) {
				api.setMessageReaction(
					"❌",
					event.messageID,
					() => {},
					true
				);

				return api.sendMessage(
					"𝐍𝐨 𝐯𝐢𝐝𝐞𝐨 𝐟𝐨𝐮𝐧𝐝 𝐟𝐨𝐫 𝐲𝐨𝐮𝐫 𝐬𝐞𝐚𝐫𝐜𝐡. ❌",
					event.threadID,
					event.messageID
				);
			}

			const video =
				data.response[0];

			const videoUrl =
				video.video;

			if (!videoUrl) {
				api.setMessageReaction(
					"❌",
					event.messageID,
					() => {},
					true
				);

				return api.sendMessage(
					"𝐕𝐢𝐝𝐞𝐨 𝐔𝐑𝐋 𝐧𝐨𝐭 𝐟𝐨𝐮𝐧𝐝. ❌",
					event.threadID,
					event.messageID
				);
			}

			/* =========================================
			   CACHE DIRECTORY
			========================================= */

			const cacheDir =
				path.join(
					__dirname,
					"cache"
				);

			await fs.ensureDir(
				cacheDir
			);

			filePath =
				path.join(
					cacheDir,
					`tiktok_${Date.now()}_${Math.random()
						.toString(36)
						.slice(2)}.mp4`
				);

			/* =========================================
			   DOWNLOAD STREAM
			========================================= */

			const videoResponse =
				await axios.get(
					videoUrl,
					{
						responseType:
							"stream",

						timeout:
							60000,

						maxContentLength:
							100 * 1024 * 1024,

						maxBodyLength:
							100 * 1024 * 1024,

						headers: {
							"User-Agent":
								"Mozilla/5.0",

							Accept:
								"video/mp4,*/*"
						}
					}
				);

			const writer =
				fs.createWriteStream(
					filePath
				);

			videoResponse.data.pipe(
				writer
			);

			await new Promise(
				(resolve, reject) => {
					writer.on(
						"finish",
						resolve
					);

					writer.on(
						"error",
						reject
					);

					videoResponse.data.on(
						"error",
						reject
					);
				}
			);

			/* =========================================
			   SUCCESS REACTION
			========================================= */

			api.setMessageReaction(
				"✅",
				event.messageID,
				() => {},
				true
			);

			/* =========================================
			   MESSAGE
			========================================= */

			const body =
				"𝐇𝐄𝐑𝐄 𝐘𝐎𝐔𝐑 𝐕𝐈𝐃𝐄𝐎 𝐁𝐀𝐁𝐘 >𝟑 🎀";

			/* =========================================
			   SEND
			========================================= */

			return api.sendMessage(
				{
					body,

					attachment:
						fs.createReadStream(
							filePath
						)
				},

				event.threadID,

				() => {
					try {
						if (
							filePath &&
							fs.existsSync(
								filePath
							)
						) {
							fs.unlinkSync(
								filePath
							);
						}
					} catch (
						cleanupError
					) {
						console.error(
							"Cache cleanup error:",
							cleanupError
						);
					}
				},

				event.messageID
			);

		} catch (error) {
			console.error(
				"[TIKTOK ERROR]",
				error.response?.data ||
					error.message
			);

			/* =========================================
			   CLEANUP
			========================================= */

			if (
				filePath &&
				fs.existsSync(
					filePath
				)
			) {
				try {
					fs.unlinkSync(
						filePath
					);
				} catch {}
			}

			api.setMessageReaction(
				"❌",
				event.messageID,
				() => {},
				true
			);

			return api.sendMessage(
				"𝐓𝐢𝐤𝐓𝐨𝐤 𝐯𝐢𝐝𝐞𝐨 𝐝𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐟𝐚𝐢𝐥𝐞𝐝. ❌\n\n𝐏𝐥𝐞𝐚𝐬𝐞 𝐭𝐫𝐲 𝐚𝐠𝐚𝐢𝐧.",
				event.threadID,
				event.messageID
			);
		}
	}
};