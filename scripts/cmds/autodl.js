
const axios = require("axios");
const fs = require("fs");
const { pipeline } = require("stream/promises");

const primaryApiUrl =
  "https://core.apis-noob-x69.rf.gd/api/alldl3?url=";

const directApiUrl =
  "https://core.apis-noob-x69.rf.gd/api/alldl2?url=";

const jsonApiUrl =
  "https://core.apis-noob-x69.rf.gd/api/alldl?url=";

const fallbackApiUrl =
  "https://noobs-api.top/dipto/alldl?url=";

const firstApiUrl =
  "https://www.noobs-api.pro.bd/m/alldl?url=";

const settingsPath =
  __dirname + "/autolink.json";

if (!fs.existsSync(settingsPath)) {
  fs.writeFileSync(
    settingsPath,
    JSON.stringify({})
  );
}

function extractMediaUrl(data) {
  const response = data?.response;

  if (!response || typeof response !== "string") {
    return null;
  }

  const markdownMatch = response.match(
    /\]\((https?:\/\/[^)]+)\)/i
  );

  if (markdownMatch) {
    return markdownMatch[1];
  }

  const urlMatch = response.match(
    /https?:\/\/[^\s\]"')]+/i
  );

  return urlMatch ? urlMatch[0] : null;
}

