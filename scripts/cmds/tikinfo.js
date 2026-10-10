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
    A: "𝐀", B: "𝐁", C: "𝐂", D: "𝐃", E: "𝐄", F: "𝐅", G: "𝐆", H: "𝐇", I: "𝐈", J: "𝐉", K: "𝐊", L: "𝐋", M: "𝐌",
    N: "𝐍", O: "𝐎", P: "𝐏", Q: "𝐐", R: "𝐑", S: "𝐒", T: "𝐓", U: "𝐔", V: "𝐕", W: "𝐖", X: "𝐗", Y: "𝐘", Z: "𝐙",

    a: "𝐚", b: "𝐛", c: "𝐜", d: "𝐝", e: "𝐞", f: "𝐟", g: "𝐠", h: "𝐡", i: "𝐢", j: "𝐣", k: "𝐤", l: "𝐥", m: "𝐦",
    n: "𝐧", o: "𝐨", p: "𝐩", q: "𝐪", r: "𝐫", s: "𝐬", t: "𝐭", u: "𝐮", v: "𝐯", w: "𝐰", x: "𝐱", y: "𝐲", z: "𝐳",

    "0": "𝟎", "1": "𝟏", "2": "𝟐", "3": "𝟑", "4": "𝟒",
    "5": "𝟓", "6": "𝟔", "7": "𝟕", "8": "𝟖", "9": "𝟗",

    " ": " ",
    ".": ".",
    ",": ",",
    "!": "!",
    "?": "?",
    ":": ":",
    "-": "-",
    "_": "_",
    "@": "@",
    "/": "/",
    "\n": "\n",
    "(": "(",
    ")": ")",
    "'": "'"
  };

  return String(text)
    .split("")
    .map(char => map[char] || char)
    .join("");
}

const formatNum = (num) => {
  const number = Number(num);

  if (isNaN(number)) return "0";

  return number.toLocaleString("en-US");
};

const yesNo = (value) => value ? "Yes" : "No";

