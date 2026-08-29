"use strict";

const fs = require("fs-extra");

const { config } = global.GoatBot;
const { client } = global;

/* =========================================================
   ADMIN ONLY • ADVANCED V2.1
========================================================= */

async function saveConfig() {
  const configPath = client.dirConfig;

  if (!configPath) {
    throw new Error("Config path is not available");
  }

  await fs.writeFile(
    configPath,
    JSON.stringify(config, null, 2),
    "utf8"
  );
}

module.exports = {
  config: {
    name: "adminonly",
    aliases: ["adonly", "onlyad", "onlyadmin"],

    version: "2.1.0",
    author: "Bokkor x69",

    countDown: 3,
    role: 2,

    description: {
      en: "Advanced control for admin-only bot mode"
    },

    category: "owner",

    guide: {
      en:
        "{pn} on" +
        "\n{pn} off" +
        "\n{pn} noti on" +
        "\n{pn} noti off" +
        "\n{pn} status"
    }
  },

  langs: {
    en: {
      turnedOn:
        "╭━━━〔 🔐 𝐀𝐃𝐌𝐈𝐍 𝐎𝐍𝐋𝐘 〕━━━╮\n" +
        "┃\n" +
        "┃ 𝐀𝐝𝐦𝐢𝐧-𝐎𝐧𝐥𝐲 𝐌𝐨𝐝𝐞: 𝐎𝐍 ✅\n" +
        "┃ 𝐎𝐧𝐥𝐲 𝐚𝐝𝐦𝐢𝐧𝐬 𝐜𝐚𝐧 𝐮𝐬𝐞 𝐭𝐡𝐞 𝐛𝐨𝐭.\n" +
        "┃\n" +
        "╰━━━━━━━━━━━━━━━━━━━━━━╯",

      turnedOff:
        "╭━━━〔 🔓 𝐀𝐃𝐌𝐈𝐍 𝐎𝐍𝐋𝐘 〕━━━╮\n" +
        "┃\n" +
        "┃ 𝐀𝐝𝐦𝐢𝐧-𝐎𝐧𝐥𝐲 𝐌𝐨𝐝𝐞: 𝐎𝐅𝐅 ❌\n" +
        "┃ 𝐍𝐨𝐫𝐦𝐚𝐥 𝐮𝐬𝐞𝐫𝐬 𝐜𝐚𝐧 𝐮𝐬𝐞 𝐭𝐡𝐞 𝐛𝐨𝐭.\n" +
        "┃\n" +
        "╰━━━━━━━━━━━━━━━━━━━━━━╯",

      turnedOnNoti:
        "╭━━━〔 🔔 𝐀𝐃𝐌𝐈𝐍 𝐍𝐎𝐓𝐈 〕━━━╮\n" +
        "┃\n" +
        "┃ 𝐍𝐨𝐧-𝐀𝐝𝐦𝐢𝐧 𝐍𝐨𝐭𝐢𝐟𝐢𝐜𝐚𝐭𝐢𝐨𝐧: 𝐎𝐍 ✅\n" +
        "┃ 𝐍𝐨𝐧-𝐚𝐝𝐦𝐢𝐧𝐬 𝐰𝐢𝐥𝐥 𝐫𝐞𝐜𝐞𝐢𝐯𝐞\n" +
        "┃ 𝐚 𝐧𝐨𝐭𝐢𝐟𝐢𝐜𝐚𝐭𝐢𝐨𝐧.\n" +
        "┃\n" +
        "╰━━━━━━━━━━━━━━━━━━━━━━╯",

      turnedOffNoti:
        "╭━━━〔 🔕 𝐀𝐃𝐌𝐈𝐍 𝐍𝐎𝐓𝐈 〕━━━╮\n" +
        "┃\n" +
        "┃ 𝐍𝐨𝐧-𝐀𝐝𝐦𝐢𝐧 𝐍𝐨𝐭𝐢𝐟𝐢𝐜𝐚𝐭𝐢𝐨𝐧: 𝐎𝐅𝐅 ❌\n" +
        "┃ 𝐍𝐨 𝐧𝐨𝐭𝐢𝐟𝐢𝐜𝐚𝐭𝐢𝐨𝐧 𝐰𝐢𝐥𝐥 𝐛𝐞 𝐬𝐞𝐧𝐭.\n" +
        "┃\n" +
        "╰━━━━━━━━━━━━━━━━━━━━━━╯",

      status:
        "╭━━━〔 ⚙️ 𝐀𝐃𝐌𝐈𝐍 𝐒𝐄𝐓𝐓𝐈𝐍𝐆𝐒 〕━━━╮\n" +
        "┃\n" +
        "┃ 🔐 𝐀𝐝𝐦𝐢𝐧 𝐎𝐧𝐥𝐲 : %adminOnly%\n" +
        "┃ 🔔 𝐍𝐨𝐭𝐢𝐟𝐢𝐜𝐚𝐭𝐢𝐨𝐧 : %notification%\n" +
        "┃\n" +
        "┃ 📦 𝐕𝐞𝐫𝐬𝐢𝐨𝐧 : 𝟐.𝟏.𝟎\n" +
        "┃ 🛡️ 𝐀𝐜𝐜𝐞𝐬𝐬 : 𝐎𝐰𝐧𝐞𝐫 / 𝐀𝐝𝐦𝐢𝐧\n" +
        "┃\n" +
        "╰━━━━━━━━━━━━━━━━━━━━━━╯",

      enabled: "𝐄𝐍𝐀𝐁𝐋𝐄𝐃 ✅",
      disabled: "𝐃𝐈𝐒𝐀𝐁𝐋𝐄𝐃 ❌",

      invalid:
        "╭━━━〔 ⚠️ 𝐈𝐍𝐕𝐀𝐋𝐈𝐃 〕━━━╮\n" +
        "┃\n" +
        "┃ 𝐀𝐯𝐚𝐢𝐥𝐚𝐛𝐥𝐞 𝐂𝐨𝐦𝐦𝐚𝐧𝐝𝐬:\n" +
        "┃\n" +
        "┃ • 𝐚𝐝𝐦𝐢𝐧𝐨𝐧𝐥𝐲 𝐨𝐧\n" +
        "┃ • 𝐚𝐝𝐦𝐢𝐧𝐨𝐧𝐥𝐲 𝐨𝐟𝐟\n" +
        "┃ • 𝐚𝐝𝐦𝐢𝐧𝐨𝐧𝐥𝐲 𝐧𝐨𝐭𝐢 𝐨𝐧\n" +
        "┃ • 𝐚𝐝𝐦𝐢𝐧𝐨𝐧𝐥𝐲 𝐧𝐨𝐭𝐢 𝐨𝐟𝐟\n" +
        "┃ • 𝐚𝐝𝐦𝐢𝐧𝐨𝐧𝐥𝐲 𝐬𝐭𝐚𝐭𝐮𝐬\n" +
        "┃\n" +
        "╰━━━━━━━━━━━━━━━━━━━━━━╯"
    }
  },

  onStart: async function ({ args, message, getLang }) {
    try {
      /* =====================================================
         ENSURE CONFIG STRUCTURE
      ===================================================== */

      if (!config.adminOnly) {
        config.adminOnly = {
          enable: false
        };
      }

      if (!config.hideNotiMessage) {
        config.hideNotiMessage = {};
      }

      if (
        typeof config.hideNotiMessage.adminOnly !== "boolean"
      ) {
        config.hideNotiMessage.adminOnly = false;
      }

      /* =====================================================
         ARGUMENTS
      ===================================================== */

      const action = String(args[0] || "").toLowerCase();
      const value = String(args[1] || "").toLowerCase();

      /* =====================================================
         STATUS
      ===================================================== */

      if (action === "status") {
        const adminStatus = config.adminOnly.enable
          ? getLang("enabled")
          : getLang("disabled");

        const notiStatus = !config.hideNotiMessage.adminOnly
          ? getLang("enabled")
          : getLang("disabled");

        return message.reply(
          getLang("status")
            .replace("%adminOnly%", adminStatus)
            .replace("%notification%", notiStatus)
        );
      }

      /* =====================================================
         ADMIN ONLY ON / OFF
      ===================================================== */

      if (action === "on" || action === "off") {
        const enabled = action === "on";

        config.adminOnly.enable = enabled;

        await saveConfig();

        return message.reply(
          getLang(
            enabled
              ? "turnedOn"
              : "turnedOff"
          )
        );
      }

      /* =====================================================
         NOTIFICATION ON / OFF
      ===================================================== */

      if (action === "noti") {
        if (
          value !== "on" &&
          value !== "off"
        ) {
          return message.reply(
            getLang("invalid")
          );
        }

        const enabled = value === "on";

        config.hideNotiMessage.adminOnly = !enabled;

        await saveConfig();

        return message.reply(
          getLang(
            enabled
              ? "turnedOnNoti"
              : "turnedOffNoti"
          )
        );
      }

      /* =====================================================
         INVALID COMMAND
      ===================================================== */

      return message.reply(
        getLang("invalid")
      );

    } catch (error) {
      console.error(
        "[ADMINONLY ERROR]",
        error
      );

      return message.reply(
        "❌ | 𝐒𝐞𝐫𝐯𝐞𝐫 𝐁𝐮𝐬𝐲 𝐁𝐚𝐛𝐲 💗\n\n" +
        "𝐂𝐨𝐮𝐥𝐝 𝐧𝐨𝐭 𝐮𝐩𝐝𝐚𝐭𝐞 𝐭𝐡𝐞 𝐚𝐝𝐦𝐢𝐧 𝐬𝐞𝐭𝐭𝐢𝐧𝐠."
      );
    }
  }
};