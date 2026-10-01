const axios = require("axios");
const fs = require("fs");

const primaryApiUrl =
  "https://core.apis-noob-x69.rf.gd/api/alldl3?url=";

const directApiUrl =
  "https://core.apis-noob-x69.rf.gd/api/alldl2?url=";

const jsonApiUrl =
  "https://core.apis-noob-x69.rf.gd/api/alldl?url=";

const fallbackApiUrl =
  "https://noobs-api.top/dipto/alldl?url=";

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

  // Markdown format: [URL](URL)
  const markdownMatch = response.match(
    /\]\((https?:\/\/[^)]+)\)/i
  );

  if (markdownMatch) {
    return markdownMatch[1];
  }

  // Normal direct URL
  const urlMatch = response.match(
    /https?:\/\/[^\s\]"')]+/i
  );

  return urlMatch ? urlMatch[0] : null;
}

module.exports = {
  config: {
    name: "autodl",
    aliases: ["autodownload", "autolink"],
    version: "2.0.0",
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

      const link =
        event.body.trim();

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
       * FASTEST VALID API RESPONSE
       * =====================================
       *
       * alldl3
       * alldl2
       * alldl
       *
       * যেটা আগে valid response দেবে
       * সেটাই use হবে।
       */

      const encodedUrl =
        encodeURIComponent(link);

      const controllers = [];

      const cancelOthers = (
        winnerController
      ) => {
        for (
          const controller
          of controllers
        ) {
          if (
            controller !==
            winnerController
          ) {
            try {
              controller.abort();
            } catch {}
          }
        }
      };

      const apiPromises = [];

      /*
       * =====================================
       * ALLDL3
       * =====================================
       */

      {
        const controller =
          new AbortController();

        controllers.push(
          controller
        );

        apiPromises.push(
          axios.get(
            primaryApiUrl +
              encodedUrl,
            {
              timeout: 60000,
              signal:
                controller.signal
            }
          ).then(res => {
            const mediaUrl =
              extractMediaUrl(
                res.data
              );

            if (!mediaUrl) {
              throw new Error(
                "ALLDL3 returned no media URL"
              );
            }

            return {
              type: "url",
              url: mediaUrl,
              controller
            };
          })
        );
      }

      /*
       * =====================================
       * ALLDL2
       * DIRECT VIDEO STREAM
       * =====================================
       */

      {
        const controller =
          new AbortController();

        controllers.push(
          controller
        );

        apiPromises.push(
          axios.get(
            directApiUrl +
              encodedUrl,
            {
              responseType:
                "stream",
              timeout: 60000,
              signal:
                controller.signal,

              headers: {
                "User-Agent":
                  "Mozilla/5.0"
              }
            }
          ).then(res => {

            if (
              !res.data ||
              !res.headers
            ) {
              throw new Error(
                "ALLDL2 returned invalid stream"
              );
            }

            return {
              type: "stream",
              stream: res.data,
              controller
            };
          })
        );
      }

      /*
       * =====================================
       * ALLDL
       * JSON RESPONSE
       * =====================================
       */

      {
        const controller =
          new AbortController();

        controllers.push(
          controller
        );

        apiPromises.push(
          axios.get(
            jsonApiUrl +
              encodedUrl,
            {
              timeout: 60000,
              signal:
                controller.signal
            }
          ).then(res => {

            const mediaUrl =
              extractMediaUrl(
                res.data
              );

            if (!mediaUrl) {
              throw new Error(
                "ALLDL returned no media URL"
              );
            }

            return {
              type: "url",
              url: mediaUrl,
              controller
            };
          })
        );
      }

      let winner;

      /*
       * First successful API wins
       */

      try {
        winner =
          await Promise.any(
            apiPromises
          );

        /*
         * Cancel remaining API requests
         */

        cancelOthers(
          winner.controller
        );

      } catch (apiErrors) {

        /*
         * =====================================
         * OLD FALLBACK FLOW
         * =====================================
         */

        const fallbackController =
          new AbortController();

        controllers.push(
          fallbackController
        );

        const res =
          await axios.get(
            fallbackApiUrl +
              encodedUrl,
            {
              timeout: 60000,
              signal:
                fallbackController.signal
            }
          );

        const fallbackUrl =
          res.data?.result ||
          extractMediaUrl(
            res.data
          );

        if (!fallbackUrl) {
          throw new Error(
            "All downloader APIs failed"
          );
        }

        winner = {
          type: "url",
          url: fallbackUrl,
          controller:
            fallbackController
        };
      }

      /*
       * =====================================
       * HANDLE WINNER
       * =====================================
       */

      if (
        winner.type ===
        "stream"
      ) {

        /*
         * ALLDL2 DIRECT STREAM
         */

        const writer =
          fs.createWriteStream(
            videoPath
          );

        winner.stream.pipe(
          writer
        );

        await new Promise(
          (
            resolve,
            reject
          ) => {
            writer.on(
              "finish",
              resolve
            );

            writer.on(
              "error",
              reject
            );

            winner.stream.on(
              "error",
              reject
            );
          }
        );

      } else {

        /*
         * ALLDL3 / ALLDL /
         * FALLBACK DIRECT URL
         */

        const media =
          await axios.get(
            winner.url,
            {
              responseType:
                "stream",
              timeout: 60000,

              headers: {
                "User-Agent":
                  "Mozilla/5.0"
              }
            }
          );

        const writer =
          fs.createWriteStream(
            videoPath
          );

        media.data.pipe(
          writer
        );

        await new Promise(
          (
            resolve,
            reject
          ) => {
            writer.on(
              "finish",
              resolve
            );

            writer.on(
              "error",
              reject
            );

            media.data.on(
              "error",
              reject
            );
          }
        );
      }

      /*
       * =====================================
       * CHECK CACHE FILE
       * =====================================
       */

      if (
        !fs.existsSync(
          videoPath
        ) ||
        fs.statSync(
          videoPath
        ).size === 0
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
            fs.createReadStream(
              videoPath
            )
        },

        event.threadID,

        () => {

          /*
           * AUTO DELETE CACHE
           * AFTER SEND
           */

          try {
            if (
              fs.existsSync(
                videoPath
              )
            ) {
              fs.unlinkSync(
                videoPath
              );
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

      /*
       * =====================================
       * AUTO DELETE CACHE ON ERROR
       * =====================================
       */

      try {
        if (
          videoPath &&
          fs.existsSync(
            videoPath
          )
        ) {
          fs.unlinkSync(
            videoPath
          );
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