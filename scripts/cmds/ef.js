"use strict";

module.exports = {
  config: {
    name: "effect",
    aliases: ["ef", "sendeffect"],
    version: "1.0",
    author: "Bokkor x69",
    countDown: 5,
    role: 0,
    category: "utility",
    shortDescription: "Send message effects"
  },

  onStart: async function ({ api, event, args, message }) {
    try {
      const effects = {
        love: "LOVE",
        fire: "FIRE",
        confetti: "CONFETTI",
        celebration: "CELEBRATION",
        gift: "GIFT_WRAP",
        haha: "HAHA",
        wow: "WOW",
        sad: "SAD",
        angry: "ANGRY",
        like: "THUMBS_UP"
      };

      if (!args.length) {
        return message.reply(
          "╭─❖ 𝐄𝐅𝐅𝐄𝐂𝐓 ❖─╮\n" +
          "│ ✦ 𝐔𝐬𝐞: !𝐞𝐟 <𝐞𝐟𝐟𝐞𝐜𝐭> <𝐦𝐞𝐬𝐬𝐚𝐠𝐞>\n" +
          "│\n" +
          "│ ❤️ 𝐋𝐨𝐯𝐞\n" +
          "│ 🔥 𝐅𝐢𝐫𝐞\n" +
          "│ 🎉 𝐂𝐨𝐧𝐟𝐞𝐭𝐭𝐢\n" +
          "│ 🎊 𝐂𝐞𝐥𝐞𝐛𝐫𝐚𝐭𝐢𝐨𝐧\n" +
          "│ 🎁 𝐆𝐢𝐟𝐭\n" +
          "│ 😂 𝐇𝐚𝐡𝐚\n" +
          "│ 😮 𝐖𝐨𝐰\n" +
          "│ 😢 𝐒𝐚𝐝\n" +
          "│ 😡 𝐀𝐧𝐠𝐫𝐲\n" +
          "│ 👍 𝐋𝐢𝐤𝐞\n" +
          "╰──────────────╯"
        );
      }

      const effect = effects[args[0].toLowerCase()];

      if (!effect) {
        return message.reply(
          "❌ 𝐈𝐧𝐯𝐚𝐥𝐢𝐝 𝐞𝐟𝐟𝐞𝐜𝐭.\n" +
          "𝐔𝐬𝐞: !𝐞𝐟 𝐥𝐨𝐯𝐞 <𝐦𝐞𝐬𝐬𝐚𝐠𝐞>"
        );
      }

      const text = args.slice(1).join(" ");

      if (!text) {
        return message.reply(
          "❌ 𝐌𝐞𝐬𝐬𝐚𝐠𝐞 𝐢𝐬 𝐫𝐞𝐪𝐮𝐢𝐫𝐞𝐝."
        );
      }

      const result = await api.sendEffect(
        { body: text },
        event.threadID,
        effect
      );

      return message.reply(
        `╭─❖ 𝐄𝐅𝐅𝐄𝐂𝐓 ❖─╮\n` +
        `│ ✅ 𝐒𝐞𝐧𝐭\n` +
        `│ ✦ 𝐄𝐟𝐟𝐞𝐜𝐭: ${effect}\n` +
        `│ 🆔 ${result?.messageID || "𝐎𝐊"}\n` +
        `╰──────────────╯`
      );

    } catch (e) {
      console.error("EFFECT ERROR:", e);
      return message.reply(
        `❌ 𝐄𝐫𝐫𝐨𝐫: ${e.message}`
      );
    }
  }
};