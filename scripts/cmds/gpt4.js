"use strict";

const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const GPT_API = "https://xalman-apis.vercel.app/api/gptimg";
const EDIT_API = "https://xalman-apis.vercel.app/api/edit";

module.exports = {
  config: {
    name: "gpt",
    aliases: ["gptimg", "ai"],
    version: "6.0",
    author: "Bokkor x69",
    countDown: 5,
    role: 0,
    shortDescription: "AI Chat & Image",
    longDescription: "AI chat, image generation and image editing.",
    category: "AI"
  },

  onStart: async function ({ message, args, event, api }) {
    const prompt = args.join(" ").trim();
    const messageID = event.messageID;

    try {

      /*
       * ==========================================================
       * GPT -E
       * IMAGE EDIT USING /api/edit
       *
       * Example:
       * gpt -e change background to beach
       * ==========================================================
       */

      if (
        args[0] &&
        ["-e", "--edit", "edit"].includes(args[0].toLowerCase())
      ) {
        const editPrompt = args.slice(1).join(" ").trim();

        if (event.type !== "message_reply") {
          return message.reply(
            "❌ 𝐏𝐥𝐞𝐚𝐬𝐞 𝐫𝐞𝐩𝐥𝐲 𝐭𝐨 𝐚𝐧 𝐢𝐦𝐚𝐠𝐞.\n\n" +
            "𝐄𝐱𝐚𝐦𝐩𝐥𝐞:\n" +
            "gpt -e change background to beach"
          );
        }

        const attachments = event.messageReply?.attachments || [];

        const image = attachments.find(
          att => att?.type === "photo" && att?.url
        );

        if (!image) {
          return message.reply(
            "❌ 𝐏𝐥𝐞𝐚𝐬𝐞 𝐫𝐞𝐩𝐥𝐲 𝐭𝐨 𝐚 𝐩𝐡𝐨𝐭𝐨."
          );
        }

        if (!editPrompt) {
          return message.reply(
            "📝 𝐏𝐥𝐞𝐚𝐬𝐞 𝐠𝐢𝐯𝐞 𝐚𝐧 𝐞𝐝𝐢𝐭 𝐩𝐫𝐨𝐦𝐩𝐭."
          );
        }

        return editImage({
          api,
          message,
          event,
          imageUrl: image.url,
          prompt: editPrompt,
          useOriginalEditAPI: true
        });
      }


      /*
       * ==========================================================
       * GPT -G
       * IMAGE GENERATION
       *
       * Example:
       * gpt -g a boy standing in rain
       * ==========================================================
       */

      if (
        args[0] &&
        ["-g", "--generate", "generate"].includes(args[0].toLowerCase())
      ) {
        const generatePrompt = args.slice(1).join(" ").trim();

        if (!generatePrompt) {
          return message.reply(
            "📝 𝐏𝐥𝐞𝐚𝐬𝐞 𝐠𝐢𝐯𝐞 𝐚𝐧 𝐢𝐦𝐚𝐠𝐞 𝐩𝐫𝐨𝐦𝐩𝐭.\n\n" +
            "𝐄𝐱𝐚𝐦𝐩𝐥𝐞:\n" +
            "gpt -g a boy standing in rain"
          );
        }

        return generateImage({
          api,
          message,
          event,
          prompt: generatePrompt
        });
      }


      /*
       * ==========================================================
       * REPLY TO IMAGE
       *
       * gpt make background beautiful
       *
       * Uses /api/gptimg with image_url
       * ==========================================================
       */

      if (event.type === "message_reply") {
        const attachments = event.messageReply?.attachments || [];

        const image = attachments.find(
          att => att?.type === "photo" && att?.url
        );

        if (image) {

          if (!prompt) {
            return message.reply(
              "📝 𝐏𝐥𝐞𝐚𝐬𝐞 𝐭𝐞𝐥𝐥 𝐦𝐞 𝐰𝐡𝐚𝐭 𝐭𝐨 𝐝𝐨 𝐰𝐢𝐭𝐡 𝐭𝐡𝐞 𝐢𝐦𝐚𝐠𝐞."
            );
          }

          return editImage({
            api,
            message,
            event,
            imageUrl: image.url,
            prompt,
            useOriginalEditAPI: false
          });
        }
      }


      /*
       * ==========================================================
       * NORMAL GPT CHAT
       *
       * gpt hello
       *
       * Same Xalman API
       * ==========================================================
       */

      if (!prompt) {
        return message.reply(
          "━━━━━━━━━━━━━━━━━━\n" +
          "🤖 𝐆𝐏𝐓 𝐀𝐈\n" +
          "━━━━━━━━━━━━━━━━━━\n\n" +
          "𝐄𝐱𝐚𝐦𝐩𝐥𝐞:\n" +
          "• gpt hello\n" +
          "• gpt -g a beautiful sunset\n" +
          "• gpt -e change background\n\n" +
          "━━━━━━━━━━━━━━━━━━"
        );
      }

      return normalChat({
        api,
        message,
        event,
        prompt
      });

    } catch (error) {

      console.error(
        "[GPT ERROR]",
        error?.response?.status || error.message
      );

      api.setMessageReaction(
        "❌",
        messageID,
        () => {},
        true
      );

      return message.reply(
        "❌ 𝐀𝐧 𝐞𝐫𝐫𝐨𝐫 𝐨𝐜𝐜𝐮𝐫𝐫𝐞𝐝.\n" +
        "𝐏𝐥𝐞𝐚𝐬𝐞 𝐭𝐫𝐲 𝐚𝐠𝐚𝐢𝐧."
      );
    }
  }
};


