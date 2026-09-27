"use strict";

module.exports = {
  config: {
    name: "emoji",
    aliases: ["em"],
    version: "1.0",
    author: "Bokkor x69",
    countDown: 3,
    role: 0,
    shortDescription: {
      en: "Change group chat emoji"
    },
    longDescription: {
      en: "Change the group chat emoji"
    },
    category: "group",
    guide: {
      en: "{pn} <emoji>"
    }
  },

  onStart: async function ({ api, event, args }) {
    if (!event.isGroup) {
      return api.sendMessage(
        "❌ This command can only be used in a group chat.",
        event.threadID
      );
    }

    if (!args[0]) {
      return api.sendMessage(
        "⚠️ Please provide an emoji.\n\nExample: !emoji 🥰",
        event.threadID
      );
    }

    const emoji = args[0];

    try {
      await api.changeThreadEmoji(emoji, event.threadID);

      return api.sendMessage(
        `✅ Group emoji changed to ${emoji}`,
        event.threadID
      );
    } catch (error) {
      console.error("Emoji Change Error:", error);

      return api.sendMessage(
        `❌ Failed to change group emoji.\n\n${error.message}`,
        event.threadID
      );
    }
  }
};