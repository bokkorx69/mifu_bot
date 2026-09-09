const axios = require("axios");

module.exports = {
  config: {
    name: "anisearch",
    aliases: ["anisr", "animesearch"],
    version: "2.0",
    author: "xalman",
    countDown: 3,
    role: 0,
    description: "Search and get Anime TikTok videos",
    category: "ANIME & MEDIA",
    guide: "{pn} <anime name>"
  },

  onStart: async function ({ api, event, message, args }) {
    const { threadID, messageID } = event;
    const query = args.join(" ");

    if (!query)
      return message.reply(
        "❌ 𝐏𝐥𝐞𝐚𝐬𝐞 𝐩𝐫𝐨𝐯𝐢𝐝𝐞 𝐚𝐧 𝐚𝐧𝐢𝐦𝐞 𝐧𝐚𝐦𝐞 𝐭𝐨 𝐬𝐞𝐚𝐫𝐜𝐡."
      );

    api.setMessageReaction("⏳", messageID, () => {}, true);

    const API_URL = `https://xalman-apis.vercel.app/api/anisearch?q=${encodeURIComponent(query)}`;

    try {
      const res = await axios.get(API_URL, { timeout: 15000 });
      const results = res.data.results;

      if (!results || results.length === 0) {
        api.setMessageReaction("❌", messageID, () => {}, true);

        return message.reply(
          `❌ 𝐍𝐨 𝐯𝐢𝐝𝐞𝐨𝐬 𝐟𝐨𝐮𝐧𝐝 𝐟𝐨𝐫 "${query}".`
        );
      }

      const video = results[0];
      const stream = await global.utils.getStreamFromURL(video.video_url);

      api.setMessageReaction("✅", messageID, () => {}, true);

      const msg =
        ` 𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐀𝐧𝐢𝐦𝐞 𝐁𝐚𝐛𝐲 >𝟑 🎀`;

      return api.sendMessage(
        {
          body: msg,
          attachment: stream
        },
        threadID,
        messageID
      );

    } catch (e) {
      console.error(e);

      api.setMessageReaction("❌", messageID, () => {}, true);

      return message.reply(
        "❌ 𝐄𝐫𝐫𝐨𝐫 𝐟𝐞𝐭𝐜𝐡𝐢𝐧𝐠 𝐯𝐢𝐝𝐞𝐨. 𝐏𝐥𝐞𝐚𝐬𝐞 𝐭𝐫𝐲 𝐚𝐠𝐚𝐢𝐧."
      );
    }
  }
};