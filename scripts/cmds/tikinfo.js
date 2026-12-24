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
    A: "𝐀", B: "𝐁", C: "𝐂", D: "𝐃", E: "𝐄", F: "𝐅",
    G: "𝐆", H: "𝐇", I: "𝐈", J: "𝐉", K: "𝐊", L: "𝐋",
    M: "𝐌", N: "𝐍", O: "𝐎", P: "𝐏", Q: "𝐐", R: "𝐑",
    S: "𝐒", T: "𝐓", U: "𝐔", V: "𝐕", W: "𝐖", X: "𝐗",
    Y: "𝐘", Z: "𝐙",
    a: "𝐚", b: "𝐛", c: "𝐜", d: "𝐝", e: "𝐞", f: "𝐟",
    g: "𝐠", h: "𝐡", i: "𝐢", j: "𝐣", k: "𝐤", l: "𝐥",
    m: "𝐦", n: "𝐧", o: "𝐨", p: "𝐩", q: "𝐪", r: "𝐫",
    s: "𝐬", t: "𝐭", u: "𝐮", v: "𝐯", w: "𝐰", x: "𝐱",
    y: "𝐲", z: "𝐳",
    "0": "𝟎", "1": "𝟏", "2": "𝟐", "3": "𝟑", "4": "𝟒",
    "5": "𝟓", "6": "𝟔", "7": "𝟕", "8": "𝟖", "9": "𝟗",
    " ": " ", ".": ".", ",": ",", "!": "!", "?": "?",
    ":": ":", "-": "-", "_": "_", "@": "@", "/": "/",
    "\n": "\n", "(": "(", ")": ")", "'": "'"
  };

  return String(text).split("").map(char => map[char] || char).join("");
}

