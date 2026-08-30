"use strict";

module.exports = {
  config: {
    name: "clear",
    version: "7.0",
    author: "Bokkor x69",
    countDown: 5,
    role: 2,

    shortDescription: {
      en: "Clear bot messages"
    },

    longDescription: {
      en: "Unsend the latest specified number of bot messages"
    },

    category: "owner",

    guide: {
      en:
        "{pn}\n" +
        "{pn} 5\n" +
        "{pn} 10\n" +
        "{pn} 50"
    }
  },

  onStart: async function ({ api, event, args }) {
    const threadID = event.threadID;
    const commandMessageID = event.messageID;

    // ==========================================
    // ALLOWED USER
    // ==========================================

    const ALLOWED_USER_ID = "61558455297317";

    if (String(event.senderID) !== ALLOWED_USER_ID) {
      try {
        await api.setMessageReaction(
          "❌",
          commandMessageID,
          () => {},
          true
        );
      } catch {}

      return;
    }

    // ==========================================
    // LIMIT
    // ==========================================

    let limit = 10;

    if (args[0]) {
      limit = parseInt(args[0]);

      if (isNaN(limit) || limit <= 0) {
        try {
          await api.setMessageReaction(
            "❌",
            commandMessageID,
            () => {},
            true
          );
        } catch {}

        return;
      }

      // Maximum limit
      if (limit > 100) {
        limit = 100;
      }
    }

    // ==========================================
    // WAITING REACTION
    // ==========================================

    try {
      await api.setMessageReaction(
        "⏳",
        commandMessageID,
        () => {},
        true
      );
    } catch {}

    // ==========================================
    // GET BOT ID
    // ==========================================

    let botID;

    try {
      botID = String(api.getCurrentUserID());
    } catch (error) {
      console.error("[CLEAR] Bot ID Error:", error);

      try {
        await api.setMessageReaction(
          "❌",
          commandMessageID,
          () => {},
          true
        );
      } catch {}

      return;
    }

    // ==========================================
    // GET HISTORY
    // ==========================================

    let history;

    try {
      /*
       * We request more history than the limit
       * because user messages may be between
       * bot messages.
       */
      const historyLimit = Math.min(
        Math.max(limit * 10, 100),
        500
      );

      history = await api.getThreadHistory(
        threadID,
        historyLimit
      );

    } catch (error) {
      console.error("[CLEAR] History Error:", error);

      try {
        await api.setMessageReaction(
          "❌",
          commandMessageID,
          () => {},
          true
        );
      } catch {}

      return;
    }

    if (!Array.isArray(history) || history.length === 0) {
      try {
        await api.setMessageReaction(
          "❌",
          commandMessageID,
          () => {},
          true
        );
      } catch {}

      return;
    }

    // ==========================================
    // FIND BOT MESSAGES
    // ==========================================

    const botMessages = history.filter(
      msg =>
        msg &&
        msg.messageID &&
        String(msg.senderID) === botID
    );

    if (botMessages.length === 0) {
      try {
        await api.setMessageReaction(
          "❌",
          commandMessageID,
          () => {},
          true
        );
      } catch {}

      return;
    }

    // ==========================================
    // SORT NEWEST FIRST
    // ==========================================

    botMessages.sort((a, b) => {
      const timeA = Number(
        a.timestamp ||
        a.timestampMs ||
        0
      );

      const timeB = Number(
        b.timestamp ||
        b.timestampMs ||
        0
      );

      return timeB - timeA;
    });

    // ==========================================
    // SELECT LAST X BOT MESSAGES
    // ==========================================

    const messagesToClear =
      botMessages.slice(0, limit);

    // ==========================================
    // UNSEND
    // ==========================================

    let failed = false;

    for (const msg of messagesToClear) {
      try {
        await api.unsendMessage(
          msg.messageID
        );

        /*
         * NO REACTION HERE.
         * Reaction will only change after
         * the entire process is completed.
         */

        await new Promise(resolve =>
          setTimeout(resolve, 150)
        );

      } catch (error) {
        failed = true;

        console.error(
          "[CLEAR] Unsend Error:",
          error?.message || error
        );
      }
    }

    // ==========================================
    // FINAL REACTION
    // ==========================================

    try {
      await api.setMessageReaction(
        failed ? "❌" : "✅",
        commandMessageID,
        () => {},
        true
      );
    } catch (error) {
      console.error(
        "[CLEAR] Reaction Error:",
        error?.message || error
      );
    }
  }
};