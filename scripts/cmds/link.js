"use strict";

const axios = require("axios");
const { shortenURL } = global.utils;

module.exports = {
  config: {
    name: "link",
    version: "2.2",
    author: "Bokkor x69",
    countDown: 5,
    role: 0,

    shortDescription: {
      en: "Get MP3 download link"
    },

    longDescription: {
      en: "Reply to an MP3 song and get a shortened download link"
    },

    category: "media",

    guide: {
      en: "Reply to an MP3 song:\n{pn} -l"
    }
  },

  onStart: async function ({ api, event, message, args }) {
    const mode = args[0]?.toLowerCase();

    if (!["-l", "-link"].includes(mode)) {
      return;
    }

    if (!event.messageReply) {
      return message.reply(
        "❌ | 𝐏𝐥𝐞𝐚𝐬𝐞 𝐫𝐞𝐩𝐥𝐲 𝐭𝐨 𝐚𝐧 𝐌𝐏𝟑 𝐬𝐨𝐧𝐠."
      );
    }

    try {
      api.setMessageReaction(
        "⏳",
        event.messageID,
        () => {},
        true
      );

      const attachments =
        event.messageReply.attachments || [];

      if (!attachments.length) {
        throw new Error("𝐍𝐨 𝐚𝐭𝐭𝐚𝐜𝐡𝐦𝐞𝐧𝐭 𝐟𝐨𝐮𝐧𝐝");
      }

      const audio = attachments.find(attachment => {
        const type = String(
          attachment.type || ""
        ).toLowerCase();

        const mime = String(
          attachment.mimeType ||
          attachment.mime ||
          ""
        ).toLowerCase();

        const url = String(
          attachment.url || ""
        ).toLowerCase();

        return (
          type === "audio" ||
          mime.includes("audio") ||
          mime.includes("mpeg") ||
          url.includes(".mp3") ||
          url.includes("audio")
        );
      });

      if (!audio?.url) {
        throw new Error(
          "𝐍𝐨 𝐌𝐏𝟑 𝐚𝐮𝐝𝐢𝐨 𝐟𝐨𝐮𝐧𝐝"
        );
      }

      const originalUrl = audio.url;

      console.log(
        "[LINK] Original URL:",
        originalUrl
      );

      // Use GoatBot built-in URL shortener
      const shortUrl = await shortenURL(originalUrl);

      if (!shortUrl) {
        throw new Error(
          "𝐅𝐚𝐢𝐥𝐞𝐝 𝐭𝐨 𝐬𝐡𝐨𝐫𝐭𝐞𝐧 𝐥𝐢𝐧𝐤"
        );
      }

      console.log(
        "[LINK] Short URL:",
        shortUrl
      );

      api.setMessageReaction(
        "✅",
        event.messageID,
        () => {},
        true
      );

      return message.reply(
        `𝐇𝐄𝐑𝐄 𝐘𝐎𝐔𝐑 𝐋𝐈𝐍𝐊 𝐁𝐀𝐁𝐘 >𝟑 🎀\n\n${shortUrl}`
      );

    } catch (error) {
      console.error(
        "[LINK ERROR]",
        error.response?.data ||
        error.message ||
        error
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
        "❌ | 𝐅𝐚𝐢𝐥𝐞𝐝 𝐭𝐨 𝐜𝐫𝐞𝐚𝐭𝐞 𝐝𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐥𝐢𝐧𝐤."
      );
    }
  }
};