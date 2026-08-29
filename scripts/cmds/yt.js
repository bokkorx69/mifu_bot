"use strict";

const axios = require("axios");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { randomUUID } = require("crypto");
const ytSearch = require("yt-search");

const API_URL = "https://api.nazrul.run.place/nazrul/ytDLV2";
const API_KEY =
  "napi_00109790837e441b30b52b93d0ae01b6d570cfb42108c139785d1a5ad2153f80";

module.exports = {
  config: {
    name: "yt",
    version: "2.6",
    author: "Bokkor x69",
    role: 0,
    shortDescription: {
      en: "YouTube audio and video downloader"
    },
    longDescription: {
      en: "Search and download YouTube audio or video"
    },
    category: "media",
    guide: {
      en: "{pn} -a <song name>\n{pn} -v <video name>"
    }
  },

  onStart: async function ({ api, event, message, args }) {
    const startTime = Date.now();

    const mode = args[0]?.toLowerCase();
    const query = args.slice(1).join(" ").trim();

    if (!mode || !query) {
      return message.reply(
        "𝐘𝐓 𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝𝐞𝐫\n\n" +
        "𝐲𝐭 -𝐚 <𝐬𝐨𝐧𝐠 𝐧𝐚𝐦𝐞>\n" +
        "𝐲𝐭 -𝐯 <𝐯𝐢𝐝𝐞𝐨 𝐧𝐚𝐦𝐞>"
      );
    }

    if (!["-a", "-v"].includes(mode)) {
      return message.reply(
        "𝐈𝐧𝐯𝐚𝐥𝐢𝐝 𝐌𝐨𝐝𝐞\n\n" +
        "𝐲𝐭 -𝐚 <𝐬𝐨𝐧𝐠 𝐧𝐚𝐦𝐞>\n" +
        "𝐲𝐭 -𝐯 <𝐯𝐢𝐝𝐞𝐨 𝐧𝐚𝐦𝐞>"
      );
    }

    const isAudio = mode === "-a";
    const format = isAudio ? "mp3" : "";

    let file;

    try {
      // Processing reaction
      api.setMessageReaction(
        "⏳",
        event.messageID,
        () => {},
        true
      );

      let videoUrl = query;

      // YouTube search
      if (!/^https?:\/\/.+/i.test(query)) {
        const searchResult = await ytSearch(query);

        if (!searchResult?.videos?.length) {
          throw new Error("𝐍𝐨 𝐑𝐞𝐬𝐮𝐥𝐭 𝐅𝐨𝐮𝐧𝐝");
        }

        const video = searchResult.videos[0];
        videoUrl = video.url;
      }

      // API request
      const response = await axios.get(API_URL, {
        params: {
          url: videoUrl,
          format
        },
        headers: {
          "x-api-key": API_KEY
        },
        timeout: 60000
      });

      const data = response.data?.data;

      if (!data?.downloadUrl) {
        throw new Error(
          response.data?.message ||
          response.data?.error ||
          "𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐔𝐑𝐋 𝐍𝐨𝐭 𝐅𝐨𝐮𝐧𝐝"
        );
      }

      const ext = isAudio ? "mp3" : "mp4";

      file = path.join(
        os.tmpdir(),
        `yt-${randomUUID()}.${ext}`
      );

      // Download file
      const dl = await axios.get(data.downloadUrl, {
        responseType: "arraybuffer",
        timeout: 180000,
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
        headers: {
          "User-Agent": "Mozilla/5.0"
        }
      });

      fs.writeFileSync(file, dl.data);

      // Validate file
      if (
        !fs.existsSync(file) ||
        fs.statSync(file).size < 1000
      ) {
        throw new Error("𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐅𝐚𝐢𝐥𝐞𝐝");
      }

      // Success reaction
      api.setMessageReaction(
        "✅",
        event.messageID,
        () => {},
        true
      );

      const processTime = (
        (Date.now() - startTime) /
        1000
      ).toFixed(2);

      const typeText = isAudio
        ? "𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐒𝐨𝐧𝐠 𝐁𝐚𝐛𝐲 >𝟑 🎀"
        : "𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐕𝐢𝐝𝐞𝐨 𝐁𝐚𝐛𝐲 >𝟑 🎀";

      // Final message
      await message.reply({
        body:
          `${typeText}\n\n` +
          `⚡ 𝐏𝐫𝐨𝐜𝐞𝐬𝐬 𝐓𝐢𝐦𝐞: ${processTime}s`,
        attachment: fs.createReadStream(file)
      });

    } catch (error) {
      console.error(
        "[YT ERROR]",
        error.response?.data || error.message
      );

      // Error reaction
      try {
        api.setMessageReaction(
          "❌",
          event.messageID,
          () => {},
          true
        );
      } catch (_) {}

      return message.reply(
        `❌ 𝐅𝐚𝐢𝐥𝐞𝐝\n\n${
          error.response?.data?.message ||
          error.response?.data?.error ||
          error.message
        }`
      );

    } finally {
      // Auto cleanup
      if (file) {
        setTimeout(() => {
          try {
            if (fs.existsSync(file)) {
              fs.unlinkSync(file);
            }
          } catch (_) {}
        }, 15000);
      }
    }
  }
};