const axios = require("axios");

module.exports = {
  config: {
    name: "nanobanana",
    aliases: ["nb"],
    version: "1.3",
    author: "xalman",
    countDown: 10,
    role: 0,
    shortDescription: "𝐆𝐞𝐧𝐞𝐫𝐚𝐭𝐞 𝐢𝐦𝐚𝐠𝐞𝐬 𝐮𝐬𝐢𝐧𝐠 𝐍𝐚𝐧𝐨 𝐁𝐚𝐧𝐚𝐧𝐚 𝐀𝐈",
    longDescription: "𝐆𝐞𝐧𝐞𝐫𝐚𝐭𝐞 𝐡𝐢𝐠𝐡-𝐪𝐮𝐚𝐥𝐢𝐭𝐲 𝐢𝐦𝐚𝐠𝐞𝐬 𝐟𝐫𝐨𝐦 𝐭𝐞𝐱𝐭 𝐩𝐫𝐨𝐦𝐩𝐭𝐬 𝐮𝐬𝐢𝐧𝐠 𝐗𝐚𝐥𝐦𝐚𝐧'𝐬 𝐍𝐚𝐧𝐨 𝐁𝐚𝐧𝐚𝐧𝐚 𝐀𝐏𝐈",
    category: "𝐀𝐈 & 𝐈𝐌𝐀𝐆𝐄 𝐆𝐄𝐍𝐄𝐑𝐀𝐓𝐈𝐎𝐍",
    guide: "{pn} <prompt>"
  },

  onStart: async function ({ api, event, args }) {
    const { threadID, messageID } = event;
    const prompt = args.join(" ");

    if (!prompt) {
      return api.sendMessage(
        "𝐏𝐥𝐞𝐚𝐬𝐞 𝐩𝐫𝐨𝐯𝐢𝐝𝐞 𝐚 𝐩𝐫𝐨𝐦𝐩𝐭 𝐭𝐨 𝐠𝐞𝐧𝐞𝐫𝐚𝐭𝐞 𝐚𝐧 𝐢𝐦𝐚𝐠𝐞 >𝟑 🎀",
        threadID,
        messageID
      );
    }

    try {
      api.setMessageReaction("🎨", messageID, () => {}, true);

      const url =
        `https://xalman-apis.vercel.app/api/nb?prompt=${encodeURIComponent(prompt)}`;

      const response = await axios.get(url, {
        responseType: "stream",
        timeout: 240000
      });

      await api.sendMessage(
        {
          body: "𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐆𝐞𝐧𝐞𝐫𝐚𝐭𝐞𝐝 𝐈𝐦𝐚𝐠𝐞 >𝟑 🎀",
          attachment: response.data
        },
        threadID,
        messageID
      );

      return api.setMessageReaction(
        "✅",
        messageID,
        () => {},
        true
      );

    } catch (error) {
      console.error("Nano Banana Error:", error.message);

      api.setMessageReaction(
        "❌",
        messageID,
        () => {},
        true
      );

      return api.sendMessage(
        "𝐒𝐨𝐫𝐫𝐲 𝐁𝐚𝐛𝐲 >𝟑 🎀\n𝐈 𝐜𝐨𝐮𝐥𝐝𝐧'𝐭 𝐠𝐞𝐧𝐞𝐫𝐚𝐭𝐞 𝐭𝐡𝐞 𝐢𝐦𝐚𝐠𝐞 𝐫𝐢𝐠𝐡𝐭 𝐧𝐨𝐰 💔",
        threadID,
        messageID
      );
    }
  }
};