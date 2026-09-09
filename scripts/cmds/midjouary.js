"use strict";

const axios = require("axios");
const fs = require("fs");
const path = require("path");
const Jimp = require("jimp");

const API_BASE = "https://xalman-apis.vercel.app";
const TEMP_DIR = path.join(__dirname, "cache");

if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

const TEMP_FILES = new Set();

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Delete file safely
 */
function deleteFile(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    TEMP_FILES.delete(filePath);
  } catch {}
}

/**
 * Auto delete file after delay
 */
function autoDelete(filePath, delay = 3000) {
  if (!filePath) return;

  TEMP_FILES.add(filePath);

  setTimeout(() => {
    deleteFile(filePath);
  }, delay);

  // Safety fallback
  setTimeout(() => {
    deleteFile(filePath);
  }, 60 * 60 * 1000);
}

/**
 * Download image with retry
 */
async function downloadWithRetry(url, filePath, retries = 5) {
  let lastError;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await axios.get(url, {
        responseType: "arraybuffer",
        timeout: 120000,
        headers: {
          "User-Agent": "Mozilla/5.0",
          Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8"
        },
        validateStatus: status => status >= 200 && status < 300
      });

      fs.writeFileSync(filePath, response.data);

      if (!fs.existsSync(filePath)) {
        throw new Error("Image file was not created");
      }

      return filePath;
    } catch (err) {
      lastError = err;

      console.log(
        `⚠️ Image download failed ${attempt}/${retries}:`,
        err.message
      );

      deleteFile(filePath);

      if (attempt < retries) {
        await sleep(2000 * attempt);
      }
    }
  }

  throw lastError || new Error("Image download failed");
}

/**
 * Get Xalman Midjourney response
 *
 * IMPORTANT:
 * Xalman sometimes returns HTTP 502 while the JSON body itself
 * contains status:true and valid image URLs.
 */
async function generateImages(prompt, ratio) {
  const apiUrl =
    `${API_BASE}/api/midjourney` +
    `?prompt=${encodeURIComponent(prompt)}` +
    `&ratio=${encodeURIComponent(ratio)}`;

  let lastError = null;

  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      console.log(`🔄 Xalman API attempt ${attempt}/5`);

      const response = await axios.get(apiUrl, {
        timeout: 240000,

        headers: {
          Accept: "application/json",
          "User-Agent": "Mozilla/5.0"
        },

        // VERY IMPORTANT:
        // Accept 502 because API may return valid JSON with HTTP 502
        validateStatus: () => true
      });

      const data = response.data;

      console.log(
        `Xalman API → HTTP ${response.status} | API status: ${data?.status}`
      );

      /**
       * Treat response as SUCCESS if body is valid,
       * regardless of HTTP status.
       */
      if (
        data &&
        data.status === true &&
        Array.isArray(data.images) &&
        data.images.length > 0
      ) {
        console.log(
          `✅ Xalman API success → ${data.images.length} images`
        );

        return data;
      }

      lastError = new Error(
        data?.message ||
        `Xalman API returned HTTP ${response.status}`
      );
    } catch (err) {
      lastError = err;

      console.log(
        `❌ Xalman API attempt ${attempt} failed:`,
        err.message
      );
    }

    if (attempt < 5) {
      await sleep(3000 * attempt);
    }
  }

  throw lastError || new Error("Xalman API failed");
}

/**
 * Create 2x2 grid
 */
async function createGrid(imagePaths, outputPath) {
  const images = [];

  for (const file of imagePaths) {
    const img = await Jimp.read(file);
    images.push(img);
  }

  if (!images.length) {
    throw new Error("No images available for grid");
  }

  const width = Math.max(...images.map(img => img.bitmap.width));
  const height = Math.max(...images.map(img => img.bitmap.height));

  const gridWidth = width * 2;
  const gridHeight = height * 2;

  const canvas = new Jimp(gridWidth, gridHeight, 0xffffffff);

  for (let i = 0; i < Math.min(images.length, 4); i++) {
    const img = images[i];

    img.contain(width, height);

    const x = (i % 2) * width;
    const y = Math.floor(i / 2) * height;

    canvas.composite(img, x, y);
  }

  await canvas.writeAsync(outputPath);

  return outputPath;
}

