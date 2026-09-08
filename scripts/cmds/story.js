"use strict";

module.exports = {
  config: {
    name: "story",
    aliases: ["st", "stories"],
    version: "1.0",
    author: "Bokkor x69",
    countDown: 5,
    role: 0,
    category: "utility",
    shortDescription: "Create & manage stories"
  },

  onStart: async function ({ api, args, message }) {
    try {
      if (!args.length)
        return message.reply(
          "╭─❖ 𝐒𝐓𝐎𝐑𝐘 ❖─╮\n" +
          "│ ✦ 𝐂𝐫𝐞𝐚𝐭𝐞: !𝐬𝐭𝐨𝐫𝐲 <𝐭𝐞𝐱𝐭>\n" +
          "│ ✦ 𝐑𝐞𝐚𝐜𝐭: !𝐬𝐭𝐨𝐫𝐲 𝐫𝐞𝐚𝐜𝐭 <𝐢𝐝> ❤️\n" +
          "│ ✦ 𝐑𝐞𝐩𝐥𝐲: !𝐬𝐭𝐨𝐫𝐲 𝐫𝐞𝐩𝐥𝐲 <𝐢𝐝> <𝐭𝐞𝐱𝐭>\n" +
          "│ ✦ 𝐆𝐞𝐭: !𝐬𝐭𝐨𝐫𝐲 𝐠𝐞𝐭 <𝐢𝐝>\n" +
          "│ ✦ 𝐃𝐞𝐥: !𝐬𝐭𝐨𝐫𝐲 𝐝𝐞𝐥 <𝐢𝐝>\n" +
          "╰──────────────╯"
        );

      const cmd = args[0].toLowerCase();

      if (["react", "reply", "msg", "get", "del", "delete"].includes(cmd)) {
        const id = args[1];

        if (!id)
          return message.reply("❌ 𝐒𝐭𝐨𝐫𝐲 𝐈𝐃 𝐢𝐬 𝐫𝐞𝐪𝐮𝐢𝐫𝐞𝐝.");

        if (cmd === "react") {
          const reaction = args[2];

          if (!reaction)
            return message.reply("❌ 𝐑𝐞𝐚𝐜𝐭𝐢𝐨𝐧 𝐢𝐬 𝐫𝐞𝐪𝐮𝐢𝐫𝐞𝐝.");

          const r = await api.story.react(id, reaction);

          return message.reply(
            `╭─❖ 𝐒𝐓𝐎𝐑𝐘 ❖─╮\n` +
            `│ ✅ 𝐑𝐞𝐚𝐜𝐭𝐞𝐝: ${r.reaction}\n` +
            `╰──────────────╯`
          );
        }

        if (cmd === "reply" || cmd === "msg") {
          const text = args.slice(2).join(" ");

          if (!text)
            return message.reply("❌ 𝐌𝐞𝐬𝐬𝐚𝐠𝐞 𝐢𝐬 𝐫𝐞𝐪𝐮𝐢𝐫𝐞𝐝.");

          await api.story.reply(id, text);

          return message.reply(
            "╭─❖ 𝐒𝐓𝐎𝐑𝐘 ❖─╮\n" +
            "│ ✅ 𝐑𝐞𝐩𝐥𝐲 𝐬𝐞𝐧𝐭.\n" +
            "╰──────────────╯"
          );
        }

        if (cmd === "get") {
          const r = await api.story.get(id);

          return message.reply(
            `╭─❖ 𝐒𝐓𝐎𝐑𝐘 ❖─╮\n` +
            `│ 🆔 𝐈𝐃: ${r.storyID}\n` +
            `╰──────────────╯`
          );
        }

        await api.story.delete(id);

        return message.reply(
          "╭─❖ 𝐒𝐓𝐎𝐑𝐘 ❖─╮\n" +
          "│ ✅ 𝐒𝐭𝐨𝐫𝐲 𝐝𝐞𝐥𝐞𝐭𝐞𝐝.\n" +
          "╰──────────────╯"
        );
      }

      const text = args.join(" ");

      if (!text)
        return message.reply("❌ 𝐒𝐭𝐨𝐫𝐲 𝐭𝐞𝐱𝐭 𝐢𝐬 𝐫𝐞𝐪𝐮𝐢𝐫𝐞𝐝.");

      const r = await api.story.create(text);

      return message.reply(
        `╭─❖ 𝐒𝐓𝐎𝐑𝐘 ❖─╮\n` +
        `│ ✅ 𝐒𝐭𝐨𝐫𝐲 𝐜𝐫𝐞𝐚𝐭𝐞𝐝.\n` +
        `│ 🆔 𝐈𝐃: ${r.storyID}\n` +
        `╰──────────────╯`
      );

    } catch (e) {
      console.error("STORY ERROR:", e);
      return message.reply(`❌ 𝐄𝐫𝐫𝐨𝐫: ${e.message}`);
    }
  }
};