/*
 * ================================================================
 * NORMAL CHAT
 * ================================================================
 */

async function normalChat({
  api,
  message,
  event,
  prompt
}) {

  api.setMessageReaction(
    "⏳",
    event.messageID,
    () => {},
    true
  );

  try {

    const response = await axios({
      method: "GET",
      url: GPT_API,
      params: {
        prompt: prompt
      },
      responseType: "arraybuffer",
      timeout: 240000,
      validateStatus: () => true
    });

    const contentType =
      String(response.headers["content-type"] || "").toLowerCase();

    const buffer = Buffer.from(response.data);

    /*
     * ------------------------------------------------------------
     * JSON RESPONSE
     * ------------------------------------------------------------
     */

    if (
      contentType.includes("application/json") ||
      contentType.includes("text/json")
    ) {

      let data;

      try {
        data = JSON.parse(buffer.toString("utf8"));
      } catch (e) {
        throw new Error("Invalid JSON response");
      }

      const text =
        data.response ||
        data.reply ||
        data.message ||
        data.answer ||
        data.text ||
        data.result;

      if (text) {

        api.setMessageReaction(
          "✅",
          event.messageID,
          () => {},
          true
        );

        return message.reply(String(text));
      }

      throw new Error("No text found in API response");
    }


    /*
     * ------------------------------------------------------------
     * IMAGE RESPONSE
     *
     * If API sends image for normal prompt,
     * send it as image.
     * ------------------------------------------------------------
     */

    if (contentType.startsWith("image/")) {

      return sendImage({
        api,
        message,
        event,
        buffer
      });
    }


    /*
     * ------------------------------------------------------------
     * PLAIN TEXT RESPONSE
     * ------------------------------------------------------------
     */

    const text = buffer.toString("utf8").trim();

    if (text) {

      /*
       * Sometimes APIs return JSON without proper content-type.
       */

      try {

        const data = JSON.parse(text);

        const reply =
          data.response ||
          data.reply ||
          data.message ||
          data.answer ||
          data.text ||
          data.result;

        if (reply) {

          api.setMessageReaction(
            "✅",
            event.messageID,
            () => {},
            true
          );

          return message.reply(String(reply));
        }

      } catch (e) {
        // Not JSON, use as normal text
      }

      api.setMessageReaction(
        "✅",
        event.messageID,
        () => {},
        true
      );

      return message.reply(text);
    }


    throw new Error("Empty API response");

  } catch (error) {

    console.error(
      "[NORMAL CHAT ERROR]",
      error?.response?.status || error.message
    );

    api.setMessageReaction(
      "❌",
      event.messageID,
      () => {},
      true
    );

    return message.reply(
      "❌ 𝐆𝐏𝐓 𝐜𝐨𝐮𝐥𝐝 𝐧𝐨𝐭 𝐫𝐞𝐬𝐩𝐨𝐧𝐝.\n" +
      "𝐏𝐥𝐞𝐚𝐬𝐞 𝐭𝐫𝐲 𝐚𝐠𝐚𝐢𝐧."
    );
  }
}


/*
 * ================================================================
 * IMAGE GENERATION
 * ================================================================
 */

