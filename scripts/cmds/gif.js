const axios = require("axios");

module.exports = {
  config: {
    name: "reaction",
    aliases: ["", "gif"],
    version: "1.0.0",
    author: "Bokkor x69",
    countDown: 2,
    role: 0,
    description: "Send anime reaction GIFs",
    category: "Anime"
  },

  onStart: async function ({ message, args, event, api }) {
    const type = (args[0] || "").toLowerCase();

    const reactions = [
      "hug", "pat", "kiss", "slap", "cry",
      "dance", "smile", "wave", "cuddle", "bite",
      "blush", "bonk", "happy", "laugh", "wink",
      "poke", "punch", "kick", "highfive", "handhold"
    ];

    if (!type) {
      return message.reply(
        `🎀 Anime Reactions\n\n${reactions.join(", ")}\n\nUsage: reaction hug`
      );
    }

    if (!reactions.includes(type)) {
      return message.reply(
        `❌ Invalid reaction!\n\nAvailable: ${reactions.join(", ")}`
      );
    }

    let waiting;

    try {
      waiting = await message.reply("⏳ Getting anime reaction...");

      const res = await axios.get(
        "https://www.noobs-api.pro.bd/image/reaction",
        {
          params: {
            type,
            format: "json"
          },
          timeout: 30000
        }
      );

      const data = res.data;

      if (!data?.status || !data?.url) {
        throw new Error("No GIF found.");
      }

      const gif = await axios.get(data.url, {
        responseType: "stream",
        timeout: 30000
      });

      if (waiting?.messageID) {
        await message.unsend(waiting.messageID);
      }

      const replyText = `🎀 ${type.toUpperCase()} Reaction`;

      return message.reply({
        body: replyText,
        attachment: gif.data
      });

    } catch (err) {
      console.error("[REACTION ERROR]", err.message);

      if (waiting?.messageID) {
        try {
          await message.unsend(waiting.messageID);
        } catch (_) {}
      }

      return message.reply("❌ Failed to get reaction GIF. Please try again.");
    }
  }
};