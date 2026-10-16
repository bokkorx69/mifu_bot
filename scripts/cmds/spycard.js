const moment = require("moment-timezone");
const axios = require("axios");

module.exports = {
  config: {
    name: "spy",
    aliases: ["userinfo"],
    version: "3.0",
    author: "Bokkor x69",
    countDown: 5,
    role: 0,
    shortDescription: { en: "𝐆𝐞𝐭 𝐝𝐞𝐭𝐚𝐢𝐥𝐞𝐝 𝐮𝐬𝐞𝐫 𝐢𝐧𝐟𝐨𝐫𝐦𝐚𝐭𝐢𝐨𝐧" },
    longDescription: { en: "𝐅𝐞𝐭𝐜𝐡 𝐅𝐚𝐜𝐞𝐛𝐨𝐨𝐤 𝐩𝐫𝐨𝐟𝐢𝐥𝐞 𝐚𝐧𝐝 𝐝𝐚𝐭𝐚𝐛𝐚𝐬𝐞 𝐢𝐧𝐟𝐨 𝐨𝐟 𝐚 𝐮𝐬𝐞𝐫" },
    category: "utility",
    guide: { en: "{pn} @mention/reply/uid - 𝐒𝐡𝐨𝐰 𝐮𝐬𝐞𝐫 𝐢𝐧𝐟𝐨\n𝐈𝐟 𝐧𝐨 𝐭𝐚𝐫𝐠𝐞𝐭, 𝐬𝐡𝐨𝐰𝐬 𝐲𝐨𝐮𝐫 𝐨𝐰𝐧 𝐢𝐧𝐟𝐨." }
  },

  onStart: async function ({ api, event, message, usersData, args }) {
    const { threadID, messageID, senderID, mentions, type, messageReply } = event;

    let targetID;
    if (type === "message_reply") {
      targetID = messageReply.senderID;
    } else if (Object.keys(mentions).length > 0) {
      targetID = Object.keys(mentions)[0];
    } else if (args.length > 0 && !isNaN(args[0])) {
      targetID = args[0];
    } else {
      targetID = senderID;
    }

    api.setMessageReaction("🕵️", messageID, () => {}, true);

    try {
      const userInfo = await api.getUserInfo(targetID);
      const user = userInfo[targetID];
      if (!user) {
        return message.reply("❌ | 𝐔𝐬𝐞𝐫 𝐍𝐨𝐭 𝐅𝐨𝐮𝐧𝐝.");
      }

      const db = await usersData.get(targetID) || {};
      const now = moment().tz("Asia/Dhaka").format("DD MMM YYYY, hh:mm:ss A");

      const allUsers = await usersData.getAll();
      const totalUsers = allUsers.length;

      const moneySorted = allUsers.filter(u => typeof u.money === 'number').sort((a, b) => b.money - a.money);
      const expSorted = allUsers.filter(u => typeof u.exp === 'number').sort((a, b) => b.exp - a.exp);

      const moneyRank = moneySorted.findIndex(u => u.userID === targetID) + 1 || "N/A";
      const expRank = expSorted.findIndex(u => u.userID === targetID) + 1 || "N/A";

      const genderMap = { "MALE": "♂️ 𝐌𝐚𝐥𝐞", "FEMALE": "♀️ 𝐅𝐞𝐦𝐚𝐥𝐞", "OTHER": "⚧️ 𝐎𝐭𝐡𝐞𝐫" };
      const gender = genderMap[user.gender] || "❓ 𝐔𝐧𝐤𝐧𝐨𝐰𝐧";
      const isFriend = user.isFriend ? "✅ 𝐘𝐞𝐬" : "❌ 𝐍𝐨";
      const isVerified = user.isVerified ? "✅ 𝐘𝐞𝐬" : "❌ 𝐍𝐨";
      const isBirthday = user.isBirthday ? "🎉 𝐓𝐨𝐝𝐚𝐲!" : "📅 𝐍𝐨𝐭 𝐭𝐨𝐝𝐚𝐲";

      const formatNumber = (num) => {
        if (num === undefined || num === null) return "0";
        if (num < 1000) return num.toString();
        const units = ["", "K", "M", "B", "T"];
        let unitIndex = 0;
        let n = num;
        while (n >= 1000 && unitIndex < units.length - 1) {
          n /= 1000;
          unitIndex++;
        }
        return n.toFixed(2).replace(/\.?0+$/, "") + units[unitIndex];
      };

      const money = formatNumber(db.money || 0);
      const exp = formatNumber(db.exp || 0);

      let msg = `╭━━━〔 🕵️ 𝐒𝐏𝐘 𝐑𝐄𝐏𝐎𝐑𝐓 〕━━━╮
│
│ 👤 𝐍𝐚𝐦𝐞: ${user.name || "𝐔𝐧𝐤𝐧𝐨𝐰𝐧"}
│ 🆔 𝐔𝐈𝐃: ${user.id || targetID}
│ 🏷️ 𝐕𝐚𝐧𝐢𝐭𝐲: ${user.vanity || "𝐍𝐨𝐧𝐞"}
│ ⚧️ 𝐆𝐞𝐧𝐝𝐞𝐫: ${gender}
│ 🤝 𝐅𝐫𝐢𝐞𝐧𝐝: ${isFriend}
│ ✅ 𝐕𝐞𝐫𝐢𝐟𝐢𝐞𝐝: ${isVerified}
│ 🎂 𝐁𝐢𝐫𝐭𝐡𝐝𝐚𝐲: ${isBirthday}
│ 🔗 𝐏𝐫𝐨𝐟𝐢𝐥𝐞: ${user.profileUrl || "https://www.facebook.com/profile.php?id=" + targetID}
│
├──〔 📊 𝐃𝐀𝐓𝐀𝐁𝐀𝐒𝐄 〕──
│ 💰 𝐌𝐨𝐧𝐞𝐲: $${money}
│ ⭐ 𝐄𝐱𝐩: ${exp}
│ 💰 𝐌𝐨𝐧𝐞𝐲 𝐑𝐚𝐧𝐤: #${moneyRank} (𝐨𝐮𝐭 𝐨𝐟 ${totalUsers})
│ ⭐ 𝐄𝐱𝐩 𝐑𝐚𝐧𝐤: #${expRank} (𝐨𝐮𝐭 𝐨𝐟 ${totalUsers})
│ 📅 𝐂𝐫𝐞𝐚𝐭𝐞𝐝: ${db.createdAt ? moment(db.createdAt).tz("Asia/Dhaka").format("DD MMM YYYY, hh:mm A") : "𝐍/𝐀"}
│
├──〔 🕒 𝐓𝐈𝐌𝐄 〕──
│ 🕐 ${now}
│
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯

✨ 𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 ✨
━━━━ 𝐁𝐨𝐤𝐤𝐨𝐫 𝐱𝟔𝟗 ━━━━`;

      const ACCESS_TOKEN = "350685531728|62f8ce9f74b12f84c123cc23437a4a32";
      const avatarUrl = `https://graph.facebook.com/${targetID}/picture?width=512&height=512&access_token=${ACCESS_TOKEN}`;

      let attachment;
      try {
        const response = await axios.get(avatarUrl, {
          responseType: "arraybuffer",
          headers: { "User-Agent": "Mozilla/5.0" },
          timeout: 10000
        });
        const stream = require("stream");
        const bufferStream = new stream.PassThrough();
        bufferStream.end(Buffer.from(response.data));
        bufferStream.path = `profile_${targetID}.jpg`;
        attachment = bufferStream;
      } catch (e) {
        if (user.thumbSrc) {
          attachment = await global.utils.getStreamFromURL(user.thumbSrc);
        }
      }

      api.setMessageReaction("✅", messageID, () => {}, true);

      return api.sendMessage({
        body: msg,
        attachment: attachment ? [attachment] : undefined
      }, threadID, messageID);

    } catch (err) {
      console.error("Spy command error:", err);
      api.setMessageReaction("❌", messageID, () => {}, true);
      return message.reply("❌ | 𝐅𝐚𝐢𝐥𝐞𝐝 𝐓𝐨 𝐅𝐞𝐭𝐜𝐡 𝐔𝐬𝐞𝐫 𝐈𝐧𝐟𝐨𝐫𝐦𝐚𝐭𝐢𝐨𝐧.");
    }
  }
};