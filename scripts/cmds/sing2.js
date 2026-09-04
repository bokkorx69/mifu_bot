"use strict";

const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const os = require("os");
const yts = require("yt-search");
const { Shazam } = require("node-shazam");

const shazam = new Shazam();
const pendingSongs = new Map();

const DOWNLOAD_API =
  "https://core.apis-noob-x69.rf.gd/api/sing2?url=";

const CACHE_EXPIRE = 10 * 60 * 1000;

/* =========================================================
   BOLD UNICODE FONT
========================================================= */

function bold(text) {
  const normal =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

  const styled =
    "𝐀𝐁𝐂𝐃𝐄𝐅𝐆𝐇𝐈𝐉𝐊𝐋𝐌𝐍𝐎𝐏𝐐𝐑𝐒𝐓𝐔𝐕𝐖𝐗𝐘𝐙" +
    "𝐚𝐛𝐜𝐝𝐞𝐟𝐠𝐡𝐢𝐣𝐤𝐥𝐦𝐧𝐨𝐩𝐪𝐫𝐬𝐭𝐮𝐯𝐰𝐱𝐲𝐳" +
    "𝟎𝟏𝟐𝟑𝟒𝟓𝟔𝟕𝟖𝟗";

  return String(text)
    .split("")
    .map(char => {
      const index = normal.indexOf(char);
      return index === -1 ? char : styled[index];
    })
    .join("");
}

/* =========================================================
   GET BUFFER
========================================================= */

async function getBuffer(url, timeout = 30000) {
  const response = await axios.get(url, {
    responseType: "arraybuffer",
    timeout,
    maxContentLength: 50 * 1024 * 1024,
    maxBodyLength: 50 * 1024 * 1024
  });

  return Buffer.from(response.data);
}

/* =========================================================
   SAFE FILE DELETE
========================================================= */

async function removeFile(file) {
  try {
    if (file && await fs.pathExists(file)) {
      await fs.remove(file);
    }
  } catch (error) {}
}

/* =========================================================
   AUTO CACHE CLEANER
========================================================= */

setInterval(() => {
  const now = Date.now();

  for (const [key, song] of pendingSongs.entries()) {

    if (now - song.createdAt > CACHE_EXPIRE) {

      pendingSongs.delete(key);

      console.log(
        "[SHAZAM CACHE] Auto deleted:",
        key
      );
    }
  }

}, 60 * 1000);

/* =========================================================
   MODULE
========================================================= */

