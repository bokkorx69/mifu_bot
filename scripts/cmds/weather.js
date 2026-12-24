const axios = require("axios");

module.exports = {
  config: {
    name: "weather",
    aliases: ["w", "forecast"],
    version: "1.0.0",
    author: "Bokkor x69",
    countDown: 3,
    role: 0,
    description: "Get weather image for a city",
    category: "Utility"
  },

  onStart: async function ({ message, args, event, api }) {
    const city = args.join(" ").trim() || "Meherpur";

    let waiting;

    try {
      waiting = await message.reply("⏳ Generating weather image...");

      const response = await axios.get(
        "https://www.noobs-api.pro.bd/image/weather",
        {
          params: {
            city,
            unit: "",
            format: "image"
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
        body: `🌤️ Weather Report: ${city}`,
        attachment: response.data
      });

    } catch (err) {
      console.error("[WEATHER ERROR]", err.message);

      if (waiting?.messageID) {
        try {
          await message.unsend(waiting.messageID);
        } catch (_) {}
      }

      api.setMessageReaction("❌", event.messageID, () => {}, true);

      return message.reply(
        "❌ Failed to generate weather image. Please try again."
      );
    }
  }
};