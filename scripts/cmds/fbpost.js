"use strict";

const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");

const fontMap = {
  A:"𝗔",B:"𝗕",C:"𝗖",D:"𝗗",E:"𝗘",F:"𝗙",G:"𝗚",H:"𝗛",I:"𝗜",J:"𝗝",
  K:"𝗞",L:"𝗟",M:"𝗠",N:"𝗡",O:"𝗢",P:"𝗣",Q:"𝗤",R:"𝗥",S:"𝗦",T:"𝗧",
  U:"𝗨",V:"𝗩",W:"𝗪",X:"𝗫",Y:"𝗬",Z:"𝗭",
  a:"𝗮",b:"𝗯",c:"𝗰",d:"𝗱",e:"𝗲",f:"𝗳",g:"𝗴",h:"𝗵",i:"𝗶",j:"𝗷",
  k:"𝗸",l:"𝗹",m:"𝗺",n:"𝗻",o:"𝗼",p:"𝗽",q:"𝗾",r:"𝗿",s:"𝘀",t:"𝘁",
  u:"𝘂",v:"𝘃",w:"𝘄",x:"𝘅",y:"𝘆",z:"𝘇",
  0:"𝟬",1:"𝟭",2:"𝟮",3:"𝟯",4:"𝟰",
  5:"𝟱",6:"𝟲",7:"𝟳",8:"𝟴",9:"𝟵"
};

const font = text =>
  String(text ?? "")
    .split("")
    .map(c => fontMap[c] || c)
    .join("");

function react(api, messageID, emoji) {
  try {
    if (api.setMessageReaction) {
      api.setMessageReaction(
        emoji,
        messageID,
        () => {},
        true
      );
    }
  } catch {}
}

function getURL(attachment) {
  if (!attachment) return null;

  return (
    attachment.url ||
    attachment.href ||
    attachment.source ||
    attachment.downloadUrl ||
    attachment.uri ||
    null
  );
}

async function download(url) {
  const dir = path.join(__dirname, "cache");

  await fs.ensureDir(dir);

  const file = path.join(
    dir,
    `fbpost_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 8)}.jpg`
  );

  const response = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 60000,
    maxContentLength: 20 * 1024 * 1024,
    maxBodyLength: 20 * 1024 * 1024,

    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/151.0.0.0 Safari/537.36",

      "Accept":
        "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",

      "Referer": "https://www.facebook.com/"
    }
  });

  await fs.writeFile(file, response.data);

  return file;
}

async function removeFile(file) {
  if (!file) return;

  try {
    if (await fs.pathExists(file)) {
      await fs.remove(file);
    }
  } catch (e) {
    console.log("[FBPOST CLEANUP]", e.message);
  }
}

module.exports = {
  config: {
    name: "fbpost",

    aliases: [
      "fb",
      "postfb"
    ],

    version: "9.0",

    author: "Bokkor",

    countDown: 10,

    role: 2,

    category: "utility",

    shortDescription: font("Facebook Post"),

    guide: {
      en:
        "{p}fbpost text\n" +
        "{p}fbpost text | reply image"
    }
  },

  onStart: async function ({ api, event, args }) {
    const {
      threadID,
      messageID,
      messageReply
    } = event;

    let file = null;

    try {
      react(api, messageID, "⏳");

      const body = args
        .join(" ")
        .trim();

      /*
       * Get replied attachment
       */
      const attachments =
        messageReply?.attachments || [];

      const attachment =
        attachments.length > 0
          ? attachments[0]
          : null;

      /*
       * =========================
       * IMAGE POST
       * =========================
       */

      if (attachment) {
        const url = getURL(attachment);

        console.log(
          "[FBPOST] Attachment:",
          url
        );

        if (url) {
          file = await download(url);

          console.log(
            "[FBPOST] Downloaded:",
            file
          );

          await api.createPost({
            body: body || "",
            attachment: fs.createReadStream(file)
          });
        } else {
          /*
           * Attachment exists but URL unavailable
           */
          console.log(
            "[FBPOST] Attachment URL unavailable"
          );

          await api.createPost({
            body: body || ""
          });
        }
      }

      /*
       * =========================
       * TEXT ONLY POST
       * =========================
       */

      else {
        await api.createPost({
          body: body || ""
        });
      }

      /*
       * SUCCESS
       */

      react(api, messageID, "✅");

      return api.sendMessage(
        font("POST SUCCESS BABY 🎀"),
        threadID,
        messageID
      );

    } catch (error) {
      console.error(
        "[FBPOST ERROR]",
        error
      );

      react(api, messageID, "❌");

      let errorText =
        error?.error ||
        error?.message ||
        "Unknown error";

      if (typeof error === "object") {
        try {
          if (error.error?.message) {
            errorText = error.error.message;
          }

          if (error.errors?.[0]?.message) {
            errorText =
              error.errors[0].message;
          }
        } catch {}
      }

      return api.sendMessage(
        font(
          "POST FAILED ❌\n\n" +
          String(errorText).slice(0, 1000)
        ),
        threadID,
        messageID
      );

    } finally {
      await removeFile(file);
    }
  }
};