module.exports = {

  config: {
    name: "shazam",
    aliases: ["finds", "find", "sing2"],
    version: "9.0.0",
    author: "Bokkor x69",
    countDown: 5,
    role: 0,
    description: "Identify songs from audio/video.",
    category: "𝐌𝐄𝐃𝐈𝐀",
    guide: "{pn} [reply to audio/video]"
  },

  /* =======================================================
     SHAZAM
  ======================================================= */

  onStart: async function ({
    api,
    event,
    message
  }) {

    const {
      threadID,
      messageID,
      messageReply,
      senderID
    } = event;

    /* -----------------------------------------------------
       CHECK ATTACHMENT
    ----------------------------------------------------- */

    if (!messageReply?.attachments?.length) {

      return message.reply(
        "𝐏𝐥𝐞𝐚𝐬𝐞 𝐫𝐞𝐩𝐥𝐲 𝐭𝐨 𝐚𝐧 𝐚𝐮𝐝𝐢𝐨 𝐨𝐫 𝐯𝐢𝐝𝐞𝐨 𝐟𝐢𝐥𝐞."
      );
    }

    const attachment =
      messageReply.attachments[0];

    /* -----------------------------------------------------
       MEDIA URL
    ----------------------------------------------------- */

    const mediaUrl =
      attachment.url ||
      attachment.playable_url ||
      attachment.audio_url ||
      attachment.raw?.playable_url ||
      attachment.raw?.audio_playable_url ||
      attachment.raw?.playableUrl ||
      attachment.raw?.url;

    if (!mediaUrl) {

      return message.reply(
        "𝐍𝐨 𝐩𝐥𝐚𝐲𝐚𝐛𝐥𝐞 𝐚𝐮𝐝𝐢𝐨/𝐯𝐢𝐝𝐞𝐨 𝐟𝐨𝐮𝐧𝐝."
      );
    }

    const pendingKey =
      `${threadID}_${senderID}`;

    const tempMedia =
      path.join(
        os.tmpdir(),
        `shazam_${Date.now()}_${senderID}.mp3`
      );

    let thumbnailFile = null;

    try {

      /* ===================================================
         REACTION
      =================================================== */

      api.setMessageReaction(
        "⏳",
        messageID,
        () => {},
        true
      );

      /* ===================================================
         1. DOWNLOAD MEDIA
      =================================================== */

      console.log(
        "[SHAZAM] Downloading media..."
      );

      const mediaBuffer =
        await getBuffer(
          mediaUrl,
          60000
        );

      await fs.writeFile(
        tempMedia,
        mediaBuffer
      );

      /* ===================================================
         2. SHAZAM RECOGNITION
      =================================================== */

      console.log(
        "[SHAZAM] Recognizing song..."
      );

      const result =
        await shazam.recognise(
          tempMedia,
          "en-US"
        );

      console.log(
        "[SHAZAM RESULT]",
        JSON.stringify(
          result,
          null,
          2
        )
      );

      if (!result) {

        api.setMessageReaction(
          "❌",
          messageID,
          () => {},
          true
        );

        return message.reply(
          "𝐂𝐨𝐮𝐥𝐝 𝐧𝐨𝐭 𝐢𝐝𝐞𝐧𝐭𝐢𝐟𝐲 𝐭𝐡𝐢𝐬 𝐬𝐨𝐧𝐠."
        );
      }

      /* ===================================================
         3. SONG INFO
      =================================================== */

      const track =
        result?.track ||
        result?.matches?.[0] ||
        result;

      const title =
        track?.title ||
        "Unknown Song";

      const artist =
        track?.subtitle ||
        track?.artist ||
        "Unknown Artist";

      console.log(
        "[SONG]",
        title,
        "|",
        artist
      );

      /* ===================================================
         4. YOUTUBE SEARCH
      =================================================== */

      const searchQuery =
        `${title} ${artist}`.trim();

      console.log(
        "[YOUTUBE] Searching:",
        searchQuery
      );

      const search =
        await yts(searchQuery);

      if (!search?.videos?.length) {

        api.setMessageReaction(
          "❌",
          messageID,
          () => {},
          true
        );

        return message.reply(
          `𝐒𝐨𝐧𝐠 𝐍𝐚𝐦𝐞: ${bold(title)}\n` +
          `𝐀𝐫𝐭𝐢𝐬𝐭: ${bold(artist)}\n\n` +
          `𝐘𝐨𝐮𝐓𝐮𝐛𝐞 𝐯𝐢𝐝𝐞𝐨 𝐧𝐨𝐭 𝐟𝐨𝐮𝐧𝐝.`
        );
      }

      const video =
        search.videos[0];

      const ytUrl =
        video.url;

      console.log(
        "[YOUTUBE URL]",
        ytUrl
      );

      /* ===================================================
         5. YOUTUBE THUMBNAIL
      =================================================== */

      const thumbnailUrls = [

        `https://i.ytimg.com/vi/${video.videoId}/hq720.jpg`,

        `https://i.ytimg.com/vi/${video.videoId}/maxresdefault.jpg`,

        `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`

      ];

      let thumbnailBuffer = null;

      for (
        const url of thumbnailUrls
      ) {

        try {

          console.log(
            "[THUMBNAIL] Trying:",
            url
          );

          const buffer =
            await getBuffer(
              url,
              15000
            );

          if (
            buffer &&
            buffer.length > 1000
          ) {

            thumbnailBuffer =
              buffer;

            console.log(
              "[THUMBNAIL] Downloaded:",
              url
            );

            break;
          }

        } catch (error) {

          console.log(
            "[THUMBNAIL] Failed:",
            url
          );
        }
      }

      if (!thumbnailBuffer) {

        throw new Error(
          "YouTube thumbnail download failed."
        );
      }

      /* ===================================================
         6. SAVE THUMBNAIL FILE
      =================================================== */

      thumbnailFile =
        path.join(
          os.tmpdir(),
          `shazam_thumb_${Date.now()}_${senderID}.jpg`
        );

      await fs.writeFile(
        thumbnailFile,
        thumbnailBuffer
      );

      /* ===================================================
         7. SAVE SONG CACHE
      =================================================== */

      pendingSongs.set(
        pendingKey,
        {
          title,
          artist,
          ytUrl,
          videoId:
            video.videoId,
          createdAt:
            Date.now()
        }
      );

      console.log(
        "[SHAZAM CACHE] Saved:",
        pendingKey
      );

      /* ===================================================
         8. FIRST MESSAGE
      =================================================== */

      const body =
        `𝐒𝐨𝐧𝐠 𝐍𝐚𝐦𝐞: ${bold(title)}\n` +
        `𝐀𝐫𝐭𝐢𝐬𝐭: ${bold(artist)}\n\n` +
        `𝐑𝐞𝐩𝐥𝐲 𝐰𝐢𝐭𝐡 "𝐬𝐞𝐧𝐝" 𝐭𝐨 𝐠𝐞𝐭 𝐭𝐡𝐞 𝐬𝐨𝐧𝐠.`;

      /* ===================================================
         9. SEND THUMBNAIL
      =================================================== */

      const sent =
        await new Promise(
          (resolve, reject) => {

            api.sendMessage(
              {
                body,

                attachment:
                  fs.createReadStream(
                    thumbnailFile
                  )
              },

              threadID,

              (error, info) => {

                if (error) {

                  console.error(
                    "[THUMBNAIL SEND ERROR]",
                    error
                  );

                  return reject(
                    error
                  );
                }

                resolve(info);
              },

              messageID
            );

          }
        );

      /* ===================================================
         10. REGISTER REPLY
      =================================================== */

      if (
        sent?.messageID &&
        global.GoatBot?.onReply
      ) {

        global.GoatBot.onReply.set(
          sent.messageID,
          {
            commandName:
              this.config.name,

            author:
              senderID,

            messageID:
              sent.messageID,

            pendingKey
          }
        );
      }

      api.setMessageReaction(
        "✅",
        messageID,
        () => {},
        true
      );

    } catch (error) {

      console.error(
        "[SHAZAM ERROR]",
        error?.response?.data ||
        error?.message ||
        error
      );

      pendingSongs.delete(
        pendingKey
      );

      api.setMessageReaction(
        "❌",
        messageID,
        () => {},
        true
      );

      return message.reply(
        "𝐅𝐚𝐢𝐥𝐞𝐝 𝐭𝐨 𝐢𝐝𝐞𝐧𝐭𝐢𝐟𝐲 𝐭𝐡𝐞 𝐬𝐨𝐧𝐠."
      );

    } finally {

      await removeFile(
        tempMedia
      );

      if (thumbnailFile) {
        setTimeout(
          () =>
            removeFile(
              thumbnailFile
            ),
          10000
        );
      }
    }
  },

  /* =======================================================
     REPLY → SEND SONG
  ======================================================= */

  onReply: async function ({
    api,
    event,
    Reply,
    message
  }) {

    const {
      threadID,
      senderID,
      body
    } = event;

    /* -----------------------------------------------------
       ONLY ORIGINAL USER
    ----------------------------------------------------- */

    if (
      String(senderID) !==
      String(Reply.author)
    ) {
      return;
    }

    const text =
      String(body || "")
        .trim()
        .toLowerCase();

    const pendingKey =
      Reply.pendingKey;

    const song =
      pendingSongs.get(
        pendingKey
      );

    /* -----------------------------------------------------
       CACHE NOT FOUND
    ----------------------------------------------------- */

    if (!song) {

      return message.reply(
        "𝐓𝐡𝐢𝐬 𝐬𝐨𝐧𝐠 𝐫𝐞𝐪𝐮𝐞𝐬𝐭 𝐡𝐚𝐬 𝐞𝐱𝐩𝐢𝐫𝐞𝐝."
      );
    }

    /* ===================================================
       CANCEL
    =================================================== */

    if (
      text === "cancel" ||
      text === "c"
    ) {

      pendingSongs.delete(
        pendingKey
      );

      if (
        global.GoatBot?.onReply
      ) {

        global.GoatBot.onReply.delete(
          Reply.messageID
        );
      }

      console.log(
        "[SHAZAM CACHE] Deleted:",
        pendingKey
      );

      return message.reply(
        "𝐒𝐨𝐧𝐠 𝐫𝐞𝐪𝐮𝐞𝐬𝐭 𝐜𝐚𝐧𝐜𝐞𝐥𝐥𝐞𝐝."
      );
    }

    /* ===================================================
       SEND COMMAND
    =================================================== */

    if (
      text !== "send" &&
      text !== "song" &&
      text !== "s"
    ) {

      return message.reply(
        `𝐑𝐞𝐩𝐥𝐲 𝐰𝐢𝐭𝐡 "𝐬𝐞𝐧𝐝" 𝐭𝐨 𝐠𝐞𝐭 𝐭𝐡𝐞 𝐬𝐨𝐧𝐠.`
      );
    }

    try {

      api.setMessageReaction(
        "⏳",
        Reply.messageID,
        () => {},
        true
      );

      /* ===================================================
         DOWNLOAD SONG
      =================================================== */

      console.log(
        "[SONG] Downloading:",
        song.ytUrl
      );

      const apiUrl =
        DOWNLOAD_API +
        encodeURIComponent(
          song.ytUrl
        );

      const response =
        await axios.get(
          apiUrl,
          {
            responseType:
              "arraybuffer",

            timeout:
              180000,

            maxContentLength:
              Infinity,

            maxBodyLength:
              Infinity
          }
        );

      const contentType =
        String(
          response.headers[
            "content-type"
          ] || ""
        ).toLowerCase();

      let audioBuffer;

      /* ===================================================
         DIRECT AUDIO RESPONSE
      =================================================== */

      if (
        contentType.includes("audio") ||
        contentType.includes("mpeg") ||
        contentType.includes(
          "octet-stream"
        )
      ) {

        audioBuffer =
          Buffer.from(
            response.data
          );

      }

      /* ===================================================
         JSON RESPONSE
      =================================================== */

      else {

        let json;

        try {

          json =
            JSON.parse(
              Buffer.from(
                response.data
              ).toString()
            );

        } catch (error) {

          throw new Error(
            "Invalid download API response."
          );
        }

        const audioUrl =
          json?.url ||
          json?.download ||
          json?.download_url ||
          json?.audio ||
          json?.data?.url ||
          json?.data?.download ||
          json?.result?.url;

        if (!audioUrl) {

          console.error(
            "[DOWNLOAD RESPONSE]",
            json
          );

          throw new Error(
            "No audio URL returned."
          );
        }

        console.log(
          "[AUDIO URL]",
          audioUrl
        );

        const audioResponse =
          await axios.get(
            audioUrl,
            {
              responseType:
                "arraybuffer",

              timeout:
                180000,

              maxContentLength:
                Infinity,

              maxBodyLength:
                Infinity
            }
          );

        audioBuffer =
          Buffer.from(
            audioResponse.data
          );
      }

      /* ===================================================
         CHECK AUDIO
      =================================================== */

      if (
        !audioBuffer ||
        !audioBuffer.length
      ) {

        throw new Error(
          "Empty audio file."
        );
      }

      console.log(
        "[SONG] Downloaded:",
        audioBuffer.length,
        "bytes"
      );

      /* ===================================================
         SEND AUDIO
      =================================================== */

      const songBody =
        `𝐒𝐨𝐧𝐠 𝐍𝐚𝐦𝐞: ${bold(song.title)}\n` +
        `𝐀𝐫𝐭𝐢𝐬𝐭: ${bold(song.artist)}\n\n` +
        `𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐒𝐨𝐧𝐠 𝐁𝐚𝐛𝐲 >𝟑`;

      await new Promise(
        (resolve, reject) => {

          api.sendMessage(
            {
              body:
                songBody,

              attachment:
                audioBuffer
            },

            threadID,

            (error, info) => {

              if (error) {
                return reject(
                  error
                );
              }

              resolve(info);
            }
          );

        }
      );

      /* ===================================================
         SUCCESS → DELETE CACHE
      =================================================== */

      pendingSongs.delete(
        pendingKey
      );

      if (
        global.GoatBot?.onReply
      ) {

        global.GoatBot.onReply.delete(
          Reply.messageID
        );
      }

      console.log(
        "[SHAZAM CACHE] Song sent & deleted:",
        pendingKey
      );

      api.setMessageReaction(
        "✅",
        Reply.messageID,
        () => {},
        true
      );

    } catch (error) {

      console.error(
        "[SONG DOWNLOAD ERROR]",
        error?.response?.data ||
        error?.message ||
        error
      );

      /*
       * IMPORTANT:
       * Download failed হলে cache রাখা হবে,
       * যাতে user আবার "send" দিতে পারে।
       */

      api.setMessageReaction(
        "❌",
        Reply.messageID,
        () => {},
        true
      );

      return message.reply(
        `𝐅𝐚𝐢𝐥𝐞𝐝 𝐭𝐨 𝐝𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐭𝐡𝐞 𝐬𝐨𝐧𝐠.\n\n` +
        `𝐒𝐨𝐧𝐠: ${bold(song.title)}`
      );
    }
  }
};