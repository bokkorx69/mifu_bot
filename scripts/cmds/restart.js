const fs = require("fs-extra");

module.exports = {
  config: {
    name: "restart",
    version: "2.2",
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
      restarting:
        "𝐇𝐞𝐥𝐥𝐨 𝐛𝐨𝐬𝐬 🎀\n\n" +
        "𝐏𝐥𝐞𝐚𝐬𝐞 𝐰𝐚𝐢𝐭 𝐚 𝐦𝐨𝐦𝐞𝐧𝐭..."
    }
  },

  // ==========================================
  // ON LOAD
  // ==========================================

  onLoad: function ({ api }) {
    const pathDir = `${__dirname}/tmp`;
    const pathFile = `${pathDir}/restart.txt`;

    if (!fs.existsSync(pathFile)) return;

    console.log("[RESTART] Restart data detected.");

    setTimeout(async () => {
      try {
        if (!fs.existsSync(pathFile)) {
          return;
        }

        const data = fs
          .readFileSync(pathFile, "utf8")
          .trim();

        const parts = data.split(/\s+/);

        const threadID = parts[0];
        const startTime = Number(parts[1]);
        const messageID = parts[2];

        if (
          !threadID ||
          !startTime ||
          isNaN(startTime)
        ) {
          console.log(
            "[RESTART] Invalid restart data."
          );

          fs.removeSync(pathFile);
          return;
        }

        const elapsed = (
          (Date.now() - startTime) / 1000
        ).toFixed(2);

        const successMessage =
          "✅ | 𝐑𝐞𝐬𝐭𝐚𝐫𝐭 𝐒𝐮𝐜𝐜𝐞𝐬𝐬𝐟𝐮𝐥𝐥𝐲!\n\n" +
          `⏰ | 𝐑𝐞𝐬𝐭𝐚𝐫𝐭 𝐓𝐢𝐦𝐞: ${elapsed}s\n` +
          "♻️ | 𝐁𝐨𝐭 𝐒𝐭𝐚𝐭𝐮𝐬: 𝐀𝐜𝐭𝐢𝐯𝐞 🟢";

        let success = false;

        // ==========================================
        // EDIT OLD MESSAGE
        // ==========================================

        if (
          messageID &&
          typeof api.editMessage === "function"
        ) {
          try {
            await new Promise((resolve, reject) => {
              let finished = false;

              const callback = (err, result) => {
                if (finished) return;

                finished = true;

                if (err) {
                  reject(err);
                } else {
                  resolve(result);
                }
              };

              try {
                const result = api.editMessage(
                  successMessage,
                  messageID,
                  callback
                );

                // Promise support
                if (
                  result &&
                  typeof result.then === "function"
                ) {
                  result
                    .then((result) => {
                      if (finished) return;

                      finished = true;
                      resolve(result);
                    })
                    .catch((err) => {
                      if (finished) return;

                      finished = true;
                      reject(err);
                    });
                }
              } catch (err) {
                callback(err);
              }
            });

            success = true;

            console.log(
              "[RESTART] Original message edited successfully ✓"
            );

          } catch (err) {
            console.log(
              "[RESTART] Edit failed:",
              err?.message || String(err)
            );
          }
        }

        // ==========================================
        // FALLBACK: SEND NEW SUCCESS MESSAGE
        // ==========================================

        if (
          !success &&
          typeof api.sendMessage === "function"
        ) {
          try {
            await new Promise((resolve, reject) => {
              let finished = false;

              const callback = (err, result) => {
                if (finished) return;

                finished = true;

                if (err) {
                  reject(err);
                } else {
                  resolve(result);
                }
              };

              try {
                const result = api.sendMessage(
                  successMessage,
                  threadID,
                  callback
                );

                // Promise support
                if (
                  result &&
                  typeof result.then === "function"
                ) {
                  result
                    .then((result) => {
                      if (finished) return;

                      finished = true;
                      resolve(result);
                    })
                    .catch((err) => {
                      if (finished) return;

                      finished = true;
                      reject(err);
                    });
                }
              } catch (err) {
                callback(err);
              }
            });

            success = true;

            console.log(
              "[RESTART] New success message sent ✓"
            );

          } catch (err) {
            console.log(
              "[RESTART] Success message failed:",
              err?.message || String(err)
            );
          }
        }

        // ==========================================
        // REMOVE RESTART FILE
        // ==========================================

        if (success) {
          try {
            fs.removeSync(pathFile);

            console.log(
              "[RESTART] restart.txt removed ✓"
            );

          } catch (err) {
            console.error(
              "[RESTART] Failed to remove restart.txt:",
              err?.message || String(err)
            );
          }
        } else {
          console.log(
            "[RESTART] Could not edit/send success message."
          );
        }

      } catch (err) {
        console.error(
          "[RESTART] onLoad error:",
          err?.message || String(err)
        );
      }

    }, 8000);
  },

  // ==========================================
  // ON START
  // ==========================================

  onStart: async function ({
    event,
    message,
    getLang,
    api
  }) {
    try {

      // ==========================================
      // OWNER CHECK
      // ==========================================

      const ownerConfig =
        global.GoatBot?.config?.ownerBot;

      const owners = Array.isArray(ownerConfig)
        ? ownerConfig
        : ownerConfig
          ? [ownerConfig]
          : [];

      const isOwner = owners
        .map(String)
        .includes(String(event.senderID));

      if (!isOwner) {
        return message.reply(
          "❌ ᴏɴʟʏ ʙᴏᴛ ᴏᴡɴᴇʀ ᴄᴀɴ ᴜꜱᴇ ᴛʜɪꜱ ᴄᴏᴍᴍᴀɴᴅ."
        );
      }

      // ==========================================
      // PATH
      // ==========================================

      const pathDir = `${__dirname}/tmp`;
      const pathFile = `${pathDir}/restart.txt`;

      fs.ensureDirSync(pathDir);

      // ==========================================
      // PREVENT DOUBLE RESTART
      // ==========================================

      if (fs.existsSync(pathFile)) {
        return message.reply(
          "⚠️ | 𝐑𝐞𝐬𝐭𝐚𝐫𝐭 𝐢𝐬 𝐚𝐥𝐫𝐞𝐚𝐝𝐲 𝐢𝐧 𝐩𝐫𝐨𝐠𝐫𝐞𝐬𝐬..."
        );
      }

      // ==========================================
      // CHECK API
      // ==========================================

      if (!api || typeof api.sendMessage !== "function") {
        console.error(
          "[RESTART] API is not available."
        );

        return message.reply(
          "❌ | Restart failed: API is not available."
        );
      }

      // ==========================================
      // SEND RESTARTING MESSAGE
      // ==========================================

      let sentMessage;

      try {
        sentMessage = await new Promise(
          (resolve, reject) => {

            let finished = false;

            const callback = (err, info) => {
              if (finished) return;

              finished = true;

              if (err) {
                reject(err);
              } else {
                resolve(info);
              }
            };

            try {

              const result = api.sendMessage(
                getLang("restarting"),
                event.threadID,
                callback
              );

              // Promise support
              if (
                result &&
                typeof result.then === "function"
              ) {
                result
                  .then((result) => {
                    if (finished) return;

                    finished = true;
                    resolve(result);
                  })
                  .catch((err) => {
                    if (finished) return;

                    finished = true;
                    reject(err);
                  });
              }

            } catch (err) {
              callback(err);
            }
          }
        );

      } catch (err) {

        console.error(
          "[RESTART] Failed to send restarting message:",
          err?.message || String(err)
        );

        return;
      }

      // ==========================================
      // GET MESSAGE ID
      // ==========================================

      const messageID =
        sentMessage?.messageID ||
        sentMessage?.messageId ||
        sentMessage?.mid ||
        "";

      console.log(
        "[RESTART] Restarting message ID:",
        messageID
      );

      // ==========================================
      // SAVE RESTART DATA
      // ==========================================

      fs.writeFileSync(
        pathFile,
        [
          event.threadID,
          Date.now(),
          messageID
        ].join(" "),
        "utf8"
      );

      console.log(
        "[RESTART] Restart data saved ✓"
      );

      console.log(
        `[RESTART] Thread: ${event.threadID}`
      );

      console.log(
        `[RESTART] Message: ${messageID || "NOT FOUND"}`
      );

      // ==========================================
      // RESTART PROCESS
      // ==========================================

      setTimeout(() => {

        console.log(
          "[RESTART] Restarting process..."
        );

        process.exit(2);

      }, 1500);

    } catch (err) {

      console.error(
        "[RESTART] onStart error:",
        err?.message || String(err)
      );

    }
  }
};