module.exports = {
  config: {
    name: "midjourney",
    version: "2.0.0",
    aliases: ["mj"],
    author: "Nazrul / Modified by Bokkor x69",
    countDown: 20,
    role: 0,
    isPremium: true,
    requiredMoney: 1000,

    description: "Generate AI images with Midjourney",

    category: "ai",

    guide: {
      en:
        "{pn} [prompt]\n" +
        "{pn} [prompt] --ar 16:9"
    }
  },

  onStart: async function ({ event, args, message }) {
    let prompt = args.join(" ").trim();

    if (!prompt) {
      return message.reply(
        "❌ Please provide a prompt.\n\n" +
        "Example:\n" +
        "mj cat\n" +
        "mj cyberpunk city --ar 16:9"
      );
    }

    /**
     * Ratio detection
     */
    let ratio = "1:1";

    const ratioMatch = prompt.match(
      /(?:--ar|-)(\d+:\d+)/i
    );

    if (ratioMatch) {
      ratio = ratioMatch[1];

      prompt = prompt
        .replace(ratioMatch[0], "")
        .trim();
    }

    if (!prompt) {
      return message.reply("❌ Please provide a valid prompt.");
    }

    /**
     * Waiting message
     */
    const waitingMessage = await message.reply(
      "𝐇𝐞𝐥𝐥𝐨 𝐁𝐛𝐲 🎀\n" +
      "𝐂𝐫𝐞𝐚𝐭𝐢𝐧𝐠 𝟒 𝐌𝐢𝐝𝐣𝐨𝐮𝐫𝐧𝐞𝐲 𝐢𝐦𝐚𝐠𝐞𝐬...\n" +
      "𝐏𝐥𝐞𝐚𝐬𝐞 𝐰𝐚𝐢𝐭 𝐚 𝐦𝐨𝐦𝐞𝐧𝐭..."
    );

    const downloadedFiles = [];
    let gridFile = null;

    try {
      /**
       * Generate images
       */
      const data = await generateImages(prompt, ratio);

      const imageUrls = data.images.slice(0, 4);

      if (!imageUrls.length) {
        throw new Error("No images returned from API");
      }

      /**
       * Download images
       */
      for (let i = 0; i < imageUrls.length; i++) {
        const filePath = path.join(
          TEMP_DIR,
          `mj_${Date.now()}_${i + 1}.png`
        );

        console.log(
          `⬇️ Downloading image ${i + 1}/${imageUrls.length}`
        );

        await downloadWithRetry(
          imageUrls[i],
          filePath,
          5
        );

        downloadedFiles.push(filePath);
      }

      /**
       * Create grid
       */
      gridFile = path.join(
        TEMP_DIR,
        `mj_grid_${Date.now()}.jpg`
      );

      await createGrid(
        downloadedFiles,
        gridFile
      );

      /**
       * Delete downloaded individual images
       * after grid has been created.
       */
      for (const file of downloadedFiles) {
        deleteFile(file);
      }

      /**
       * Send grid
       */
      const sentMessage = await message.reply({
        body:
          `𝐌𝐢𝐝𝐣𝐨𝐮𝐫𝐧𝐞𝐲 𝐑𝐞𝐬𝐮𝐥𝐭 🎨\n\n` +
          `𝐏𝐫𝐨𝐦𝐩𝐭: ${prompt}\n` +
          `𝐑𝐚𝐭𝐢𝐨: ${ratio}\n\n` +
          `𝐑𝐞𝐩𝐥𝐲 𝟏-𝟒 𝐭𝐨 𝐠𝐞𝐭 𝐚 𝐬𝐢𝐧𝐠𝐥𝐞 𝐢𝐦𝐚𝐠𝐞.`,
        attachment: fs.createReadStream(gridFile)
      });

      /**
       * Auto delete grid
       */
      autoDelete(gridFile, 3000);

      /**
       * Save reply information
       */
      if (
        global.GoatBot &&
        global.GoatBot.onReply &&
        sentMessage &&
        sentMessage.messageID
      ) {
        global.GoatBot.onReply.set(
          sentMessage.messageID,
          {
            commandName: this.config.name,
            messageID: sentMessage.messageID,
            author: event.senderID,
            images: imageUrls,
            prompt,
            ratio
          }
        );
      }

      /**
       * Delete waiting message
       */
      try {
        if (
          waitingMessage &&
          waitingMessage.messageID &&
          global.GoatBot &&
          global.GoatBot.api
        ) {
          global.GoatBot.api.unsendMessage(
            waitingMessage.messageID
          );
        }
      } catch {}
    } catch (error) {
      console.error(
        "❌ MIDJOURNEY ERROR:",
        error
      );

      /**
       * Cleanup
       */
      for (const file of downloadedFiles) {
        deleteFile(file);
      }

      if (gridFile) {
        deleteFile(gridFile);
      }

      try {
        if (
          waitingMessage &&
          waitingMessage.messageID &&
          global.GoatBot &&
          global.GoatBot.api
        ) {
          global.GoatBot.api.unsendMessage(
            waitingMessage.messageID
          );
        }
      } catch {}

      return message.reply(
        `❌ Error: ${error.message}`
      );
    }
  },

  onReply: async function ({
    event,
    Reply,
    message
  }) {
    try {
      const choice = parseInt(
        event.body?.trim()
      );

      if (
        isNaN(choice) ||
        choice < 1 ||
        choice > Reply.images.length
      ) {
        return message.reply(
          `❌ Please reply with a number between 1-${Reply.images.length}.`
        );
      }

      const imageUrl =
        Reply.images[choice - 1];

      const filePath = path.join(
        TEMP_DIR,
        `mj_single_${Date.now()}_${choice}.png`
      );

      /**
       * Download selected image
       */
      await downloadWithRetry(
        imageUrl,
        filePath,
        5
      );

      /**
       * Send selected image
       */
      await message.reply({
        body:
          `𝐌𝐢𝐝𝐣𝐨𝐮𝐫𝐧𝐞𝐲 𝐈𝐦𝐚𝐠𝐞 ${choice} 🎨`,
        attachment: fs.createReadStream(filePath)
      });

      /**
       * Delete after sending
       */
      autoDelete(filePath, 3000);

    } catch (error) {
      console.error(
        "❌ MIDJOURNEY REPLY ERROR:",
        error
      );

      return message.reply(
        `❌ Error: ${error.message}`
      );
    }
  }
};