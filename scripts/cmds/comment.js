"use strict";

module.exports = {
  config: {
    name: "comment",
    aliases: ["com", "cmt"],
    version: "1.0",
    author: "Bokkor x69",
    countDown: 5,
    role: 0,
    category: "utility",
    shortDescription: "Post comments"
  },

  onStart: async function ({ api, args, message }) {
    try {
      if (!args.length) {
        return message.reply(
          "╭─❖ 𝐂𝐎𝐌𝐌𝐄𝐍𝐓 ❖─╮\n" +
          "│ ✦ 𝐂𝐨𝐦𝐦𝐞𝐧𝐭: !𝐜𝐨𝐦 <𝐩𝐨𝐬𝐭𝐈𝐃> <𝐭𝐞𝐱𝐭>\n" +
          "│ ✦ 𝐑𝐞𝐩𝐥𝐲: !𝐜𝐨𝐦 <𝐩𝐨𝐬𝐭𝐈𝐃> <𝐭𝐞𝐱𝐭> <𝐜𝐨𝐦𝐦𝐞𝐧𝐭𝐈𝐃>\n" +
          "╰──────────────╯"
        );
      }

      const postID = args[0];
      const text = args.slice(1).join(" ");

      if (!postID || !text) {
        return message.reply(
          "❌ 𝐏𝐨𝐬𝐭 𝐈𝐃 𝐚𝐧𝐝 𝐭𝐞𝐱𝐭 𝐚𝐫𝐞 𝐫𝐞𝐪𝐮𝐢𝐫𝐞𝐝."
        );
      }

      const result = await api.comment(text, postID);

      return message.reply(
        `╭─❖ 𝐂𝐎𝐌𝐌𝐄𝐍𝐓 ❖─╮\n` +
        `│ ✅ 𝐂𝐨𝐦𝐦𝐞𝐧𝐭𝐞𝐝\n` +
        `│ 🆔 ${result.id}\n` +
        `╰──────────────╯`
      );

    } catch (e) {
      console.error("COMMENT ERROR:", e);
      return message.reply(`❌ 𝐄𝐫𝐫𝐨𝐫: ${e.message}`);
    }
  }
};