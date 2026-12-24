const axios = require("axios");
const fs = require("fs");
const path = require("path");
const os = require("os");

module.exports = {
  config: {
    name: "edit",
    version: "1.0.0",
    author: "GHOSH",
    countDown: 15,
    role: 0,
    shortDescription: "AI Image Editor",
    longDescription: "Edit images using Gemini Pro API",
    category: "image",
    guide: "{pn} [prompt] (reply to image)"
  },

  onStart: async function ({ message, event, args }) {
    const reply = event.messageReply;

    if (!reply || !reply.attachments?.length) {
      return message.reply(
        "⚠️ একটি ছবিতে Reply দিয়ে লিখো:\nedit Remove all text from this image cleanly"
      );
    }

    const image = reply.attachments.find(item =>
      item.type === "photo" ||
      item.type === "image" ||
      item.blob_attachment?.__typename === "Photo"
    );

    const imageUrl = image?.url || image?.previewUrl;

    if (!imageUrl) {
      return message.reply("❌ Reply করা মেসেজে Image পাওয়া যায়নি!");
    }

    const prompt = args.join(" ").trim() ||
      "Remove all text from this image cleanly";

    const tempFile = path.join(
      os.tmpdir(),
      `ghosh_edit_${Date.now()}.png`
    );

    try {
      await message.reply("⏳Image Editing...");

      const response = await axios.get(
        "https://www.noobs-api.pro.bd/geminipro",
        {
          params: {
            text: prompt,
            image: imageUrl,
            provider: "free",
            format: "image"
          },
          responseType: "arraybuffer",
          timeout: 120000
        }
      );

      const buffer = Buffer.from(response.data);
      const contentType = response.headers["content-type"] || "";

      if (!contentType.includes("image") || buffer.length < 100) {
        throw new Error("API থেকে valid image পাওয়া যায়নি!");
      }

      fs.writeFileSync(tempFile, buffer);

      await message.reply({
        body: `✅  AI EDIT COMPLETE`,
        attachment: fs.createReadStream(tempFile)
      });

    } catch (error) {
      console.error("EDIT ERROR:", error);

      message.reply(
        `❌ Image Edit Failed!\n${error.message}`
      );

    } finally {
      setTimeout(() => {
        if (fs.existsSync(tempFile)) {
          fs.unlink(tempFile, () => {});
        }
      }, 30000);
    }
  }
};
