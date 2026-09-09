const axios = require("axios");

module.exports = {
  config: {
    name: "pinkupline",
    aliases: ["pickup", "pup"],
    version: "1.0",
    author: "♡︎ Bokkor x69 ♡︎",
    countDown: 5,
    role: 0,
    shortDescription: "Random pickup line",
    category: "fun"
  },

  onStart: async function ({ message, args }) {
    try {
      let type = "bangla";

      if (args[0]) {
        const input = args[0].toLowerCase();

        if (input === "english" || input === "en") {
          type = "english";
        } else if (input === "bangla" || input === "bn") {
          type = "bangla";
        }
      }

      const res = await axios.get(
        "https://core.apis-noob-x69.rf.gd/api/pickupline",
        {
          params: { type },
          timeout: 15000
        }
      );

      if (!res.data?.status || !res.data?.pickupline) {
        return message.reply("𝐍𝐨 𝐩𝐢𝐜𝐤𝐮𝐩 𝐥𝐢𝐧𝐞 𝐟𝐨𝐮𝐧𝐝 😔");
      }

      return message.reply(res.data.pickupline);

    } catch (error) {
      console.error("PINKUPLINE ERROR:", error.message);

      return message.reply(
        "𝐀𝐏𝐈 𝐢𝐬 𝐧𝐨𝐭 𝐫𝐞𝐬𝐩𝐨𝐧𝐝𝐢𝐧𝐠 😔"
      );
    }
  }
};