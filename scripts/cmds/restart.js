const fs = require("fs-extra");

module.exports = {
  config: {
    name: "restart",
    version: "1.5",
    author: "NTKhang",
    countDown: 5,
    role: 2,
    description: {
      vi: "Khởi động lại bot",
      en: "Restart bot"
    },
    category: "Owner",
    guide: {
      vi: "   {pn}: Khởi động lại bot",
      en: "   {pn}: Restart bot"
    }
  },

  langs: {
    en: {
      restartting:
        "𝐇𝐞𝐥𝐥𝐨 𝐛𝐨𝐬𝐬 🎀\n" +
        "𝐏𝐥𝐞𝐚𝐬𝐞 𝐰𝐚𝐢𝐭 𝐚 𝐦𝐨𝐦𝐞𝐧𝐭..."
    }
  },

  onLoad: async function ({ api }) {
    const pathFile = `${__dirname}/tmp/restart.txt`;

    if (!fs.existsSync(pathFile)) return;

    try {
      const data = fs.readFileSync(pathFile, "utf8").trim();
      const [threadID, startTime] = data.split(" ");

      if (!threadID || !startTime) {
        fs.unlinkSync(pathFile);
        return;
      }

      const elapsed = (
        (Date.now() - Number(startTime)) / 1000
      ).toFixed(2);

      const successMessage =
        `✅ | 𝐁𝐨𝐭 𝐑𝐞𝐬𝐭𝐚𝐫𝐭𝐞𝐝 𝐒𝐮𝐜𝐜𝐞𝐬𝐬𝐟𝐮𝐥𝐥𝐲\n\n` +
        `⏰ | 𝐓𝐢𝐦𝐞: ${elapsed}s\n` +
        `♻️ | 𝐁𝐨𝐭 𝐒𝐭𝐚𝐭𝐮𝐬: 𝐀𝐜𝐭𝐢𝐯𝐞 🟢`;

      let sent = false;

      /*
       * 1. Try direct MQTT
       */
      if (typeof api.sendMessageMqtt === "function") {
        for (let i = 1; i <= 5; i++) {
          try {
            await api.sendMessageMqtt(
              successMessage,
              threadID
            );

            console.log(
              `[RESTART] MQTT success message sent ✓ attempt ${i}`
            );

            sent = true;
            break;
          } catch (err) {
            console.log(
              `[RESTART] MQTT attempt ${i}/5 failed:`,
              err?.message || err
            );
          }

          await new Promise(resolve =>
            setTimeout(resolve, 2000)
          );
        }
      }

      /*
       * 2. Fallback to normal sendMessage
       */
      if (!sent && typeof api.sendMessage === "function") {
        for (let i = 1; i <= 5; i++) {
          try {
            await api.sendMessage(
              successMessage,
              threadID
            );

            console.log(
              `[RESTART] Normal send success ✓ attempt ${i}`
            );

            sent = true;
            break;
          } catch (err) {
            console.log(
              `[RESTART] Normal send attempt ${i}/5 failed:`,
              err?.message || err
            );
          }

          await new Promise(resolve =>
            setTimeout(resolve, 2000)
          );
        }
      }

      if (!sent) {
        console.log(
          `[RESTART] Restart successful in ${elapsed}s, but success message could not be sent.`
        );
      }

    } catch (err) {
      console.error(
        "[RESTART] onLoad error:",
        err?.message || err
      );
    }

    try {
      fs.unlinkSync(pathFile);
    } catch (err) {
      console.error(
        "[RESTART] Failed to remove restart.txt:",
        err?.message || err
      );
    }
  },

  onStart: async function ({ event, message, getLang }) {
    const owners = global.GoatBot?.config?.ownerBot || [];

    if (
      !owners
        .map(String)
        .includes(String(event.senderID))
    ) {
      return message.reply(
        "❌ ᴏɴʟʏ ʙᴏᴛ ᴏᴡɴᴇʀ ᴄᴀɴ ᴜsᴇ ᴛʜɪꜱ ᴄᴏᴍᴍᴀɴᴅ."
      );
    }

    const pathDir = `${__dirname}/tmp`;
    const pathFile = `${pathDir}/restart.txt`;

    fs.ensureDirSync(pathDir);

    fs.writeFileSync(
      pathFile,
      `${event.threadID} ${Date.now()}`,
      "utf8"
    );

    try {
      await message.reply(
        getLang("restartting")
      );
    } catch (err) {
      console.error(
        "[RESTART] Restart message failed:",
        err?.message || err
      );
    }

    setTimeout(() => {
      console.log("[RESTART] Restarting process...");
      process.exit(2);
    }, 1000);
  }
};