module.exports = {
  config: {
    name: "tikstalk",
    aliases: ["stalktik", "tikinfo", "tiktok", "ttinfo"],
    prefix: false,
    author: "Bokkor x69",
    countDown: 2,
    role: 0,
    description: toQuizFont("Show a TikTok user profile (VIP only)"),
    category: toQuizFont("VIP")
  },

  onStart: async function ({ message, args, event, api }) {
    const senderID = event.senderID;
    const threadID = event.threadID;
    const messageID = event.messageID;

    // VIP CHECKER
    let activeVIP;

    try {
      activeVIP = await VIP.findOne({
        uid: senderID,
        expiry: { $gt: Date.now() }
      });
    } catch (e) {
      const errorText = toQuizFont(
        `❌ Database error: ${e.message}`
      );

      if (api?.sendMessage) {
        await api.sendMessage(
          errorText,
          threadID,
          messageID
        );

        api.setMessageReaction(
          "❌",
          messageID,
          () => {},
          true
        );
      } else {
        await message.reply(errorText);
      }

      return;
    }

    if (!activeVIP) {
      const vipMessage = toQuizFont(
        "❌ This command is only for VIP users! Type '/vip buy' to get VIP."
      );

      if (api?.sendMessage) {
        await api.sendMessage(
          vipMessage,
          threadID,
          messageID
        );

        api.setMessageReaction(
          "🔒",
          messageID,
          () => {},
          true
        );
      } else {
        await message.reply(vipMessage);
      }

      return;
    }

    // USERNAME VALIDATION
    const userName = args
      .join(" ")
      .trim()
      .replace(/^@/, "")
      .replace(/\s+/g, "");

    if (!userName) {
      return message.reply(
        toQuizFont("⚠️ Usage: tikstalk <username>")
      );
    }

    let waiting;

    try {
      // WAITING MESSAGE
      waiting = await message.reply(
        toQuizFont(
          "💫 Gathering TikTok profile data, please wait..."
        )
      );

      // API REQUEST (UPDATED API)
      const API_URL =
        `https://shadowx-apis.onrender.com/api/tikinfo?username=${encodeURIComponent(userName)}`;

      const res = await axios.get(API_URL, {
        timeout: 20000,
        headers: {
          Accept: "application/json",
          "User-Agent": "Mozilla/5.0"
        }
      });

      // REMOVE WAITING MESSAGE
      if (waiting?.messageID) {
        try {
          await message.unsend(waiting.messageID);
        } catch (_) {}
      }

      const resData = res.data;

      // API RESPONSE VALIDATION
      if (
        !resData ||
        !resData.success ||
        !resData.data
      ) {
        return message.reply(
          toQuizFont(
            "❌ TikTok user not found or API returned invalid data."
          )
        );
      }

      // NEW API DATA MAPPING
      const data = resData.data;
      const basic = data.basic_info || {};
      const details = data.profile_details || {};
      const media = data.media || {};
      const location = details.location || {};
      const quickStats = resData.quick_stats || {};
      const links = resData.links || {};

      // PROFILE INFORMATION
      const username = String(
        basic.username || quickStats["👤 Username"] || userName
      ).replace(/^@/, "");

      const fullName =
        basic.full_name ||
        quickStats["📛 Name"] ||
        "N/A";

      const verified =
        basic.is_verified ||
        quickStats["✅ Verified"] ||
        "N/A";

      const followers =
        details.followers_formatted ||
        quickStats["📊 Followers"] ||
        formatNum(details.followers_count);

      const country =
        location.country || "Unknown";

      const city =
        location.city || "Not specified";

      // CLEAN BIO
      const cleanBio =
        details.bio && details.bio !== "-"
          ? String(details.bio)
              .replace(/\\n/g, "\n")
              .trim()
          : "N/A";

      // PROFILE URL
      const profileUrl =
        basic.profile_url ||
        links.profile_url ||
        `https://www.tiktok.com/@${username}`;

      // REPLY TEXT
      const replyText = `
━━━━━━━━━━━━━ TIKTOK USER INFO ━━━━━━━━━

❍ Name: ${fullName}

❍ Username: @${username}

❍ TikTok ID: ${basic.tiktok_id || "N/A"}

❍ Group ID: ${basic.group_id || "N/A"}

❍ Verified: ${verified}

❍ Location: ${country}

❍ City: ${city}

❍ Community Status: ${details.community_status || "N/A"}

❍ Profile URL:
${profileUrl}

━━━━━━━━━━━━━ STATS INFO ━━━━━━━━━

❍ Followers: ${followers}

━━━━━━━━━━━━━ BIO INFO ━━━━━━━━━

${cleanBio}


Powered by

━━━━━━━━━━━━ 𝐁ᴏᴋᴋ𝐨𝐫 x69 ━━━━━━━━━
`;

      // LOAD AVATAR
      let attachmentStream = null;

      const avatarUrl =
        media.profile_picture ||
        links.profile_picture ||
        null;

      if (
        avatarUrl &&
        avatarUrl !== "-" &&
        global.utils?.getStreamFromURL
      ) {
        try {
          attachmentStream =
            await global.utils.getStreamFromURL(
              avatarUrl
            );
        } catch (err) {
          console.error(
            "Avatar stream loading failed:",
            err.message
          );
        }
      }

      // SEND RESULT
      return message.reply({
        body: toQuizFont(replyText),
        ...(attachmentStream
          ? { attachment: attachmentStream }
          : {})
      });

    } catch (err) {
      console.error(
        "[TIKSTALK ERROR]",
        err.response?.data || err.message
      );

      // REMOVE WAITING MESSAGE ON ERROR
      if (waiting?.messageID) {
        try {
          await message.unsend(waiting.messageID);
        } catch (_) {}
      }

      let errorMessage =
        "❌ Error while retrieving TikTok data, try again later.";

      if (err.code === "ECONNABORTED") {
        errorMessage =
          "❌ Request timed out. Please try again.";
      } else if (err.response?.status === 404) {
        errorMessage =
          "❌ TikTok user not found.";
      }

      return message.reply(
        toQuizFont(errorMessage)
      );
    }
  }
};