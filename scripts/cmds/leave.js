module.exports = {
  config: {
    name: "leave",
    version: "1.0.0",
    author: "Bokkor x69",
    countDown: 2,
    role: 2,
    category: "admin"
  },

  onStart: async function ({ message, args }) {
    const fs = require("fs-extra");
    const path = require("path");

    const configPath = path.join(process.cwd(), "config.json");

    try {
      const config = await fs.readJson(configPath);

      if (!config.leave) {
        config.leave = {
          enable: true
        };
      }

      const action = args[0]?.toLowerCase();

      // STATUS
      if (!action) {
        return message.reply(
          `╭─────「 𝑳𝑬𝑨𝑽𝑬 」─────╮\n` +
          `│ 𝑺𝒕𝒂𝒕𝒖𝒔 : ${config.leave.enable ? "✅ 𝑶𝑵" : "❌ 𝑶𝑭𝑭"}\n` +
          `╰────────────────────╯\n\n` +
          `𝑼𝒔𝒆:\n` +
          `• 𝒍𝒆𝒂𝒗𝒆 𝒐𝒏\n` +
          `• 𝒍𝒆𝒂𝒗𝒆 𝒐𝒇𝒇`
        );
      }

      // ON
      if (action === "on" || action === "enable") {
        config.leave.enable = true;

        await fs.writeJson(configPath, config, {
          spaces: 2
        });

        if (global.GoatBot?.config) {
          global.GoatBot.config.leave = config.leave;
        }

        return message.reply(
          `╭─────「 𝑳𝑬𝑨𝑽𝑬 」─────╮\n` +
          `│ 𝑺𝒕𝒂𝒕𝒖𝒔 : ✅ 𝑶𝑵\n` +
          `│ 𝑳𝒆𝒂𝒗𝒆 𝒄𝒂𝒓𝒅 𝒊𝒔 𝒆𝒏𝒂𝒃𝒍𝒆𝒅.\n` +
          `╰────────────────────╯`
        );
      }

      // OFF
      if (action === "off" || action === "disable") {
        config.leave.enable = false;

        await fs.writeJson(configPath, config, {
          spaces: 2
        });

        if (global.GoatBot?.config) {
          global.GoatBot.config.leave = config.leave;
        }

        return message.reply(
          `╭─────「 𝑳𝑬𝑨𝑽𝑬 」─────╮\n` +
          `│ 𝑺𝒕𝒂𝒕𝒖𝒔 : ❌ 𝑶𝑭𝑭\n` +
          `│ 𝑳𝒆𝒂𝒗𝒆 𝒄𝒂𝒓𝒅 𝒊𝒔 𝒅𝒊𝒔𝒂𝒃𝒍𝒆𝒅.\n` +
          `╰────────────────────╯`
        );
      }

      // INVALID
      return message.reply(
        `╭─────「 𝑳𝑬𝑨𝑽𝑬 」─────╮\n` +
        `│ ❌ 𝑰𝒏𝒗𝒂𝒍𝒊𝒅 𝒐𝒑𝒕𝒊𝒐𝒏!\n` +
        `╰────────────────────╯\n\n` +
        `𝑼𝒔𝒆:\n` +
        `• 𝒍𝒆𝒂𝒗𝒆 𝒐𝒏\n` +
        `• 𝒍𝒆𝒂𝒗𝒆 𝒐𝒇𝒇`
      );

    } catch (error) {
      console.error("[𝑳𝑬𝑨𝑽𝑬 𝑪𝑴𝑫 𝑬𝑹𝑹𝑶𝑹]", error);

      return message.reply(
        `❌ 𝑭𝒂𝒊𝒍𝒆𝒅 𝒕𝒐 𝒖𝒑𝒅𝒂𝒕𝒆 𝑳𝒆𝒂𝒗𝒆 𝒔𝒆𝒕𝒕𝒊𝒏𝒈.`
      );
    }
  }
};