const formatNum = (num) => {
  const number = Number(num);
  if (isNaN(number)) return "0";
  return number.toLocaleString("en-US");
};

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
    const messageID = event.messageID;

    // VIP CHECKER
    let activeVIP;

    try {
      activeVIP = await VIP.findOne({
        uid: senderID,
        expiry: { $gt: Date.now() }
      });
    } catch (e) {
      return message.reply(
        toQuizFont(`❌ Database error: ${e.message}`)
      );
    }

    if (!activeVIP) {
      api.setMessageReaction("🔒", messageID, () => {}, true);
      return message.reply(
        toQuizFont("❌ This command is only for VIP users! Type '/vip buy' to get VIP.")
      );
    }

    // USERNAME VALIDATION
    const userName = args.join(" ")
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
      waiting = await message.reply(
        toQuizFont("💫 Gathering TikTok profile data, please wait...")
      );

      let profile;
      let apiUsed = false;

      // FIRST API: NOOBS
      try {
        const res = await axios.get(
          "https://www.noobs-api.pro.bd/tikstalk",
          {
            params: { username: userName },
            timeout: 25000,
            headers: {
              Accept: "application/json",
              "User-Agent": "Mozilla/5.0"
            }
          }
        );

        const data = res.data;

        if (!data || !data.id || !data.username) {
          throw new Error("Invalid Noobs API response");
        }

        profile = {
          username: data.username || userName,
          fullName: data.nickname || "N/A",
          tiktokID: data.id || "N/A",
          verified: data.verified ?? "N/A",
          followers: formatNum(data.followerCount),
          following: formatNum(data.followingCount),
          likes: formatNum(data.heartCount),
          videos: formatNum(data.videoCount),
          bio: data.signature || "N/A",
          avatar: data.avatarLarger || null,
          profileUrl: `https://www.tiktok.com/@${userName}`
        };

        apiUsed = true;

      } catch (noobsError) {
        console.error(
          "[NOOBS TIKSTALK ERROR]",
          noobsError.response?.data || noobsError.message
        );
      }

      // SECOND API: SHADOWX
      if (!apiUsed) {
        const res = await axios.get(
          `https://shadowx-apis.onrender.com/api/tikinfo?username=${encodeURIComponent(userName)}`,
          {
            timeout: 30000,
            headers: {
              Accept: "application/json",
              "User-Agent": "Mozilla/5.0"
            }
          }
        );

        const resData = res.data;

        if (!resData?.success || !resData?.data) {
          throw new Error("Both API providers failed");
        }

        const data = resData.data;
        const basic = data.basic_info || {};
        const details = data.profile_details || {};
        const media = data.media || {};
        const location = details.location || {};
        const quickStats = resData.quick_stats || {};
        const links = resData.links || {};

        profile = {
          username: String(
            basic.username || quickStats["👤 Username"] || userName
          ).replace(/^@/, ""),

          fullName: basic.full_name || quickStats["📛 Name"] || "N/A",
          tiktokID: basic.tiktok_id || "N/A",
          verified: basic.is_verified ?? quickStats["✅ Verified"] ?? "N/A",

          followers:
            details.followers_formatted ||
            quickStats["📊 Followers"] ||
            formatNum(details.followers_count),

          following: formatNum(details.following_count),
          likes: formatNum(details.likes_count),
          videos: formatNum(details.video_count),

          bio: details.bio && details.bio !== "-"
            ? String(details.bio).trim()
            : "N/A",

          country: location.country || "Unknown",
          city: location.city || "Not specified",

          avatar: media.profile_picture || links.profile_picture || null,

          profileUrl:
            basic.profile_url ||
            links.profile_url ||
            `https://www.tiktok.com/@${userName}`
        };
      }

      // REMOVE WAITING MESSAGE
      if (waiting?.messageID) {
        try {
          await message.unsend(waiting.messageID);
        } catch (_) {}
      }

      // PROFILE INFORMATION
      const replyText = `
━━━━━━━━━━━━━ TIKTOK USER INFO ━━━━━━━━━

❍ Name: ${profile.fullName}

❍ Username: @${profile.username}

❍ TikTok ID: ${profile.tiktokID}

❍ Verified: ${profile.verified}

❍ Profile URL:
${profile.profileUrl}

━━━━━━━━━━━━━ STATS INFO ━━━━━━━━━

❍ Followers: ${profile.followers}

❍ Following: ${profile.following || "N/A"}

❍ Total Likes: ${profile.likes || "N/A"}

❍ Videos: ${profile.videos || "N/A"}

━━━━━━━━━━━━━ BIO INFO ━━━━━━━━━

${profile.bio}

${profile.country ? `❍ Country: ${profile.country}` : ""}
${profile.city ? `❍ City: ${profile.city}` : ""}

━━━━━━━━━━━━ 𝐁ᴏᴋᴋ𝐨𝐫 x69 ━━━━━━━━━
`;

      // LOAD AVATAR
      let attachmentStream = null;

      if (
        profile.avatar &&
        profile.avatar !== "-" &&
        global.utils?.getStreamFromURL
      ) {
        try {
          attachmentStream = await global.utils.getStreamFromURL(
            profile.avatar
          );
        } catch (err) {
          console.error("Avatar loading failed:", err.message);
        }
      }

      // SEND RESULT
      return message.reply({
        body: toQuizFont(replyText),
        ...(attachmentStream ? { attachment: attachmentStream } : {})
      });

    } catch (err) {
      console.error(
        "[TIKSTALK ERROR]",
        err.response?.data || err.message
      );

      if (waiting?.messageID) {
        try {
          await message.unsend(waiting.messageID);
        } catch (_) {}
      }

      let errorMessage =
        "❌ Error while retrieving TikTok data, try again later.";

      if (err.code === "ECONNABORTED") {
        errorMessage = "❌ Request timed out. Please try again.";
      } else if (err.response?.status === 404) {
        errorMessage = "❌ TikTok user not found.";
      }

      return message.reply(toQuizFont(errorMessage));
    }
  }
};