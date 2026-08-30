"use strict";

module.exports = {
  config: {
    name: "gcadmin",
    version: "3.0",
    author: "Bokkor x69",
    countDown: 5,
    role: 1,
    shortDescription: {
      en: "Advanced group admin manager"
    },
    longDescription: {
      en: "Add, remove, list and check group administrators"
    },
    category: "group",
    guide: {
      en: "{pn} add @user | Reply + {pn} add\n{pn} remove @user | Reply + {pn} remove\n{pn} list\n{pn} check"
    }
  },

  onStart: async function ({ api, event, args, message, usersData }) {
    const {
      threadID,
      mentions,
      messageReply,
      isGroup
    } = event;

    const prefix = global.GoatBot?.config?.prefix || "";
    const action = args[0]?.toLowerCase();

    // Check group
    if (!isGroup) {
      return message.reply(
        "❌ | 𝐓𝐡𝐢𝐬 𝐜𝐨𝐦𝐦𝐚𝐧𝐝 𝐜𝐚𝐧 𝐨𝐧𝐥𝐲 𝐛𝐞 𝐮𝐬𝐞𝐝 𝐢𝐧 𝐠𝐫𝐨𝐮𝐩 𝐜𝐡𝐚𝐭𝐬."
      );
    }

    // Help menu
    if (!action || ["help", "-h", "menu"].includes(action)) {
      return message.reply(
        "╭─「 𝐆𝐂 𝐀𝐃𝐌𝐈𝐍 𝐌𝐀𝐍𝐀𝐆𝐄𝐑 」\n" +
        "├────────────────────\n" +
        `├ ${prefix}gcadmin add @user\n` +
        `├ ${prefix}gcadmin remove @user\n` +
        `├ ${prefix}gcadmin list\n` +
        `├ ${prefix}gcadmin check\n` +
        "├────────────────────\n" +
        "├ 𝐑𝐞𝐩𝐥𝐲 𝐒𝐮𝐩𝐩𝐨𝐫𝐭: ✅\n" +
        "├ 𝐌𝐮𝐥𝐭𝐢𝐩𝐥𝐞 𝐔𝐬𝐞𝐫𝐬: ✅\n" +
        "╰────────────────────\n\n" +
        "𝐘𝐨𝐮 𝐜𝐚𝐧 𝐚𝐥𝐬𝐨 𝐫𝐞𝐩𝐥𝐲 𝐭𝐨 𝐚 𝐮𝐬𝐞𝐫'𝐬 𝐦𝐞𝐬𝐬𝐚𝐠𝐞 𝐚𝐧𝐝 𝐮𝐬𝐞 𝐚𝐝𝐝 𝐨𝐫 𝐫𝐞𝐦𝐨𝐯𝐞."
      );
    }

    try {
      // Get thread information
      const threadInfo = await api.getThreadInfo(threadID);

      // Get bot ID safely
      let botID = null;

      try {
        if (typeof api.getCurrentUserID === "function") {
          botID = api.getCurrentUserID();
        }
      } catch {}

      if (!botID) {
        botID =
          event.botID ||
          global.GoatBot?.botID ||
          global.GoatBot?.config?.botID ||
          null;
      }

      const adminIDs = Array.isArray(threadInfo.adminIDs)
        ? threadInfo.adminIDs
        : [];

      // Normalize admin IDs
      const adminIdList = adminIDs.map(admin =>
        String(admin.id || admin)
      );

      // Check bot admin status
      const botIsAdmin = botID
        ? adminIdList.includes(String(botID))
        : false;

      // Check command
      if (action === "check") {
        return message.reply(
          "╭─「 𝐆𝐑𝐎𝐔𝐏 𝐀𝐃𝐌𝐈𝐍 𝐒𝐓𝐀𝐓𝐔𝐒 」\n" +
          "├────────────────────\n" +
          `├ 𝐁𝐨𝐭 𝐒𝐭𝐚𝐭𝐮𝐬: ${
            botIsAdmin ? "✅ 𝐀𝐝𝐦𝐢𝐧" : "❌ 𝐍𝐨𝐭 𝐀𝐝𝐦𝐢𝐧"
          }\n` +
          `├ 𝐓𝐨𝐭𝐚𝐥 𝐀𝐝𝐦𝐢𝐧𝐬: ${adminIDs.length}\n` +
          `├ 𝐁𝐨𝐭 𝐈𝐃: ${botID || "𝐔𝐧𝐤𝐧𝐨𝐰𝐧"}\n` +
          "╰────────────────────"
        );
      }

      // List admins
      if (action === "list") {
        if (adminIDs.length === 0) {
          return message.reply(
            "❌ | 𝐍𝐨 𝐠𝐫𝐨𝐮𝐩 𝐚𝐝𝐦𝐢𝐧𝐬 𝐟𝐨𝐮𝐧𝐝."
          );
        }

        let adminList = "";

        for (let i = 0; i < adminIDs.length; i++) {
          const adminID = String(adminIDs[i].id || adminIDs[i]);
          let name = "Unknown User";

          try {
            if (usersData?.getName) {
              name = await usersData.getName(adminID);
            }
          } catch {}

          if (!name || name === "Unknown User") {
            try {
              const userInfo = await api.getUserInfo(adminID);
              name =
                userInfo?.[adminID]?.name ||
                "Unknown User";
            } catch {}
          }

          adminList += `├ ${i + 1}. ${name}\n`;
        }

        return message.reply(
          "╭─「 𝐆𝐑𝐎𝐔𝐏 𝐀𝐃𝐌𝐈𝐍𝐒 」\n" +
          "├────────────────────\n" +
          adminList +
          "├────────────────────\n" +
          `├ 𝐓𝐨𝐭𝐚𝐥: ${adminIDs.length}\n` +
          `├ 𝐁𝐨𝐭: ${
            botIsAdmin ? "𝐀𝐝𝐦𝐢𝐧 ✅" : "𝐍𝐨𝐭 𝐀𝐝𝐦𝐢𝐧 ❌"
          }\n` +
          "╰────────────────────"
        );
      }

      // Validate action
      const addActions = ["add", "+"];
      const removeActions = ["remove", "del", "delete", "rm", "-"];

      if (
        !addActions.includes(action) &&
        !removeActions.includes(action)
      ) {
        return message.reply(
          `❌ | 𝐈𝐧𝐯𝐚𝐥𝐢𝐝 𝐚𝐜𝐭𝐢𝐨𝐧.\n\n𝐔𝐬𝐞: ${prefix}gcadmin help`
        );
      }

      // Bot must be admin
      if (!botID) {
        return message.reply(
          "❌ | 𝐅𝐚𝐢𝐥𝐞𝐝 𝐭𝐨 𝐝𝐞𝐭𝐞𝐜𝐭 𝐭𝐡𝐞 𝐛𝐨𝐭 𝐈𝐃."
        );
      }

      if (!botIsAdmin) {
        return message.reply(
          "❌ | 𝐈 𝐦𝐮𝐬𝐭 𝐛𝐞 𝐚 𝐠𝐫𝐨𝐮𝐩 𝐚𝐝𝐦𝐢𝐧 𝐭𝐨 𝐦𝐚𝐧𝐚𝐠𝐞 𝐚𝐝𝐦𝐢𝐧𝐬."
        );
      }

      // Get target users
      let targetIDs = [];

      // Priority: mentions
      if (
        mentions &&
        typeof mentions === "object" &&
        Object.keys(mentions).length > 0
      ) {
        targetIDs = Object.keys(mentions);
      }

      // Second priority: replied user
      else if (messageReply?.senderID) {
        targetIDs = [String(messageReply.senderID)];
      }

      // Remove invalid IDs
      targetIDs = targetIDs
        .filter(Boolean)
        .map(id => String(id).trim())
        .filter(id => id.length > 0);

      // Remove duplicates
      targetIDs = [...new Set(targetIDs)];

      if (targetIDs.length === 0) {
        return message.reply(
          "❌ | 𝐏𝐥𝐞𝐚𝐬𝐞 𝐦𝐞𝐧𝐭𝐢𝐨𝐧 𝐚 𝐮𝐬𝐞𝐫 𝐨𝐫 𝐫𝐞𝐩𝐥𝐲 𝐭𝐨 𝐭𝐡𝐞𝐢𝐫 𝐦𝐞𝐬𝐬𝐚𝐠𝐞."
        );
      }

      // Check if user accidentally targeted the bot
      const botTargets = targetIDs.filter(
        id => String(id) === String(botID)
      );

      const validTargets = targetIDs.filter(
        id => String(id) !== String(botID)
      );

      // If ONLY bot was targeted
      if (validTargets.length === 0) {
        return message.reply(
          "❌ | 𝐏𝐥𝐞𝐚𝐬𝐞 𝐬𝐞𝐥𝐞𝐜𝐭 𝐚 𝐠𝐫𝐨𝐮𝐩 𝐦𝐞𝐦𝐛𝐞𝐫, 𝐧𝐨𝐭 𝐭𝐡𝐞 𝐛𝐨𝐭."
        );
      }

      targetIDs = validTargets;

      const isRemove = removeActions.includes(action);

      const successUsers = [];
      const skippedUsers = [];
      const failedUsers = [];

      // Process each user
      for (const targetID of targetIDs) {
        const targetIsAdmin = adminIdList.includes(
          String(targetID)
        );

        let userName = "Unknown User";

        try {
          if (usersData?.getName) {
            userName = await usersData.getName(targetID);
          }
        } catch {}

        if (!userName || userName === "Unknown User") {
          try {
            const userInfo = await api.getUserInfo(targetID);
            userName =
              userInfo?.[targetID]?.name ||
              "Unknown User";
          } catch {}
        }

        // Already admin
        if (!isRemove && targetIsAdmin) {
          skippedUsers.push(
            `⚠️ ${userName} - 𝐀𝐥𝐫𝐞𝐚𝐝𝐲 𝐀𝐝𝐦𝐢𝐧`
          );
          continue;
        }

        // Not an admin
        if (isRemove && !targetIsAdmin) {
          skippedUsers.push(
            `⚠️ ${userName} - 𝐍𝐨𝐭 𝐀𝐧 𝐀𝐝𝐦𝐢𝐧`
          );
          continue;
        }

        try {
          await api.changeAdminStatus(
            threadID,
            targetID,
            !isRemove
          );

          successUsers.push(
            `${isRemove ? "➖" : "➕"} ${userName}`
          );

        } catch (error) {
          console.error(
            `[GCADMIN ${isRemove ? "REMOVE" : "ADD"} ERROR]`,
            {
              targetID,
              error: error?.message || error
            }
          );

          failedUsers.push(
            `❌ ${userName}`
          );
        }
      }

      // Build result
      let result =
        `╭─「 ${
          isRemove
            ? "𝐀𝐃𝐌𝐈𝐍 𝐑𝐄𝐌𝐎𝐕𝐀𝐋"
            : "𝐀𝐃𝐌𝐈𝐍 𝐌𝐀𝐍𝐀𝐆𝐄𝐑"
        } 」\n`;

      result += "├────────────────────\n";

      if (successUsers.length > 0) {
        result +=
          `├ 𝐒𝐔𝐂𝐂𝐄𝐒𝐒 (${successUsers.length})\n`;

        result += successUsers
          .map(user => `│ ${user}`)
          .join("\n");

        result += "\n";
      }

      if (skippedUsers.length > 0) {
        result +=
          `├ 𝐒𝐊𝐈𝐏𝐏𝐄𝐃 (${skippedUsers.length})\n`;

        result += skippedUsers
          .map(user => `│ ${user}`)
          .join("\n");

        result += "\n";
      }

      if (failedUsers.length > 0) {
        result +=
          `├ 𝐅𝐀𝐈𝐋𝐄𝐃 (${failedUsers.length})\n`;

        result += failedUsers
          .map(user => `│ ${user}`)
          .join("\n");

        result += "\n";
      }

      if (botTargets.length > 0) {
        result +=
          `├ ⚠️ 𝐁𝐨𝐭 𝐓𝐚𝐫𝐠𝐞𝐭 𝐈𝐠𝐧𝐨𝐫𝐞𝐝 (${botTargets.length})\n`;
      }

      if (
        successUsers.length === 0 &&
        skippedUsers.length === 0 &&
        failedUsers.length === 0
      ) {
        result +=
          "├ ⚠️ 𝐍𝐨 𝐚𝐜𝐭𝐢𝐨𝐧 𝐰𝐚𝐬 𝐩𝐞𝐫𝐟𝐨𝐫𝐦𝐞𝐝.\n";
      }

      result += "╰────────────────────";

      return message.reply(result);

    } catch (error) {
      console.error("[GCADMIN FATAL ERROR]", error);

      return message.reply(
        "❌ | 𝐀𝐧 𝐮𝐧𝐞𝐱𝐩𝐞𝐜𝐭𝐞𝐝 𝐞𝐫𝐫𝐨𝐫 𝐨𝐜𝐜𝐮𝐫𝐫𝐞𝐝.\n\n" +
        "𝐂𝐡𝐞𝐜𝐤 𝐭𝐡𝐞 𝐛𝐨𝐭 𝐜𝐨𝐧𝐬𝐨𝐥𝐞 𝐟𝐨𝐫 𝐝𝐞𝐭𝐚𝐢𝐥𝐬."
      );
    }
  }
};