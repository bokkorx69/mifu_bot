const axios = require("axios");
const mongoose = require("mongoose");

const { Schema, model } = mongoose;

const vipSchema = new Schema({
  uid: { type: String, required: true },
  name: { type: String, default: "" },
  expiry: { type: Number, default: 0 }
});

const VIP = mongoose.models.VIP || model("VIP", vipSchema);

function toQuizFont(text) {
  const map = {
    A:"𝐀",B:"𝐁",C:"𝐂",D:"𝐃",E:"𝐄",F:"𝐅",G:"𝐆",
    H:"𝐇",I:"𝐈",J:"𝐉",K:"𝐊",L:"𝐋",M:"𝐌",N:"𝐍",
    O:"𝐎",P:"𝐏",Q:"𝐐",R:"𝐑",S:"𝐒",T:"𝐓",U:"𝐔",
    V:"𝐕",W:"𝐖",X:"𝐗",Y:"𝐘",Z:"𝐙",
    a:"𝐚",b:"𝐛",c:"𝐜",d:"𝐝",e:"𝐞",f:"𝐟",g:"𝐠",
    h:"𝐡",i:"𝐢",j:"𝐣",k:"𝐤",l:"𝐥",m:"𝐦",n:"𝐧",
    o:"𝐨",p:"𝐩",q:"𝐪",r:"𝐫",s:"𝐬",t:"𝐭",u:"𝐮",
    v:"𝐯",w:"𝐰",x:"𝐱",y:"𝐲",z:"𝐳",
    "0":"𝟎","1":"𝟏","2":"𝟐","3":"𝟑","4":"𝟒",
    "5":"𝟓","6":"𝟔","7":"𝟕","8":"𝟖","9":"𝟗",
    " ":" ",".":".",",":",","!":"!","?":"?",
    ":":":","-":"-","_":"_","@":"@","/":"/","\n":"\n"
  };

  return String(text).split("").map(c => map[c] || c).join("");
}

const formatNum = num => {
  if (num === null || num === undefined) return "N/A";
  const number = Number(num);
  return isNaN(number) ? "N/A" : number.toLocaleString("en-US");
};

module.exports = {
  config: {
    name: "instastalk",
    aliases: ["insta", "iginfo", "ig"],
    prefix: false,
    author: "Bokkor x69",
    countDown: 2,
    role: 0,
    description: toQuizFont("Show Instagram profile information (VIP only)"),
    category: toQuizFont("VIP")
  },

  onStart: async function ({ message, args, event, api }) {
    const senderID = event.senderID;
    const messageID = event.messageID;

    // VIP CHECKER
    let activeVIP;

    try {
      activeVIP = await VIP.findOne({
        uid: senderID,
        expiry: { $gt: Date.now() }
      });
    } catch (err) {
      return message.reply(
        toQuizFont(`❌ Database error: ${err.message}`)
      );
    }

    if (!activeVIP) {
      api.setMessageReaction("🔒", messageID, () => {}, true);

      return message.reply(
        toQuizFont(
          "❌ This command is only for VIP users! Type '/vip buy' to get VIP."
        )
      );
    }

    // USERNAME VALIDATION
    const username = args.join(" ")
      .trim()
      .replace(/^@/, "")
      .replace(/\s+/g, "")
      .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
      .replace(/\/.*$/, "");

    if (!username) {
      return message.reply(
        toQuizFont("⚠️ Usage: instastalk <username>")
      );
    }

    let waiting;

    try {
      // WAITING MESSAGE
      waiting = await message.reply(
        toQuizFont("💫 Gathering Instagram profile data, please wait...")
      );

      // NOOBS API
      const res = await axios.get(
        "https://www.noobs-api.pro.bd/insta",
        {
          params: { id: username },
          timeout: 30000,
          headers: {
            Accept: "application/json",
            "User-Agent": "Mozilla/5.0"
          }
        }
      );

      const data = res.data;

      if (!data?.status || !data?.user) {
        throw new Error(
          data?.message || "Instagram user not found or invalid API response."
        );
      }

      const user = data.user;

      // REMOVE WAITING MESSAGE
      if (waiting?.messageID) {
        try {
          await message.unsend(waiting.messageID);
        } catch (_) {}
      }

      // PROFILE INFORMATION
      const profileUrl =
        user.profile_url ||
        `https://www.instagram.com/${username}/`;

      const replyText = `
━━━━━━━━━━━━ INSTAGRAM USER INFO ━━━━━━━━━

❍ Username: @${user.username || username}

❍ Full Name: ${user.full_name || "N/A"}

❍ Followers: ${formatNum(user.followers)}

❍ Following: ${formatNum(user.following)}

❍ Total Posts: ${formatNum(user.posts)}

❍ Profile URL:
${profileUrl}

━━━━━━━━━━━━ 𝐁ᴏᴋᴋ𝐨𝐫 x69 ━━━━━━━━━
`;

      api.setMessageReaction("✅", messageID, () => {}, true);

      return message.reply(
        toQuizFont(replyText)
      );

    } catch (err) {
      console.error(
        "[INSTASTALK ERROR]",
        err.response?.data || err.message
      );

      if (waiting?.messageID) {
        try {
          await message.unsend(waiting.messageID);
        } catch (_) {}
      }

      api.setMessageReaction("❌", messageID, () => {}, true);

      let errorMessage =
        "❌ Error while retrieving Instagram data, try again later.";

      if (err.code === "ECONNABORTED") {
        errorMessage = "❌ Request timed out. Please try again.";
      } else if (err.response?.status === 404) {
        errorMessage = "❌ Instagram user not found.";
      }

      return message.reply(toQuizFont(errorMessage));
    }
  }
};