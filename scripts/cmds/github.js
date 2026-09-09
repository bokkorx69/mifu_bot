const axios = require("axios");

module.exports = {
  config: {
    name: "github",
    version: "1.0",
    author: "xalman",
    role: 0,
    countDown: 5,
    shortDescription: { en: "Fetch GitHub user profile and top repositories" },
    category: "utility",
    guide: { en: "{pn} <username>" }
  },

  onStart: async function ({ api, event, args, message }) {
    const username = args[0];

    if (!username) {
      return message.reply(
        "❌ 𝐏𝐥𝐞𝐚𝐬𝐞 𝐩𝐫𝐨𝐯𝐢𝐝𝐞 𝐚 𝐆𝐢𝐭𝐇𝐮𝐛 𝐮𝐬𝐞𝐫𝐧𝐚𝐦𝐞.\n𝐄𝐱𝐚𝐦𝐩𝐥𝐞: /github bokkor-69"
      );
    }

    try {
      const apiUrl = `https://xalman-apis.vercel.app/api/github?user=${encodeURIComponent(username)}`;

      const response = await axios.get(apiUrl, {
        timeout: 15000
      });

      if (!response.data.status) {
        throw new Error("API returned error");
      }

      const data = response.data;
      const profile = data.profile;
      const repos = data.top_repositories || [];

      let avatarStream = null;

      try {
        avatarStream = await global.utils.getStreamFromURL(profile.avatar);
      } catch (e) {}

      let msg =
        `╭──〔 𝐆𝐈𝐓𝐇𝐔𝐁 𝐏𝐑𝐎𝐅𝐈𝐋𝐄 〕──╮\n`;

      msg += `│ 👤 ${profile.name || profile.username}\n`;
      msg += `│ 🆔 @${profile.username}\n`;

      if (profile.bio) {
        msg += `│ 📝 ${profile.bio}\n`;
      }

      msg += `│ 👥 𝐅𝐨𝐥𝐥𝐨𝐰𝐞𝐫𝐬: ${profile.followers}\n`;
      msg += `│ 📁 𝐑𝐞𝐩𝐨𝐬: ${profile.public_repos}\n`;
      msg += `│ 🔗 ${profile.link}\n`;
      msg += `╰─────────────────────╯\n\n`;

      if (repos.length > 0) {
        msg += `╭──〔 𝐓𝐎𝐏 𝐑𝐄𝐏𝐎𝐒𝐈𝐓𝐎𝐑𝐈𝐄𝐒 〕──╮\n`;

        for (const repo of repos.slice(0, 5)) {
          msg += `│ 📦 ${repo.repo_name}\n`;
          msg += `│ ⭐ ${repo.stars}  🍴 ${repo.forks}  💻 ${repo.language || "𝐔𝐧𝐤𝐧𝐨𝐰𝐧"}\n`;
          msg += `│ 🔗 ${repo.url}\n`;

          if (repos.indexOf(repo) < repos.length - 1) {
            msg += `│ ──────────────────\n`;
          }
        }

        msg += `╰─────────────────────╯`;
      } else {
        msg += `❌ 𝐍𝐨 𝐩𝐮𝐛𝐥𝐢𝐜 𝐫𝐞𝐩𝐨𝐬𝐢𝐭𝐨𝐫𝐢𝐞𝐬 𝐟𝐨𝐮𝐧𝐝.`;
      }

      const attachments = avatarStream ? [avatarStream] : [];

      return message.reply({
        body: msg,
        attachment: attachments
      });

    } catch (error) {
      console.error(error);

      return message.reply(
        `❌ 𝐅𝐚𝐢𝐥𝐞𝐝 𝐭𝐨 𝐟𝐞𝐭𝐜𝐡 𝐆𝐢𝐭𝐇𝐮𝐛 𝐩𝐫𝐨𝐟𝐢𝐥𝐞 𝐟𝐨𝐫 "${username}".\n` +
        `𝐄𝐫𝐫𝐨𝐫: ${error.message || "𝐔𝐧𝐤𝐧𝐨𝐰𝐧 𝐞𝐫𝐫𝐨𝐫"}`
      );
    }
  }
};