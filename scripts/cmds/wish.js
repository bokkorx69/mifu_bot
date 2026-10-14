const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { loadImage, createCanvas } = require("canvas");

const BG_URL =
  "https://i.postimg.cc/k4RS69d8/20230921-195836.png";

const CACHE_DIR = path.join(__dirname, "cache");
const BG_CACHE = path.join(CACHE_DIR, "bgc.png");

// Download image with retries
async function downloadImage(url, outputPath, retries = 3) {
  let lastError;

  for (let attempt = 1; attempt <= retries; attempt++) {
    const tempPath = `${outputPath}.${process.pid}.tmp`;

    try {
      const response = await axios.get(url, {
        responseType: "arraybuffer",
        timeout: 60000,
        maxRedirects: 5,
        headers: {
          "User-Agent": "Mozilla/5.0"
        }
      });

      await fs.outputFile(tempPath, Buffer.from(response.data));

      // Validate image before saving
      await loadImage(tempPath);

      await fs.move(tempPath, outputPath, {
        overwrite: true
      });

      return outputPath;
    } catch (error) {
      lastError = error;
      await fs.remove(tempPath).catch(() => {});

      console.error(
        `[WISH] Download ${attempt}/${retries}:`,
        error.message
      );

      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, 1500));
      }
    }
  }

  throw new Error(
    `Image download failed: ${
      lastError?.response?.status ||
      lastError?.code ||
      lastError?.message ||
      "Unknown error"
    }`
  );
}

// BG downloads once and remains cached
async function getBackground() {
  await fs.ensureDir(CACHE_DIR);

  if (await fs.pathExists(BG_CACHE)) {
    try {
      await loadImage(BG_CACHE);
      return BG_CACHE;
    } catch {
      await fs.remove(BG_CACHE).catch(() => {});
    }
  }

  await downloadImage(BG_URL, BG_CACHE);
  return BG_CACHE;
}

// Text wrapping
function wrapText(ctx, text, maxWidth) {
  const words = String(text || "").split(/\s+/);
  const lines = [];
  let line = "";

  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;

    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = testLine;
    }
  }

  if (line) lines.push(line);

  return lines;
}

module.exports = {
  config: {
    name: "wish",
    version: "5.0.0",
    author: "MOHAMMAD AKASH",
    role: 0,
    shortDescription: "Birthday wish card",
    longDescription: "Generate a birthday card using the user's profile avatar",
    category: "birthday",
    guide: {
      en: "{pn} @tag"
    }
  },

  onStart: async function ({ api, event, usersData }) {
    await fs.ensureDir(CACHE_DIR);

    const jobID =
      `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const avatarPath = path.join(
      CACHE_DIR,
      `avt_${jobID}.img`
    );

    const outputPath = path.join(
      CACHE_DIR,
      `wish_${jobID}.png`
    );

    let attachmentStream;

    try {
      // Identify target: replied user > mentioned user > sender
      let targetID;

      if (
        event.type === "message_reply" &&
        event.messageReply?.senderID
      ) {
        targetID = String(event.messageReply.senderID);
      } else {
        const mentionIDs = Object.keys(event.mentions || {});
        targetID = String(mentionIDs[0] || event.senderID);
      }

      const targetName =
        (await usersData.getName(targetID)) || "Friend";

      const senderName =
        (await usersData.getName(event.senderID)) || "Someone";

      // Get the actual avatar URL from the bot's user database
      const avatarURL = await usersData.getAvatarUrl(targetID);

      if (!avatarURL) {
        throw new Error("User profile avatar URL পাওয়া যায়নি");
      }

      // Get cached background
      const bgPath = await getBackground();

      // Download actual user avatar for this card
      await downloadImage(avatarURL, avatarPath);

      // Load images
      const bg = await loadImage(bgPath);
      const avatar = await loadImage(avatarPath);

      const canvas = createCanvas(bg.width, bg.height);
      const ctx = canvas.getContext("2d");

      // Background
      ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);

      // Circular avatar
      const avatarX = 70;
      const avatarY = 270;
      const avatarSize = 400;

      ctx.save();
      ctx.beginPath();
      ctx.arc(
        avatarX + avatarSize / 2,
        avatarY + avatarSize / 2,
        avatarSize / 2,
        0,
        Math.PI * 2
      );
      ctx.clip();

      const side = Math.min(avatar.width, avatar.height);
      const cropX = (avatar.width - side) / 2;
      const cropY = (avatar.height - side) / 2;

      ctx.drawImage(
        avatar,
        cropX,
        cropY,
        side,
        side,
        avatarX,
        avatarY,
        avatarSize,
        avatarSize
      );

      ctx.restore();

      // Name
      ctx.save();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 40px Arial";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
      ctx.shadowBlur = 5;

      const nameLines = wrapText(
        ctx,
        targetName,
        Math.max(100, canvas.width - 600)
      );

      nameLines.forEach((line, index) => {
        ctx.fillText(line, 550, 420 + index * 52);
      });

      ctx.restore();

      // Save final card
      await fs.writeFile(
        outputPath,
        canvas.toBuffer("image/png")
      );

      // Birthday caption
      const caption =
        `✨ Happy Birthday, ${targetName}! ✨\n\n` +
        `আজকের এই দিনটা তোমার জন্য অতি বিশেষ! 🌟\n` +
        `কারণ আজ তোমার জন্মদিন — Happiness & Blessings-এর দিন! 💖\n\n` +
        `তোমার হাসি যেন সবসময় এমনই উজ্জ্বল থাকে,\n` +
        `স্বপ্নগুলো সত্যি হোক,\n` +
        `জীবনটা রঙে ভরে উঠুক আনন্দে! ✨✨\n\n` +
        `🎉 Many Many Happy Returns Of The Day 🎉\n` +
        `🕊️ আল্লাহ তোমার জীবনের প্রতিটি পথ সহজ করে দিন!\n\n` +
        `— Best Wishes From: ${senderName} 💙`;

      // Send image and mention
      attachmentStream = fs.createReadStream(outputPath);

      await new Promise((resolve, reject) => {
        let finished = false;

        const done = (error, info) => {
          if (finished) return;
          finished = true;

          if (error) reject(error);
          else resolve(info);
        };

        attachmentStream.once("error", done);

        api.sendMessage(
          {
            body: caption,
            mentions: [
              {
                id: targetID,
                tag: targetName
              }
            ],
            attachment: attachmentStream
          },
          event.threadID,
          (error, info) => done(error, info),
          event.messageID
        );
      });

    } catch (error) {
      console.error("[WISH ERROR]", error.stack || error);

      const reason = error.response?.status
        ? `HTTP ${error.response.status}`
        : error.message || "Unknown error";

      api.sendMessage(
        `❌ Birthday Wish তৈরি করা যায়নি।\nকারণ: ${reason}`,
        event.threadID,
        undefined,
        event.messageID
      );

    } finally {
      if (attachmentStream && !attachmentStream.destroyed) {
        attachmentStream.destroy();
      }

      // Delete temporary files only.
      // Keep cache/bgc.png permanently.
      await Promise.all([
        fs.remove(avatarPath).catch(() => {}),
        fs.remove(outputPath).catch(() => {})
      ]);
    }
  }
};