"use strict";

const axios = require("axios");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { randomUUID } = require("crypto");

// ==========================================
// NAZRUL APIs
// ==========================================

const SEARCH_API = "https://api.nazrul.run.place/nazrul/ytSearch";

const NAZRUL_DOWNLOAD_API =
  "https://api.nazrul.run.place/nazrul/ytDLV2";

const NAZRUL_API_KEY =
  "bokkor_x69";

// ==========================================
// CORE FALLBACK APIs
// ==========================================

const VIDEO_API =
  "https://core.apis-noob-x69.rf.gd/api/video";

const AUDIO_API =
  "https://core.apis-noob-x69.rf.gd/api/sing";

// Search API key
const SEARCH_API_KEY = "bokkor_x69";

module.exports = {
  config: {
    name: "yt",
    version: "5.1",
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
      en:
        "{pn} -a <song name>\n" +
        "{pn} -v <video name>\n\n" +
        "Example:\n" +
        "{pn} -a Bichadna X Ishq\n" +
        "{pn} -v Bichadna X Ishq"
    }
  },

  onStart: async function ({
    api,
    event,
    message,
    args
  }) {
    const startTime = Date.now();

    const mode = args[0]?.toLowerCase();
    const query = args.slice(1).join(" ").trim();

    // ==========================================
    // HELP
    // ==========================================

    if (!mode || !query) {
      return message.reply(
        "𝐘𝐓 𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝𝐞𝐫\n\n" +
        "𝐲𝐭 -𝐚 <𝐬𝐨𝐧𝐠 𝐧𝐚𝐦𝐞>\n" +
        "𝐲𝐭 -𝐯 <𝐯𝐢𝐝𝐞𝐨 𝐧𝐚𝐦𝐞>"
      );
    }

    // ==========================================
    // INVALID MODE
    // ==========================================

    if (!["-a", "-v"].includes(mode)) {
      return message.reply(
        "𝐈𝐧𝐯𝐚𝐥𝐢𝐝 𝐌𝐨𝐝𝐞\n\n" +
        "𝐲𝐭 -𝐚 <𝐬𝐨𝐧𝐠 𝐧𝐚𝐦𝐞>\n" +
        "𝐲𝐭 -𝐯 <𝐯𝐢𝐝𝐞𝐨 𝐧𝐚𝐦𝐞>"
      );
    }

    const isAudio = mode === "-a";

    let file = null;
    let videoUrl = null;
    let title = "YouTube";

    try {
      console.log("\n==============================");
      console.log("[YT] New Request");
      console.log("[YT] Query:", query);
      console.log(
        "[YT] Mode:",
        isAudio ? "AUDIO" : "VIDEO"
      );
      console.log("==============================");

      // ==========================================
      // REACTION
      // ==========================================

      api.setMessageReaction(
        "⏳",
        event.messageID,
        () => {},
        true
      );

      // ==========================================
      // DIRECT YOUTUBE URL
      // ==========================================

      if (/^https?:\/\/.+/i.test(query)) {
        videoUrl = query;

        console.log(
          "[YT] Direct URL detected"
        );

        console.log(
          "[YT] URL:",
          videoUrl
        );
      }

      // ==========================================
      // NAZRUL SEARCH
      // ==========================================

      else {
        console.log(
          "\n[YT] Searching YouTube..."
        );

        console.log(
          "[YT] Search API:",
          SEARCH_API
        );

        const searchResponse =
          await axios.get(
            SEARCH_API,
            {
              params: {
                query: query,
                limit: 5
              },

              headers: {
                "x-api-key":
                  SEARCH_API_KEY,

                "User-Agent":
                  "Mozilla/5.0"
              },

              timeout: 30000
            }
          );

        const results =
          searchResponse.data?.results;

        console.log(
          "[YT] Search Results:",
          Array.isArray(results)
            ? results.length
            : 0
        );

        if (
          !Array.isArray(results) ||
          !results.length
        ) {
          throw new Error(
            "𝐍𝐨 𝐑𝐞𝐬𝐮𝐥𝐭 𝐅𝐨𝐮𝐧𝐝"
          );
        }

        // Find first valid YouTube result
        const video =
          results.find(
            item =>
              item &&
              typeof item.url ===
                "string" &&
              /^https?:\/\//i.test(
                item.url
              )
          );

        if (!video) {
          throw new Error(
            "𝐕𝐢𝐝𝐞𝐨 𝐔𝐑𝐋 𝐍𝐨𝐭 𝐅𝐨𝐮𝐧𝐝"
          );
        }

        videoUrl = video.url;

        title =
          video.title ||
          "YouTube";

        console.log(
          "[YT] Selected:",
          title
        );

        console.log(
          "[YT] URL:",
          videoUrl
        );
      }

      // ==========================================
      // TEMP FILE
      // ==========================================

      file = path.join(
        os.tmpdir(),
        `yt-${randomUUID()}${
          isAudio ? ".mp3" : ".mp4"
        }`
      );

      // ==========================================
      // PRIMARY
      // NAZRUL ytDLV2
      // ==========================================

      try {
        console.log(
          "\n================================"
        );

        console.log(
          "[YT] PRIMARY: NAZRUL ytDLV2"
        );

        console.log(
          "================================"
        );

        console.log(
          "[YT] API:",
          NAZRUL_DOWNLOAD_API
        );

        console.log(
          "[YT] Format:",
          isAudio
            ? "mp3"
            : "video"
        );

        console.log(
          "[YT] Stream:",
          true
        );

        console.log(
          "[YT] URL:",
          videoUrl
        );

        const nazrulStart =
          Date.now();

        const nazrulResponse =
          await axios.get(
            NAZRUL_DOWNLOAD_API,
            {
              params: {
                url: videoUrl,
                format: isAudio
                  ? "mp3"
                  : "video",
                stream: true
              },

              headers: {
                "x-api-key":
                  NAZRUL_API_KEY,

                "User-Agent":
                  "Mozilla/5.0"
              },

              responseType: "stream",

              timeout: 180000,

              maxContentLength:
                Infinity,

              maxBodyLength:
                Infinity,

              validateStatus:
                status =>
                  status >= 200 &&
                  status < 300
            }
          );

        console.log(
          "[YT] Nazrul Status:",
          nazrulResponse.status
        );

        await new Promise(
          (resolve, reject) => {
            const writer =
              fs.createWriteStream(
                file
              );

            nazrulResponse.data.pipe(
              writer
            );

            writer.on(
              "finish",
              resolve
            );

            writer.on(
              "error",
              reject
            );

            nazrulResponse.data.on(
              "error",
              reject
            );
          }
        );

        const fileSize =
          fs.existsSync(file)
            ? fs.statSync(file).size
            : 0;

        console.log(
          `[YT] Nazrul Time: ${(
            (Date.now() -
              nazrulStart) /
            1000
          ).toFixed(2)}s`
        );

        console.log(
          `[YT] Nazrul Size: ${(
            fileSize /
            1024 /
            1024
          ).toFixed(2)} MB`
        );

        if (
          !fs.existsSync(file) ||
          fileSize < 1000
        ) {
          throw new Error(
            "Nazrul returned invalid media"
          );
        }

        console.log(
          "[YT] ✅ Nazrul SUCCESS"
        );
      }

      // ==========================================
      // NAZRUL FAILED
      // CORE FALLBACK
      // ==========================================

      catch (nazrulError) {
        console.error(
          "\n[YT] ❌ NAZRUL FAILED"
        );

        console.error(
          nazrulError.response?.data ||
          nazrulError.message
        );

        // Delete invalid file
        if (
          file &&
          fs.existsSync(file)
        ) {
          try {
            fs.rmSync(file, {
              force: true
            });
          } catch (_) {}
        }

        console.log(
          "\n================================"
        );

        console.log(
          "[YT] FALLBACK: CORE API"
        );

        console.log(
          "================================"
        );

        // ========================================
        // AUDIO FALLBACK
        // ========================================

        if (isAudio) {
          console.log(
            "[YT] Fallback Audio API:",
            AUDIO_API
          );

          const audioUrl =
            `${AUDIO_API}?url=${encodeURIComponent(
              videoUrl
            )}`;

          console.log(
            "[YT] Audio URL:",
            audioUrl
          );

          const fallbackStart =
            Date.now();

          const audioResponse =
            await axios.get(
              audioUrl,
              {
                responseType:
                  "stream",

                timeout: 180000,

                maxContentLength:
                  Infinity,

                maxBodyLength:
                  Infinity,

                headers: {
                  "User-Agent":
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36",

                  "Accept":
                    "audio/mpeg,audio/mp4,audio/*,*/*",

                  "Accept-Encoding":
                    "identity"
                },

                validateStatus:
                  status =>
                    status >= 200 &&
                    status < 300
              }
            );

          await new Promise(
            (resolve, reject) => {
              const writer =
                fs.createWriteStream(
                  file
                );

              audioResponse.data.pipe(
                writer
              );

              writer.on(
                "finish",
                resolve
              );

              writer.on(
                "error",
                reject
              );

              audioResponse.data.on(
                "error",
                reject
              );
            }
          );

          const fileSize =
            fs.existsSync(file)
              ? fs.statSync(file).size
              : 0;

          console.log(
            `[YT] Fallback Audio Time: ${(
              (Date.now() -
                fallbackStart) /
              1000
            ).toFixed(2)}s`
          );

          console.log(
            `[YT] Fallback Audio Size: ${(
              fileSize /
              1024 /
              1024
            ).toFixed(2)} MB`
          );

          if (
            !fs.existsSync(file) ||
            fileSize < 1000
          ) {
            throw new Error(
              "𝐀𝐮𝐝𝐢𝐨 𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐅𝐚𝐢𝐥𝐞𝐝"
            );
          }

          console.log(
            "[YT] ✅ Core Audio SUCCESS"
          );
        }

        // ========================================
        // VIDEO FALLBACK
        // ========================================

        else {
          console.log(
            "[YT] Fallback Video API:",
            VIDEO_API
          );

          const videoResponse =
            await axios.get(
              VIDEO_API,
              {
                params: {
                  url: videoUrl
                },

                headers: {
                  "User-Agent":
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36",

                  "Accept":
                    "application/json, text/plain, */*"
                },

                timeout: 60000
              }
            );

          const data =
            videoResponse.data;

          console.log(
            "[YT] Core Status:",
            data?.status
          );

          console.log(
            "[YT] Core Title:",
            data?.title ||
              title
          );

          console.log(
            "[YT] Core Quality:",
            data?.quality
          );

          console.log(
            "[YT] Core Extension:",
            data?.ext
          );

          if (data?.title) {
            title = data.title;
          }

          let downloadUrl =
            null;

          // ========================================
          // MAIN URL
          // ========================================

          if (
            data?.status === true &&
            typeof data?.url ===
              "string" &&
            data.url.startsWith(
              "http"
            )
          ) {
            downloadUrl =
              data.url;
          }

          // ========================================
          // FORMATS
          // ========================================

          if (
            !downloadUrl &&
            Array.isArray(
              data?.formats
            )
          ) {
            const mp4Format =
              data.formats.find(
                item =>
                  item?.ext ===
                    "mp4" &&
                  item?.url &&
                  item?.vcodec &&
                  item.vcodec !==
                    "none"
              );

            if (
              mp4Format?.url
            ) {
              downloadUrl =
                mp4Format.url;
            }
          }

          if (!downloadUrl) {
            throw new Error(
              "𝐕𝐢𝐝𝐞𝐨 𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐔𝐑𝐋 𝐍𝐨𝐭 𝐅𝐨𝐮𝐧𝐝"
            );
          }

          console.log(
            "[YT] Core Download URL received"
          );

          const fallbackStart =
            Date.now();

          const fileResponse =
            await axios.get(
              downloadUrl,
              {
                responseType:
                  "stream",

                timeout: 180000,

                maxContentLength:
                  Infinity,

                maxBodyLength:
                  Infinity,

                headers: {
                  "User-Agent":
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36",

                  "Accept":
                    "video/mp4,video/*,*/*",

                  "Accept-Encoding":
                    "identity",

                  "Referer":
                    "https://www.youtube.com/"
                },

                validateStatus:
                  status =>
                    status >= 200 &&
                    status < 300
              }
            );

          await new Promise(
            (resolve, reject) => {
              const writer =
                fs.createWriteStream(
                  file
                );

              fileResponse.data.pipe(
                writer
              );

              writer.on(
                "finish",
                resolve
              );

              writer.on(
                "error",
                reject
              );

              fileResponse.data.on(
                "error",
                reject
              );
            }
          );

          const fileSize =
            fs.existsSync(file)
              ? fs.statSync(file).size
              : 0;

          console.log(
            `[YT] Fallback Video Time: ${(
              (Date.now() -
                fallbackStart) /
              1000
            ).toFixed(2)}s`
          );

          console.log(
            `[YT] Fallback Video Size: ${(
              fileSize /
              1024 /
              1024
            ).toFixed(2)} MB`
          );

          if (
            !fs.existsSync(file) ||
            fileSize < 1000
          ) {
            throw new Error(
              "𝐕𝐢𝐝𝐞𝐨 𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐅𝐚𝐢𝐥𝐞𝐝"
            );
          }

          console.log(
            "[YT] ✅ Core Video SUCCESS"
          );
        }
      }

      // ==========================================
      // SUCCESS
      // ==========================================

      api.setMessageReaction(
        "✅",
        event.messageID,
        () => {},
        true
      );

      const processTime =
        (
          (Date.now() -
            startTime) /
          1000
        ).toFixed(2);

      console.log(
        "\n================================"
      );

      console.log(
        "🎉 [YT] REQUEST COMPLETED"
      );

      console.log(
        "[YT] Mode:",
        isAudio
          ? "AUDIO"
          : "VIDEO"
      );

      console.log(
        "[YT] Title:",
        title
      );

      console.log(
        "[YT] Total Time:",
        processTime + "s"
      );

      console.log(
        "================================\n"
      );

      const typeText =
        isAudio
          ? "𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐒𝐨𝐧𝐠 𝐁𝐚𝐛𝐲 >𝟑 🎀"
          : "𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐕𝐢𝐝𝐞𝐨 𝐁𝐚𝐛𝐲 >𝟑 🎀";

      await message.reply({
        body:
          `${typeText}\n\n` +
          `⚡ 𝐏𝐫𝐨𝐜𝐞𝐬𝐬 𝐓𝐢𝐦𝐞: ${processTime}s`,

        attachment:
          fs.createReadStream(
            file
          )
      });
    }

    // ==========================================
    // FINAL ERROR
    // ==========================================

    catch (error) {
      console.error(
        "\n❌ [YT ERROR]"
      );

      console.error(
        error.response?.data ||
        error.message
      );

      try {
        api.setMessageReaction(
          "❌",
          event.messageID,
          () => {},
          true
        );
      } catch (_) {}

      let errorMessage =
        error.response?.data
          ?.message ||
        error.response?.data
          ?.error ||
        error.message ||
        "Unknown Error";

      if (
        error.response?.status ===
        403
      ) {
        errorMessage =
          "𝐌𝐞𝐝𝐢𝐚 𝐬𝐞𝐫𝐯𝐞𝐫 𝐫𝐞𝐭𝐮𝐫𝐧𝐞𝐝 𝟒𝟎𝟑";
      }

      if (
        error.response?.status ===
        404
      ) {
        errorMessage =
          "𝐀𝐏𝐈 𝐄𝐧𝐝𝐩𝐨𝐢𝐧𝐭 𝐍𝐨𝐭 𝐅𝐨𝐮𝐧𝐝";
      }

      return message.reply(
        `❌ 𝐅𝐚𝐢𝐥𝐞𝐝\n\n${errorMessage}`
      );
    }

    // ==========================================
    // DELETE TEMP FILE
    // ==========================================

    finally {
      if (file) {
        setTimeout(() => {
          try {
            if (
              fs.existsSync(file)
            ) {
              fs.rmSync(file, {
                force: true
              });

              console.log(
                "[YT] Temporary file deleted"
              );
            }
          } catch (_) {}
        }, 10000);
      }
    }
  }
};