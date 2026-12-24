
const axios = require("axios");
const fs = require("fs");
const path = require("path");

module.exports = {
  config: {
    name: "flux",
    version: "2.0",
    author: "Bokkor x69",
    countDown: 15,
    role: 0,
    description: {
      en: "Generate AI images using Flux AI"
    },
    category: "image gen",
    guide: {
      en: "{pn} <prompt>"
    }
  },

  onStart: async function ({ api, event, args, message }) {
    const fullArgs = args.join(" ").trim();

    if (!fullArgs) {
      return message.reply("⚠️ Please provide an image prompt.");
    }

    const ratioMatch = fullArgs.match(/--ratio\s+(\S+)/i);
    const ratio = ratioMatch ? ratioMatch[1] : "1:1";

    const prompt = fullArgs
      .replace(/--ratio\s+\S+/i, "")
      .trim();

    if (!prompt) return;

    const cacheDir = path.join(__dirname, "cache");
    const filePath = path.join(
      cacheDir,
      `flux_${Date.now()}.png`
    );

    try {
      if (!fs.existsSync(cacheDir)) {
        fs.mkdirSync(cacheDir, { recursive: true });
      }

      api.setMessageReaction(
        "⏳",
        event.messageID,
        () => {},
        true
      );

      // Generate Image
      const response = await axios.get(
        "https://www.noobs-api.pro.bd/img",
        {
          params: {
            text: prompt,
            ratio: ratio
          },
          timeout: 120000
        }
      );

      const data = response.data;

      if (
        data.status !== "success" ||
        !data.imageUrl
      ) {
        throw new Error("Image generation failed");
      }

      // Download Image
      const imageResponse = await axios.get(
        data.imageUrl,
        {
          responseType: "arraybuffer",
          timeout: 60000
        }
      );

      fs.writeFileSync(
        filePath,
        Buffer.from(imageResponse.data)
      );

      api.setMessageReaction(
        "✅",
        event.messageID,
        () => {},
        true
      );

      return message.reply(
        {
          body: "𝐇𝐞𝐫𝐞'𝐬 𝐲𝐨𝐮𝐫 𝐢𝐦𝐚𝐠𝐞 𝐛𝐚𝐛𝐲 >3 🎀",
          attachment: fs.createReadStream(filePath)
        },
        () => {
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        }
      );

    } catch (error) {
      console.error("Flux Error:", error.response?.data || error.message);

      api.setMessageReaction(
        "❌",
        event.messageID,
        () => {},
        true
      );

      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }

      return message.reply(
        "❌ Image generation failed. Please try again later."
      );
    }
  }
};
