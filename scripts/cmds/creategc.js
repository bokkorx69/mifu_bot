module.exports.config = {
  name: "creategroup",
  aliases: ["newgroup", "creategc", "newgc"],
  version: "1.0.0",
  author: "Bokkor x69",
  countDown: 5,
  role: 2,
  category: "box chat"
};

module.exports.onStart = async function ({ api, event, args, message }) {
  try {
    const title = args.join(" ").trim() || "New Group";

    // Mentioned users
    let participantIDs = [];

    if (event.mentions && Object.keys(event.mentions).length > 0) {
      participantIDs = Object.keys(event.mentions);
    }

    // Replied user's ID
    if (
      event.messageReply &&
      event.messageReply.senderID &&
      !participantIDs.includes(event.messageReply.senderID)
    ) {
      participantIDs.push(event.messageReply.senderID);
    }

    if (participantIDs.length < 2) {
      return message.reply(
        "❌ 𝐏𝐥𝐞𝐚𝐬𝐞 𝐦𝐞𝐧𝐭𝐢𝐨𝐧 𝐚𝐭 𝐥𝐞𝐚𝐬𝐭 𝟐 𝐩𝐞𝐨𝐩𝐥𝐞."
      );
    }

    const threadID = await api.createNewGroup(
      participantIDs,
      title
    );

    return message.reply(
      `╭───〔 👥 𝐍𝐄𝐖 𝐆𝐑𝐎𝐔𝐏 〕───╮\n` +
      `│\n` +
      `│ [✅] 𝐆𝐫𝐨𝐮𝐩 𝐂𝐫𝐞𝐚𝐭𝐞𝐝\n` +
      `│\n` +
      `│ 𝐍𝐚𝐦𝐞   : ${title}\n` +
      `│ 𝐓𝐡𝐫𝐞𝐚𝐝 𝐈𝐃 : ${threadID}\n` +
      `│ 𝐌𝐞𝐦𝐛𝐞𝐫𝐬 : ${participantIDs.length + 1}\n` +
      `│\n` +
      `╰────────────────────╯`
    );

  } catch (err) {
    console.error("[createNewGroup]", err);

    return message.reply(
      `❌ 𝐆𝐫𝐨𝐮𝐩 𝐂𝐫𝐞𝐚𝐭𝐢𝐨𝐧 𝐅𝐚𝐢𝐥𝐞𝐝\n\n${err?.error || err?.message || String(err)}`
    );
  }
};