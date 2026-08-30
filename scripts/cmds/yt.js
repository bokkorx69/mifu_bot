"use strict";

const axios = require("axios");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { randomUUID } = require("crypto");

const SEARCH_API = "https://api.nazrul.run.place/nazrul/ytSearch";
const DOWNLOAD_API = "https://api.nazrul.run.place/nazrul/ytDLV2";
const API_KEY = "bokkor_x69";

module.exports = {
  config: {
    name: "yt",
    version: "3.1",
    author: "Bokkor x69",
    role: 0,

    shortDescription: {
      en: "YouTube audio and video downloader"
    },

    longDescription: {
      en: "Search YouTube and download audio or video"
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
      api.setMessageReaction(
        "⏳",
        event.messageID,
        () => {},
        true
      );

      let videoUrl;

      // Direct YouTube URL
      if (/^https?:\/\/.+/i.test(query)) {
        videoUrl = query;
      }

      // Search YouTube using API
      else {
        const searchResponse = await axios.get(
          SEARCH_API,
          {
            params: {
              query,
              limit: 5
            },
            headers: {
              "x-api-key": API_KEY
            },
            timeout: 30000
          }
        );

        const results = searchResponse.data?.results;

        if (!Array.isArray(results) || !results.length) {
          throw new Error("𝐍𝐨 𝐑𝐞𝐬𝐮𝐥𝐭 𝐅𝐨𝐮𝐧𝐝");
        }

        const video =
          results[Math.floor(Math.random() * results.length)];

        if (!video?.url) {
          throw new Error("𝐕𝐢𝐝𝐞𝐨 𝐔𝐑𝐋 𝐍𝐨𝐭 𝐅𝐨𝐮𝐧𝐝");
        }

        videoUrl = video.url;
      }

      // Download API with Fast Auto Retry
      let downloadResponse;
      let lastError;

      const MAX_RETRIES = 3;

      for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
          downloadResponse = await axios.get(
            DOWNLOAD_API,
            {
              params: {
                url: videoUrl,
                format
              },
              headers: {
                "x-api-key": API_KEY
              },
              timeout: 30000
            }
          );

          const retryData = downloadResponse.data?.data;

          if (!retryData?.downloadUrl) {
            throw new Error(
              downloadResponse.data?.message ||
              downloadResponse.data?.error ||
              "𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐔𝐑𝐋 𝐍𝐨𝐭 𝐅𝐨𝐮𝐧𝐝"
            );
          }

          // Success
          break;

        } catch (retryError) {
          lastError = retryError;

          console.error(
            `[YT RETRY] ${attempt}/${MAX_RETRIES}:`,
            retryError.response?.data || retryError.message
          );

          if (attempt === MAX_RETRIES) {
            throw lastError;
          }

          // Fast retry delay: 500ms, then 1000ms
          await new Promise(resolve =>
            setTimeout(resolve, attempt * 500)
          );
        }
      }

      const data = downloadResponse.data?.data;

      if (!data?.downloadUrl) {
        throw new Error(
          downloadResponse.data?.message ||
          downloadResponse.data?.error ||
          "𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐔𝐑𝐋 𝐍𝐨𝐭 𝐅𝐨𝐮𝐧𝐝"
        );
      }

      const ext = isAudio ? "mp3" : "mp4";

      file = path.join(
        os.tmpdir(),
        `yt-${randomUUID()}.${ext}`
      );

      // Download actual file
      const fileResponse = await axios.get(
        data.downloadUrl,
        {
          responseType: "arraybuffer",
          timeout: 180000,
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
          headers: {
            "User-Agent": "Mozilla/5.0"
          }
        }
      );

      fs.writeFileSync(file, fileResponse.data);

      if (
        !fs.existsSync(file) ||
        fs.statSync(file).size < 1000
      ) {
        throw new Error("𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐅𝐚𝐢𝐥𝐞𝐝");
      }

      api.setMessageReaction(
        "✅",
        event.messageID,
        () => {},
        true
      );

      const processTime = (
        (Date.now() - startTime) / 1000
      ).toFixed(2);

      const typeText = isAudio
        ? "𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐒𝐨𝐧𝐠 𝐁𝐚𝐛𝐲 >𝟑 🎀"
        : "𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐕𝐢𝐝𝐞𝐨 𝐁𝐚𝐛𝐲 >𝟑 🎀";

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
      if (file) {
        setTimeout(() => {
          try {
            if (fs.existsSync(file)) {
              fs.rmSync(file, { force: true });
            }
          } catch (_) {}
        }, 10000);
      }
    }
  }
};