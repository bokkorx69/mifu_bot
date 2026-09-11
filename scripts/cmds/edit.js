const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const mahmud = async () => {
  const base = await axios.get(
    "https://raw.githubusercontent.com/mahmudx7/HINATA/main/baseApiUrl.json"
  );

  return base.data.mahmud;
};

module.exports = {
  config: {
    name: "edit",
    aliases: ["imgedit"],
    version: "1.7",
    author: "MahMUD",
    countDown: 10,
    role: 0,
    category: "image"
  },

  onStart: async function ({ api, event, args, message }) {
    const prompt = args.join(" ");
    const repliedImage = event.messageReply?.attachments?.[0];

    if (!prompt || !repliedImage || repliedImage.type !== "photo") {
      return message.reply(
        "❌ 𝐁𝐛𝐲, 𝐩𝐥𝐞𝐚𝐬𝐞 𝐫𝐞𝐩𝐥𝐲 𝐭𝐨 𝐚 𝐩𝐡𝐨𝐭𝐨 𝐚𝐧𝐝 𝐭𝐞𝐥𝐥 𝐦𝐞 𝐰𝐡𝐚𝐭 𝐭𝐨 𝐞𝐝𝐢𝐭! 🪄"
      );
    }

    const cacheDir = path.join(__dirname, "cache");
    const imgPath = path.join(
      cacheDir,
      `${Date.now()}_edit.jpg`
    );

    await fs.ensureDir(cacheDir);

    try {
      await api.setMessageReaction(
        "⏳",
        event.messageID,
        () => {},
        true
      );

      const baseURL = await mahmud();

      const res = await axios.post(
        `${baseURL}/api/edit`,
        {
          prompt: prompt,
          imageUrl: repliedImage.url
        },
        {
          responseType: "arraybuffer"
        }
      );

      await fs.writeFile(
        imgPath,
        Buffer.from(res.data)
      );

      await api.setMessageReaction(
        "✅",
        event.messageID,
        () => {},
        true
      );

      await message.reply({
        body: "✅ 𝐇𝐞𝐫𝐞'𝐬 𝐲𝐨𝐮𝐫 𝐞𝐝𝐢𝐭𝐞𝐝 𝐢𝐦𝐚𝐠𝐞",
        attachment: fs.createReadStream(imgPath)
      });

    } catch (err) {
      console.error("Edit Command Error:", err);

      await api.setMessageReaction(
        "❌",
        event.messageID,
        () => {},
        true
      );

      await message.reply(
        `❌ 𝐅𝐚𝐢𝐥𝐞𝐝 𝐭𝐨 𝐞𝐝𝐢𝐭 𝐭𝐡𝐞 𝐢𝐦𝐚𝐠𝐞.\n\n` +
        `𝐄𝐫𝐫𝐨𝐫: ${err.message}`
      );

    } finally {
      setTimeout(() => {
        if (fs.existsSync(imgPath)) {
          fs.unlinkSync(imgPath);
        }
      }, 10000);
    }
  }
};