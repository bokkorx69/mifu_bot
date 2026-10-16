module.exports = {
  config: {
    name: "s",
    aliases: ["support"],
    version: "1.1",
    author: "ASIF",
    countDown: 5,
    role: 0,
    description: {
      en: "𝗝𝗼𝗶𝗻 𝘁𝗵𝗲 𝗼𝗳𝗳𝗶𝗰𝗶𝗮𝗹 𝘀𝘂𝗽𝗽𝗼𝗿𝘁 𝗴𝗿𝗼𝘂𝗽 𝗰𝗵𝗮𝘁"
    },
    category: "SYSTEM",
    guide: {
      en: "{pn}"
    }
  },

  onStart: async function ({ api, args, event, threadsData, message }) {
    const supportGroupThreadID = "827684216859328";

    const { messageReply, mentions, senderID, type } = event;

    let uid;

    if (args[0]) {
      uid = args[0];
    } else if (type == "message_reply" && messageReply) {
      uid = messageReply.senderID;
    } else if (mentions && Object.keys(mentions).length > 0) {
      uid = Object.keys(mentions)[0];
    } else {
      uid = senderID;
    }

    let name = "You";

    try {
      if (String(uid) !== String(senderID)) {
        const userInfo = await api.getUserInfo(uid);
        name = userInfo[uid]?.name || "Unknown User";
      }

      const { members } = await threadsData.get(supportGroupThreadID);

      const userAlreadyInGroup = members.some(
        member => String(member.userID) === String(uid) && member.inGroup
      );

      if (userAlreadyInGroup) {
        return message.reply(
          "⚠️ | 𝙰𝚕𝚛𝚎𝚊𝚍𝚢 𝚒𝚗 𝚐𝚛𝚘𝚞𝚙"
        );
      }

      await api.addUserToGroup(
        String(uid),
        supportGroupThreadID
      );

      return message.reply(
        `✅ | 𝚂𝚞𝚌𝚌𝚎𝚜𝚜𝚏𝚞𝚕𝚕𝚢 𝚊𝚍𝚍𝚎𝚍 ${name} 𝚝𝚘 𝚝𝚑𝚎 𝚐𝚛𝚘𝚞𝚙`
      );

    } catch (error) {
      console.error(
        "Error adding user to support group:",
        error
      );

      return message.reply(
        `❎ | 𝙵𝚊𝚒𝚕𝚎𝚍 𝚝𝚘 𝚊𝚍𝚍 ${name} 𝚝𝚘 𝚝𝚑𝚎 𝚐𝚛𝚘𝚞𝚙`
      );
    }
  }
};