async function generateImage({
  api,
  message,
  event,
  prompt
}) {

  api.setMessageReaction(
    "⏳",
    event.messageID,
    () => {},
    true
  );

  try {

    const response = await axios({
      method: "GET",
      url: GPT_API,
      params: {
        prompt: prompt
      },
      responseType: "arraybuffer",
      timeout: 240000
    });

    const buffer = Buffer.from(response.data);

    if (!buffer || buffer.length < 100) {
      throw new Error("Invalid image");
    }

    return sendImage({
      api,
      message,
      event,
      buffer
    });

  } catch (error) {

    console.error(
      "[IMAGE GENERATION ERROR]",
      error?.response?.status || error.message
    );

    api.setMessageReaction(
      "❌",
      event.messageID,
      () => {},
      true
    );

    return message.reply(
      "❌ 𝐈𝐦𝐚𝐠𝐞 𝐠𝐞𝐧𝐞𝐫𝐚𝐭𝐢𝐨𝐧 𝐟𝐚𝐢𝐥𝐞𝐝.\n" +
      "𝐏𝐥𝐞𝐚𝐬𝐞 𝐭𝐫𝐲 𝐚𝐠𝐚𝐢𝐧."
    );
  }
}


/*
 * ================================================================
 * IMAGE EDIT
 * ================================================================
 */

async function editImage({
  api,
  message,
  event,
  imageUrl,
  prompt,
  useOriginalEditAPI
}) {

  api.setMessageReaction(
    "⏳",
    event.messageID,
    () => {},
    true
  );

  try {

    let response;

    /*
     * ------------------------------------------------------------
     * gpt -e
     *
     * Uses the user's original standalone edit API:
     *
     * /api/edit?img=...&prompt=...
     * ------------------------------------------------------------
     */

    if (useOriginalEditAPI) {

      response = await axios({
        method: "GET",
        url: EDIT_API,
        params: {
          img: imageUrl,
          prompt: prompt
        },
        responseType: "arraybuffer",
        timeout: 240000
      });

    }

    /*
     * ------------------------------------------------------------
     * Reply-to-image without -e
     *
     * Uses:
     *
     * /api/gptimg?prompt=...&image_url=...
     * ------------------------------------------------------------
     */

    else {

      response = await axios({
        method: "GET",
        url: GPT_API,
        params: {
          prompt: prompt,
          image_url: imageUrl
        },
        responseType: "arraybuffer",
        timeout: 240000
      });

    }

    const buffer = Buffer.from(response.data);

    if (!buffer || buffer.length < 100) {
      throw new Error("Invalid edited image");
    }

    return sendImage({
      api,
      message,
      event,
      buffer
    });

  } catch (error) {

    console.error(
      "[IMAGE EDIT ERROR]",
      error?.response?.status || error.message
    );

    api.setMessageReaction(
      "❌",
      event.messageID,
      () => {},
      true
    );

    return message.reply(
      "❌ 𝐈𝐦𝐚𝐠𝐞 𝐞𝐝𝐢𝐭 𝐟𝐚𝐢𝐥𝐞𝐝.\n" +
      "𝐏𝐥𝐞𝐚𝐬𝐞 𝐭𝐫𝐲 𝐚𝐠𝐚𝐢𝐧."
    );
  }
}


/*
 * ================================================================
 * SEND IMAGE
 * ================================================================
 */

async function sendImage({
  api,
  message,
  event,
  buffer
}) {

  const cacheDir = path.join(
    __dirname,
    "cache",
    "trash"
  );

  await fs.ensureDir(cacheDir);

  const filePath = path.join(
    cacheDir,
    `gpt_${Date.now()}.jpg`
  );

  try {

    await fs.writeFile(filePath, buffer);

    api.setMessageReaction(
      "✅",
      event.messageID,
      () => {},
      true
    );

    await message.reply({
      body: "𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 image 𝐁𝐚𝐛𝐲 >𝟑 🎀",
      attachment: fs.createReadStream(filePath)
    });

    setTimeout(async () => {
      try {
        if (await fs.pathExists(filePath)) {
          await fs.remove(filePath);
        }
      } catch (e) {}
    }, 5000);

  } catch (error) {

    console.error("[SEND IMAGE ERROR]", error.message);

    try {
      if (await fs.pathExists(filePath)) {
        await fs.remove(filePath);
      }
    } catch (e) {}

    return message.reply(
      "❌ 𝐈𝐦𝐚𝐠𝐞 𝐬𝐞𝐧𝐝 𝐤𝐨𝐫𝐚 𝐠𝐞𝐥𝐨 𝐧𝐚."
    );
  }
}