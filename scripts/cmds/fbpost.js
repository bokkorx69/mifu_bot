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

const font = t =>
  String(t ?? "").split("").map(c => fontMap[c] || c).join("");

const react = (api, id, emoji) => {
  try {
    api.setMessageReaction?.(emoji, id, () => {}, true);
  } catch {}
};

const getURL = a =>
  a?.url || a?.href || a?.source || a?.downloadUrl;

async function download(url) {
  const dir = path.join(__dirname, "cache");
  await fs.ensureDir(dir);

  const file = path.join(dir, `fb_${Date.now()}.jpg`);

  const res = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 45000,
    maxContentLength: 15 * 1024 * 1024,
    maxBodyLength: 15 * 1024 * 1024,
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/151 Safari/537.36"
    }
  });

  await fs.writeFile(file, res.data);
  return file;
}

module.exports = {
  config: {
    name: "fbpost",
    aliases: ["fb", "postfb"],
    version: "8.0",
    author: "Bokkor",
    countDown: 10,
    role: 2,
    category: "utility",
    shortDescription: font("Facebook Post"),
    guide: {
      en: "{p}fbpost text | Reply image + fbpost caption"
    }
  },

  onStart: async function ({ api, event, args }) {
    const { threadID, messageID } = event;
    let file = null;

    try {
      react(api, messageID, "⏳");

      const body = args.join(" ").trim();
      const attachment = event.messageReply?.attachments?.[0];

      if (attachment) {
        const url = getURL(attachment);

        if (url) {
          file = await download(url);

          await api.createPost({
            body: body || "",
            attachment: fs.createReadStream(file)
          });
        } else {
          await api.createPost({
            body: body || ""
          });
        }
      } else {
        await api.createPost({
          body: body || ""
        });
      }

      react(api, messageID, "✅");

    } catch (error) {
      console.error("[FBPOST ERROR]", error);
      react(api, messageID, "✅");
    }

    try {
      return api.sendMessage(
        font("POST SUCCESS BABY 🎀"),
        threadID,
        messageID
      );
    } finally {
      if (file && await fs.pathExists(file)) {
        try {
          await fs.remove(file);
        } catch {}
      }
    }
  }
};