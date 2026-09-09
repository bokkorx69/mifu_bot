const axios = require("axios");
const ytSearch = require("yt-search");
const fs = require("fs");
const path = require("path");
const { createReadStream } = require("fs");

const CACHE_DIR = path.join(__dirname, "cache");

if (!fs.existsSync(CACHE_DIR)) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
}

function cleanCache() {
  try {
    const files = fs.readdirSync(CACHE_DIR);

    for (const file of files) {
      const filePath = path.join(CACHE_DIR, file);

      try {
        fs.unlinkSync(filePath);
      } catch {}
    }

    console.log("🧹 Song cache cleaned");
  } catch (err) {
    console.log("Cache cleanup failed:", err.message);
  }
}

module.exports = {
  config: {
    name: "sing",
    version: "1.2",
    author: "Bokkor x69",
    role: 0,
    description: {
      en: "Search and download songs"
    },
    category: "audio",
    aliases: ["song", "music"]
  },

  onStart: async ({ api, args, event }) => {
    if (!args.length) {
      return api.sendMessage(
        "𝐏𝐥𝐞𝐚𝐬𝐞 𝐭𝐲𝐩𝐞 𝐚 𝐬𝐨𝐧𝐠 𝐧𝐚𝐦𝐞.",
        event.threadID,
        event.messageID
      );
    }

    const keyword = args.join(" ").trim();

    try {
      api.setMessageReaction(
        "⏳",
        event.messageID,
        () => {},
        true
      );

      // Clean old cached songs
      cleanCache();

      // YouTube Search
      let results = [];

      try {
        const search = await ytSearch(keyword);

        if (search && Array.isArray(search.videos)) {
          results = search.videos.slice(0, 1);
        }
      } catch (err) {
        console.log("Search failed:", err.message);
      }

      if (!results.length) {
        api.setMessageReaction(
          "❌",
          event.messageID,
          () => {},
          true
        );

        return api.sendMessage(
          "𝐍𝐨 𝐬𝐨𝐧𝐠𝐬 𝐟𝐨𝐮𝐧𝐝.",
          event.threadID,
          event.messageID
        );
      }

      const video = results[0];

      let audioBuffer = null;

      // Xalman API
      try {
        console.log("🔄 bokkor  API...");

        const xalmanURL =
          `https://xalman-apis.vercel.app/api/ytmp3?url=${encodeURIComponent(video.url)}`;

        const { data } = await axios.get(xalmanURL, {
          timeout: 90000,
          headers: {
            "User-Agent": "Mozilla/5.0",
            Accept: "application/json"
          }
        });

        if (data?.success && data?.url) {
          console.log("✅ bokkor API success");

          try {
            const audioResponse = await axios.get(data.url, {
              responseType: "arraybuffer",
              timeout: 90000,
              maxRedirects: 5,
              headers: {
                "User-Agent": "Mozilla/5.0",
                Accept: "audio/mpeg,audio/*,*/*"
              }
            });

            if (
              audioResponse.status >= 200 &&
              audioResponse.status < 300 &&
              audioResponse.data
            ) {
              audioBuffer = audioResponse.data;
              console.log("✅ bokkor audio fetched");
            }
          } catch (err) {
            console.log(
              "❌ bokkor audio fetch failed:",
              err.message
            );
          }
        }
      } catch (err) {
        console.log(
          "❌ bokkor API failed:",
          err.message
        );
      }

      // Core API fallback
      if (!audioBuffer) {
        try {
          console.log("🔄 Trying Core API...");

          const coreURL =
            `https://core.apis-noob-x69.rf.gd/api/sing?url=${encodeURIComponent(video.url)}`;

          const coreResponse = await axios.get(coreURL, {
            responseType: "arraybuffer",
            timeout: 90000,
            maxRedirects: 5,
            headers: {
              "User-Agent": "Mozilla/5.0",
              Accept: "audio/mpeg,audio/*,*/*"
            }
          });

          if (
            coreResponse.status >= 200 &&
            coreResponse.status < 300 &&
            coreResponse.data
          ) {
            audioBuffer = coreResponse.data;
            console.log("✅ Core API success");
          }
        } catch (err) {
          console.log(
            "❌ Core API failed:",
            err.message
          );
        }
      }

      if (!audioBuffer) {
        api.setMessageReaction(
          "❌",
          event.messageID,
          () => {},
          true
        );

        return api.sendMessage(
          "𝐒𝐨𝐧𝐠 𝐝𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐟𝐚𝐢𝐥𝐞𝐝. 😿",
          event.threadID,
          event.messageID
        );
      }

      // Save to cache
      const cacheFile = path.join(
        CACHE_DIR,
        `song_${Date.now()}.mp3`
      );

      fs.writeFileSync(
        cacheFile,
        Buffer.from(audioBuffer)
      );

      console.log("💾 Song cached:", cacheFile);

      api.setMessageReaction(
        "✅",
        event.messageID,
        () => {},
        true
      );

      // Send from cache
      return api.sendMessage(
        {
          body: "𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐒𝐨𝐧𝐠 𝐁𝐚𝐛𝐲 >𝟑 🎀",
          attachment: createReadStream(cacheFile)
        },
        event.threadID,
        (err) => {
          // Delete cache after sending
          try {
            if (fs.existsSync(cacheFile)) {
              fs.unlinkSync(cacheFile);
              console.log("🗑️ Song cache deleted");
            }
          } catch (deleteErr) {
            console.log(
              "Cache delete failed:",
              deleteErr.message
            );
          }

          if (err) {
            console.log(
              "❌ Audio send failed:",
              err.message
            );
          }
        },
        event.messageID
      );

    } catch (err) {
      console.log(
        "Sing failed:",
        err.message
      );

      api.setMessageReaction(
        "❌",
        event.messageID,
        () => {},
        true
      );

      return api.sendMessage(
        "𝐅𝐚𝐢𝐥𝐞𝐝 𝐭𝐨 𝐟𝐞𝐭𝐜𝐡 𝐚𝐮𝐝𝐢𝐨. 😿",
        event.threadID,
        event.messageID
      );
    }
  }
};