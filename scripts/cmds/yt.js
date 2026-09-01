"use strict";

const axios = require("axios");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { randomUUID } = require("crypto");

const SEARCH_API = "https://api.nazrul.run.place/nazrul/ytSearch";
const PRIMARY_DOWNLOAD_API = "https://core.apis-noob-x69.rf.gd/api/video";
const FALLBACK_DOWNLOAD_API = "https://api.nazrul.run.place/nazrul/ytDLV2";
const API_KEY = "bokkor_x69";

module.exports = {
  config: {
    name: "yt",
    version: "3.6",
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
    let usedApi = "Unknown";

    try {
      console.log("\n==============================");
      console.log("[YT] New Request");
      console.log("[YT] Query:", query);
      console.log("[YT] Mode:", isAudio ? "AUDIO MP3" : "VIDEO MP4");
      console.log("==============================");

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

        console.log("[YT] Direct URL detected");
        console.log("[YT] Video URL:", videoUrl);
      }

      // Search YouTube
      else {
        console.log("[YT] Searching via SEARCH API...");
        console.log("[YT] Search API:", SEARCH_API);

        const searchStart = Date.now();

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

        console.log(
          `[YT] Search API completed in ${(
            (Date.now() - searchStart) / 1000
          ).toFixed(2)}s`
        );

        console.log(
          "[YT] Search results:",
          Array.isArray(results) ? results.length : 0
        );

        if (!Array.isArray(results) || !results.length) {
          throw new Error("𝐍𝐨 𝐑𝐞𝐬𝐮𝐥𝐭 𝐅𝐨𝐮𝐧𝐝");
        }

        const video =
          results[Math.floor(Math.random() * results.length)];

        if (!video?.url) {
          throw new Error("𝐕𝐢𝐝𝐞𝐨 𝐔𝐑𝐋 𝐍𝐨𝐭 𝐅𝐨𝐮𝐧𝐝");
        }

        videoUrl = video.url;

        console.log("[YT] Selected Video:", video.title || "Unknown");
        console.log("[YT] Video URL:", videoUrl);
      }

      let downloadUrl = null;
      let lastError;

      // PRIMARY API
      console.log("\n[YT] Trying PRIMARY API...");
      console.log("[YT] Primary:", PRIMARY_DOWNLOAD_API);

      try {
        const primaryStart = Date.now();

        const primaryRes = await axios.get(
          PRIMARY_DOWNLOAD_API,
          {
            params: {
              url: videoUrl
            },

            headers: {
              "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",

              "Accept":
                "application/json, text/plain, */*",

              "Accept-Language":
                "en-US,en;q=0.9",

              "Referer":
                "https://core.apis-noob-x69.rf.gd/"
            },

            timeout: 30000
          }
        );

        downloadUrl = primaryRes.data?.url;

        if (downloadUrl) {
          usedApi = "PRIMARY API";

          console.log("✅ [YT] PRIMARY API USED");
          console.log(
            `[YT] Primary response time: ${(
              (Date.now() - primaryStart) / 1000
            ).toFixed(2)}s`
          );
          console.log("[YT] Download URL received");
        } else {
          console.log(
            "⚠️ [YT] PRIMARY API responded but no download URL found"
          );
        }

      } catch (primaryErr) {
        lastError = primaryErr;

        console.log("❌ [YT] PRIMARY API FAILED");
        console.error(
          "[YT] Primary Error:",
          primaryErr.response?.data || primaryErr.message
        );
      }

      // FALLBACK API
      if (!downloadUrl) {
        console.log("\n[YT] Switching to FALLBACK API...");
        console.log("[YT] Fallback:", FALLBACK_DOWNLOAD_API);

        const MAX_RETRIES = 3;

        for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
          try {
            console.log(
              `[YT] FALLBACK Attempt ${attempt}/${MAX_RETRIES}`
            );

            const fallbackStart = Date.now();

            const fallbackRes = await axios.get(
              FALLBACK_DOWNLOAD_API,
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

            downloadUrl =
              fallbackRes.data?.data?.downloadUrl;

            if (downloadUrl) {
              usedApi = `FALLBACK API (Attempt ${attempt})`;

              console.log("✅ [YT] FALLBACK API USED");
              console.log(
                `[YT] Fallback response time: ${(
                  (Date.now() - fallbackStart) / 1000
                ).toFixed(2)}s`
              );
              console.log("[YT] Download URL received");

              break;
            }

            console.log(
              "⚠️ [YT] Fallback API returned no download URL"
            );

          } catch (retryError) {
            lastError = retryError;

            console.log(
              `❌ [YT] FALLBACK FAILED (${attempt}/${MAX_RETRIES})`
            );

            console.error(
              "[YT] Fallback Error:",
              retryError.response?.data ||
              retryError.message
            );

            if (attempt === MAX_RETRIES) {
              throw lastError;
            }

            console.log(
              `[YT] Retrying after ${attempt * 500}ms...`
            );

            await new Promise(
              resolve =>
                setTimeout(resolve, attempt * 500)
            );
          }
        }
      }

      if (!downloadUrl) {
        throw new Error(
          "𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐔𝐑𝐋 𝐍𝐨𝐭 𝐅𝐨𝐮𝐧𝐝"
        );
      }

      console.log("\n==============================");
      console.log(`🚀 [YT] API USED: ${usedApi}`);
      console.log("==============================\n");

      const ext = isAudio ? "mp3" : "mp4";

      file = path.join(
        os.tmpdir(),
        `yt-${randomUUID()}.${ext}`
      );

      // Download actual file
      console.log("[YT] Downloading media file...");
      console.log("[YT] Output:", file);

      const downloadStart = Date.now();

      const fileResponse = await axios.get(
        downloadUrl,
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

      const fileSize = fs.existsSync(file)
        ? fs.statSync(file).size
        : 0;

      console.log(
        `[YT] Download completed in ${(
          (Date.now() - downloadStart) / 1000
        ).toFixed(2)}s`
      );

      console.log(
        `[YT] File size: ${(fileSize / 1024 / 1024).toFixed(2)} MB`
      );

      if (!fs.existsSync(file) || fileSize < 1000) {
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

      console.log("\n================================");
      console.log("🎉 [YT] REQUEST COMPLETED");
      console.log(`[YT] API Used: ${usedApi}`);
      console.log(`[YT] Total Time: ${processTime}s`);
      console.log("================================\n");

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
      console.error("\n❌ [YT ERROR]");
      console.error(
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
              console.log("[YT] Temporary file deleted");
            }
          } catch (_) {}
        }, 10000);
      }
    }
  }
};