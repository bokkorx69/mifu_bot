const axios = require("axios");

module.exports = {
  config: {
    name: "4k",
    version: "2.3",
    author: "bokkor x69",
    countDown: 10,
    role: 0,
    description: "Enhance image up to 4K",
    category: "tools",
    premium: true,
    guide: {
      en: "{pn} [url] or reply to image"
    }
  },

  onStart: async function ({ api, event, args, message }) {
    const startTime = Date.now();
    let imgUrl = null;
    let wait = null;

    try {
      // GET IMAGE FROM REPLY
      if (event.messageReply?.attachments?.[0]?.type === "photo") {
        imgUrl = event.messageReply.attachments[0].url;
      }

      // GET IMAGE FROM URL
      else if (args.length > 0) {
        imgUrl = args.join(" ").trim();
      }

      if (!imgUrl) {
        return message.reply(
          "❌ Please reply to an image or provide a valid image URL."
        );
      }

      // PROCESSING
      api.setMessageReaction(
        "⏳",
        event.messageID,
        () => {},
        true
      );

      wait = await api.sendMessage(
        "⏳ Enhancing image...",
        event.threadID
      );

      // DIRECT IMAGE API
      const apiUrl = "https://www.noobs-api.pro.bd/photoai";

      const imageResponse = await axios.get(apiUrl, {
        params: {
          imageUrl: imgUrl
        },
        responseType: "stream",
        timeout: 120000
      });

      // VALIDATE IMAGE RESPONSE
      const contentType =
        imageResponse.headers["content-type"] || "";

      if (!contentType.startsWith("image/")) {
        throw new Error("API did not return a valid image.");
      }

      // PROCESS TIME
      const processTime = (
        (Date.now() - startTime) / 1000
      ).toFixed(2);

      // SUCCESS
      api.setMessageReaction(
        "✅",
        event.messageID,
        () => {},
        true
      );

      if (wait?.messageID) {
        api.unsendMessage(wait.messageID);
      }

      return api.sendMessage(
        {
          body: `✅ Image enhanced successfully in ${processTime} seconds!`,
          attachment: imageResponse.data
        },
        event.threadID,
        event.messageID
      );

    } catch (err) {
      console.error(
        "[4K ERROR]",
        err.response?.data || err.message
      );

      api.setMessageReaction(
        "❌",
        event.messageID,
        () => {},
        true
      );

      if (wait?.messageID) {
        api.unsendMessage(wait.messageID);
      }

      const error =
        err.response?.data?.error ||
        err.response?.data?.details ||
        err.message ||
        "Unknown error";

      return message.reply(
        `❌ Image enhancement failed 😞\n\nError: ${error}`
      );
    }
  }
};