const axios = require("axios");

module.exports = {
  config: {
    name: "ffcard",
    aliases: ["ffprofile", "ff"],
    version: "1.0.0",
    author: "Bokkor x69",
    countDown: 3,
    role: 0,
    description: "Generate Free Fire player card",
    category: "Game"
  },

  onStart: async function ({ message, args, event, api }) {
    const uid = args[0];
    const theme = (args[1] || "cyberpunk").toLowerCase();

    const themes = [
      "cyberpunk",
      "dark",
      "light",
      "neon",
      "default"
    ];

    if (!uid) {
      return message.reply(
        "⚠️ Usage: ffcard <uid> [theme]\n\nExample: ffcard 3734941250 cyberpunk"
      );
    }

    if (!/^\d+$/.test(uid)) {
      return message.reply("❌ Invalid Free Fire UID.");
    }

    if (!themes.includes(theme)) {
      return message.reply(
        `❌ Invalid theme!\nAvailable: ${themes.join(", ")}`
      );
    }

    let waiting;

    try {
      waiting = await message.reply("⏳ Generating Free Fire player card...");

      const response = await axios.get(
        "https://www.noobs-api.pro.bd/ff/card",
        {
          params: {
            uid,
            theme,
            format: "png"
          },
          responseType: "stream",
          timeout: 60000
        }
      );

      const contentType = response.headers["content-type"] || "";

      if (!contentType.startsWith("image/")) {
        throw new Error("API did not return an image.");
      }

      if (waiting?.messageID) {
        await message.unsend(waiting.messageID);
      }

      api.setMessageReaction("✅", event.messageID, () => {}, true);

      return message.reply({
        body: `🎮 Free Fire Player Card\n🆔 UID: ${uid}\n🎨 Theme: ${theme}`,
        attachment: response.data
      });

    } catch (err) {
      console.error("[FFCARD ERROR]", err.message);

      if (waiting?.messageID) {
        try {
          await message.unsend(waiting.messageID);
        } catch (_) {}
      }

      api.setMessageReaction("❌", event.messageID, () => {}, true);

      return message.reply(
        "❌ Failed to generate Free Fire card. Please check the UID and try again."
      );
    }
  }
};