module.exports = {
  config: {
    name: "autodl",
    aliases: ["autodownload", "autolink"],
    version: "2.1.0",
    author: "404 & Bokkor x69",
    countDown: 0,
    role: 0,

    description: {
      en: "Auto download media from supported social media links"
    },

    category: "media",

    guide: {
      en: "{pn} on\n{pn} off"
    }
  },

  onStart: async function ({
    api,
    event,
    args
  }) {
    let settings = {};

    try {
      settings = JSON.parse(
        fs.readFileSync(
          settingsPath,
          "utf8"
        )
      );
    } catch {}

    const action =
      args[0]?.toLowerCase();

    if (action === "on") {
      settings[event.threadID] = true;

      fs.writeFileSync(
        settingsPath,
        JSON.stringify(
          settings,
          null,
          2
        )
      );

      return api.sendMessage(
        "✅ 𝐀𝐮𝐭𝐨 𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐄𝐧𝐚𝐛𝐥𝐞𝐝",
        event.threadID,
        event.messageID
      );
    }

    if (action === "off") {
      settings[event.threadID] = false;

      fs.writeFileSync(
        settingsPath,
        JSON.stringify(
          settings,
          null,
          2
        )
      );

      return api.sendMessage(
        "❌ 𝐀𝐮𝐭𝐨 𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐃𝐢𝐬𝐚𝐛𝐥𝐞𝐝",
        event.threadID,
        event.messageID
      );
    }

    return api.sendMessage(
      "📥 𝐔𝐬𝐚𝐠𝐞:\n\n" +
      "➜ 𝐚𝐮𝐭𝐨𝐝𝐥 𝐨𝐧\n" +
      "➜ 𝐚𝐮𝐭𝐨𝐝𝐥 𝐨𝐟𝐟",
      event.threadID,
      event.messageID
    );
  },

  onChat: async function ({
    api,
    event
  }) {
    let videoPath = null;

    try {
      if (!event.body) return;

      let settings = {};

      try {
        settings = JSON.parse(
          fs.readFileSync(
            settingsPath,
            "utf8"
          )
        );
      } catch {}

      if (!settings[event.threadID]) {
        return;
      }

      const link = event.body.trim();

      const supportedLinks = [
        "https://youtube.com/",
        "https://www.youtube.com/",
        "https://youtu.be/",

        "https://facebook.com/",
        "https://www.facebook.com/",
        "https://m.facebook.com/",
        "https://fb.watch/",

        "https://instagram.com/",
        "https://www.instagram.com/",

        "https://tiktok.com/",
        "https://www.tiktok.com/",
        "https://vt.tiktok.com/",
        "https://vm.tiktok.com/",

        "https://x.com/",
        "https://www.x.com/",
        "https://twitter.com/",
        "https://www.twitter.com/",

        "https://tumblr.com/",
        "https://www.tumblr.com/",

        "https://threads.net/",
        "https://www.threads.net/",

        "https://terabox.com/",
        "https://www.terabox.com/",
        "https://teraboxapp.com/",
        "https://www.teraboxapp.com/",

        "https://spotify.com/",
        "https://www.spotify.com/",
        "https://open.spotify.com/",

        "https://soundcloud.com/",
        "https://www.soundcloud.com/",

        "https://snapchat.com/",
        "https://www.snapchat.com/",

        "https://reddit.com/",
        "https://www.reddit.com/",
        "https://redd.it/",

        "https://pinterest.com/",
        "https://www.pinterest.com/",
        "https://pin.it/",

        "https://linkedin.com/",
        "https://www.linkedin.com/",

        "https://kuaishou.com/",
        "https://www.kuaishou.com/",

        "https://kwai.com/",
        "https://www.kwai.com/",

        "https://douyin.com/",
        "https://www.douyin.com/",

        "https://dailymotion.com/",
        "https://www.dailymotion.com/",

        "https://capcut.com/",
        "https://www.capcut.com/",

        "https://bsky.app/"
      ];

      if (
        !supportedLinks.some(url =>
          link.startsWith(url)
        )
      ) {
        return;
      }

      api.setMessageReaction(
        "⏳",
        event.messageID,
        () => {},
        true
      );

      const cacheDir =
        __dirname + "/cache";

      if (!fs.existsSync(cacheDir)) {
        fs.mkdirSync(
          cacheDir,
          {
            recursive: true
          }
        );
      }

      videoPath =
        `${cacheDir}/${event.messageID}.mp4`;

      /*
       * =====================================
       * SEQUENTIAL VALID API SYSTEM
       * =====================================
       */

      const encodedUrl = encodeURIComponent(link);

      const apiList = [
        {
          name: "NOOBS PRO",
          type: "url",
          url: firstApiUrl + encodedUrl
        },
        {
          name: "ALLDL3",
          type: "url",
          url: primaryApiUrl + encodedUrl
        },
        {
          name: "ALLDL2",
          type: "stream",
          url: directApiUrl + encodedUrl
        },
        {
          name: "ALLDL",
          type: "url",
          url: jsonApiUrl + encodedUrl
        },
        {
          name: "NOOBS",
          type: "url",
          url: fallbackApiUrl + encodedUrl
        }
      ];

      let downloaded = false;
      const apiErrors = [];

      const isValidMediaResponse = (response) => {
        if (
          !response ||
          response.status !== 200 ||
          !response.data
        ) {
          return false;
        }

        const contentType =
          String(
            response.headers?.["content-type"] || ""
          ).toLowerCase();

        if (
          contentType.includes("text/html") ||
          contentType.includes("application/json") ||
          contentType.includes("text/plain")
        ) {
          return false;
        }

        return true;
      };

      const downloadStream = async (
        stream,
        destination
      ) => {
        if (
          !stream ||
          typeof stream.pipe !== "function"
        ) {
          throw new Error("Invalid media stream");
        }

        await pipeline(
          stream,
          fs.createWriteStream(destination)
        );

        if (
          !fs.existsSync(destination) ||
          fs.statSync(destination).size === 0
        ) {
          throw new Error("Downloaded media is empty");
        }
      };

      for (const currentApi of apiList) {
        const tempPath = `${videoPath}.part`;

        try {
          try {
            if (fs.existsSync(tempPath)) {
              fs.unlinkSync(tempPath);
            }

            if (fs.existsSync(videoPath)) {
              fs.unlinkSync(videoPath);
            }
          } catch {}

          if (currentApi.type === "stream") {
            const res = await axios.get(
              currentApi.url,
              {
                responseType: "stream",
                timeout: 60000,

                headers: {
                  "User-Agent": "Mozilla/5.0"
                },

                validateStatus: status =>
                  status >= 200 && status < 300
              }
            );

            const contentType =
              String(
                res.headers?.["content-type"] || ""
              ).toLowerCase();

            if (
              !res.data ||
              contentType.includes("text/html") ||
              contentType.includes("application/json") ||
              contentType.includes("text/plain")
            ) {
              if (res.data?.destroy) {
                res.data.destroy();
              }

              throw new Error(
                "Invalid direct stream response"
              );
            }

            await downloadStream(
              res.data,
              tempPath
            );

          } else {
            const res = await axios.get(
              currentApi.url,
              {
                timeout: 60000,

                headers: {
                  "User-Agent": "Mozilla/5.0"
                }
              }
            );

            if (
              res.status !== 200 ||
              !res.data
            ) {
              throw new Error(
                "Invalid API response"
              );
            }

            let mediaUrl = null;

            if (
              currentApi.name === "NOOBS PRO"
            ) {
              if (res.data?.status !== true) {
                throw new Error(
                  "API status is not true"
                );
              }

              mediaUrl =
                res.data?.hd ||
                res.data?.url ||
                res.data?.downloads?.find(
                  item =>
                    String(
                      item?.quality || ""
                    ).toUpperCase() === "HD" &&
                    item?.url
                )?.url ||
                res.data?.downloads?.find(
                  item => item?.url
                )?.url;

            } else if (
              currentApi.name === "NOOBS"
            ) {
              mediaUrl =
                res.data?.result ||
                extractMediaUrl(res.data);

            } else {
              mediaUrl =
                extractMediaUrl(res.data);
            }

            if (
              typeof mediaUrl !== "string" ||
              !/^https?:\/\//i.test(mediaUrl)
            ) {
              throw new Error(
                "No valid media URL found"
              );
            }

            const media = await axios.get(
              mediaUrl,
              {
                responseType: "stream",
                timeout: 60000,

                headers: {
                  "User-Agent": "Mozilla/5.0"
                },

                validateStatus: status =>
                  status >= 200 && status < 300
              }
            );

            if (!isValidMediaResponse(media)) {
              if (media.data?.destroy) {
                media.data.destroy();
              }

              throw new Error(
                "Invalid media URL response"
              );
            }

            await downloadStream(
              media.data,
              tempPath
            );
          }

          fs.renameSync(
            tempPath,
            videoPath
          );

          downloaded = true;
          break;

        } catch (apiError) {
          apiErrors.push(
            `${currentApi.name}: ${apiError.message}`
          );

          try {
            if (fs.existsSync(tempPath)) {
              fs.unlinkSync(tempPath);
            }

            if (fs.existsSync(videoPath)) {
              fs.unlinkSync(videoPath);
            }
          } catch {}

          continue;
        }
      }

      if (!downloaded) {
        throw new Error(
          "All downloader APIs failed:\n" +
          apiErrors.join("\n")
        );
      }

      /*
       * =====================================
       * CHECK CACHE FILE
       * =====================================
       */

      if (
        !fs.existsSync(videoPath) ||
        fs.statSync(videoPath).size === 0
      ) {
        throw new Error(
          "Downloaded media is empty"
        );
      }

      /*
       * =====================================
       * SEND VIDEO
       * =====================================
       */

      api.sendMessage(
        {
          body:
            "𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐕𝐢𝐝𝐞𝐨 𝐁𝐚𝐛𝐲 >𝟑 🎀",

          attachment:
            fs.createReadStream(videoPath)
        },

        event.threadID,

        () => {
          try {
            if (fs.existsSync(videoPath)) {
              fs.unlinkSync(videoPath);
            }
          } catch {}
        },

        event.messageID
      );

      api.setMessageReaction(
        "✅",
        event.messageID,
        () => {},
        true
      );

    } catch (err) {

      try {
        if (
          videoPath &&
          fs.existsSync(videoPath)
        ) {
          fs.unlinkSync(videoPath);
        }

        if (
          videoPath &&
          fs.existsSync(`${videoPath}.part`)
        ) {
          fs.unlinkSync(`${videoPath}.part`);
        }
      } catch {}

      api.setMessageReaction(
        "❌",
        event.messageID,
        () => {},
        true
      );

      return api.sendMessage(
        "❌ 𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐅𝐚𝐢𝐥𝐞𝐝\n\n" +
        "⚠️ " +
        err.message,

        event.threadID,
        event.messageID
      );
    }
  }
};
