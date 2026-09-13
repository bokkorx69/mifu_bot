const axios = require("axios");
const mongoose = require("mongoose");

const { Schema, model } = mongoose;

const nix = "https://raw.githubusercontent.com/aryannix/stuffs/master/raw/apis.json";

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
    "\n": "\n",
    "(": "(",
    ")": ")",
    "'": "'"
  };

  return text.split("").map(char => map[char] || char).join("");
}

module.exports = {

  config: {
    name: "ffinfo",
    prefix: false,
    author: "Bokkor x69",
    countDown: 2,
    role: 0,
    description: toQuizFont("Show a Free-Fire player profile (VIP only)"),
    category: toQuizFont("VIP")
  },

  onStart: async function ({ message, args, event, api }) {

    const senderID = event.senderID;
    const threadID = event.threadID;
    const messageID = event.messageID;

    // VIP Checker
    let activeVIP;

    try {
      activeVIP = await VIP.findOne({
        uid: senderID,
        expiry: { $gt: Date.now() }
      });

    } catch (e) {

      if (api && api.sendMessage) {
        await api.sendMessage(
          toQuizFont(`Database error: ${e.message}`),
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
        await message.reply(
          toQuizFont(`Database error: ${e.message}`)
        );
      }

      return;
    }

    if (!activeVIP) {

      if (api && api.sendMessage) {

        await api.sendMessage(
          toQuizFont(
            "❌ This command is only for VIP users! Type '/vip buy' to get VIP."
          ),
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

        await message.reply(
          toQuizFont(
            "❌ This command is only for VIP users! Type '/vip buy' to get VIP."
          )
        );

      }

      return;
    }

    // Validate input
    if (args.length < 1) {
      return message.reply(
        toQuizFont("⚠️ Usage: ffinfo <uid>")
      );
    }

    const uid = args[0];

    if (!/^\d{5,15}$/.test(uid)) {
      return message.reply(
        toQuizFont(
          "⚠️ Invalid UID. Please provide a valid Free-Fire UID."
        )
      );
    }

    // Fetch data
    try {

      const waiting = await message.reply(
        toQuizFont("💫 Gathering data, please wait...")
      );

      // Fetch API configuration from GitHub
      let apiBase;

      try {

        const apiConfig = await axios.get(nix);

        apiBase = apiConfig.data && apiConfig.data.api;

        if (!apiBase) {

          if (waiting && waiting.messageID) {
            await message.unsend(waiting.messageID);
          }

          return message.reply(
            toQuizFont(
              "❌ API configuration is missing."
            )
          );
        }

      } catch (configError) {

        console.error("API Config Fetch Error:", configError);

        if (waiting && waiting.messageID) {
          await message.unsend(waiting.messageID);
        }

        return message.reply(
          toQuizFont(
            "❌ Failed to fetch API configuration."
          )
        );
      }

      // Free Fire API
      const url = `${apiBase}/api/ffinfo?uid=${uid}`;

      const res = await axios.get(url);
      const data = res.data;

      if (waiting && waiting.messageID) {
        await message.unsend(waiting.messageID);
      }

      if (!data || !data.basicInfo) {
        return message.reply(
          toQuizFont(
            "❌ Player not found or API error."
          )
        );
      }

      // Destructure returned data
      const basicInfo = data.basicInfo;
      const captainBasicInfo = data.captainBasicInfo || {};
      const clanBasicInfo = data.clanBasicInfo || {};
      const creditScoreInfo = data.creditScoreInfo || {};
      const diamondCostRes = data.diamondCostRes || {};
      const petInfo = data.petInfo || {};
      const profileInfo = data.profileInfo || {};
      const socialInfo = data.socialInfo || {};

      // Build reply
      const replyText = `

━━━━━━━━━━━━━ FREE FIRE PLAYER INFO ━━━━━━━━━

❍ Name: ${basicInfo.nickname ?? "N/A"}

❍ UID: ${basicInfo.accountId ?? uid}

❍ Region: ${basicInfo.region ?? "N/A"}

❍ Level: ${basicInfo.level ?? "N/A"}

❍ Likes: ${basicInfo.liked ?? "N/A"}

❍ Rank: ${basicInfo.rank ?? "N/A"}

❍ Ranking Points: ${basicInfo.rankingPoints ?? "N/A"}

❍ CS Rank: ${basicInfo.csRank ?? "N/A"}

❍ CS Ranking Points: ${basicInfo.csRankingPoints ?? "N/A"}

❍ Max CS Rank: ${basicInfo.csMaxRank ?? "N/A"}

❍ Max Rank: ${basicInfo.maxRank ?? "N/A"}

❍ Experience: ${basicInfo.exp ?? "N/A"}

❍ Season ID: ${basicInfo.seasonId ?? "N/A"}

❍ Release Version: ${basicInfo.releaseVersion ?? "N/A"}


━━━━━━━━━━━━━ CAPTAIN INFO ━━━━━━━━━

❍ Captain Name: ${captainBasicInfo.nickname ?? "N/A"}

❍ Captain UID: ${captainBasicInfo.accountId ?? "N/A"}

❍ Captain Level: ${captainBasicInfo.level ?? "N/A"}

❍ Captain Rank: ${captainBasicInfo.rank ?? "N/A"}

❍ Captain Ranking Points: ${captainBasicInfo.rankingPoints ?? "N/A"}

❍ Captain CS Rank: ${captainBasicInfo.csRank ?? "N/A"}

❍ Captain CS Ranking Points: ${captainBasicInfo.csRankingPoints ?? "N/A"}

❍ Captain Experience: ${captainBasicInfo.exp ?? "N/A"}


━━━━━━━━━━━━━ CLAN INFO ━━━━━━━━━

❍ Clan Name: ${clanBasicInfo.clanName ?? "N/A"}

❍ Clan Level: ${clanBasicInfo.clanLevel ?? "N/A"}

❍ Members: ${clanBasicInfo.memberNum ?? "N/A"} / ${clanBasicInfo.capacity ?? "N/A"}

❍ Clan ID: ${clanBasicInfo.clanId ?? "N/A"}

❍ Captain ID: ${clanBasicInfo.captainId ?? "N/A"}


━━━━━━━━━━━━━ PET INFO ━━━━━━━━━

❍ Pet Name: ${petInfo.name ?? "N/A"}

❍ Pet Level: ${petInfo.level ?? "N/A"}

❍ Pet Skill ID: ${petInfo.selectedSkillId ?? petInfo.skinId ?? "N/A"}

❍ Pet Experience: ${petInfo.exp ?? "N/A"}

❍ Pet ID: ${petInfo.id ?? "N/A"}


━━━━━━━━━━━━━ PROFILE INFO ━━━━━━━━━

❍ Avatar ID: ${profileInfo.avatarId ?? "N/A"}

❍ Unlock Type: ${profileInfo.unlockType ?? "N/A"}

❍ Unlock Time: ${profileInfo.unlockTime ?? "N/A"}

❍ Skin Color: ${profileInfo.skinColor ?? "N/A"}

❍ Star Marked: ${profileInfo.isMarkedStar ? "Yes" : "No"}

❍ Selected: ${profileInfo.isSelected ? "Yes" : "No"}

❍ Awakened: ${profileInfo.isSelectedAwaken ? "Yes" : "No"}

❍ Clothes IDs: ${
  Array.isArray(profileInfo.clothes)
    ? profileInfo.clothes.join(", ")
    : "N/A"
}

❍ Skill IDs: ${
  Array.isArray(profileInfo.equipedSkills)
    ? profileInfo.equipedSkills.join(", ")
    : "N/A"
}


━━━━━━━━━━━━━ SOCIAL INFO ━━━━━━━━━

❍ Gender: ${
  socialInfo.gender
    ? String(socialInfo.gender).replace("Gender_", "")
    : "N/A"
}

❍ Language: ${
  socialInfo.language
    ? String(socialInfo.language).replace("Language_", "")
    : "N/A"
}

❍ Signature: ${
  socialInfo.signature
    ? String(socialInfo.signature).replace(/\[.*?\]/g, "")
    : "N/A"
}

❍ Rank Show: ${socialInfo.rankShow ?? "N/A"}


━━━━━━━━━━━━━ CREDIT SCORE ━━━━━━━━━

❍ Score: ${creditScoreInfo.creditScore ?? "N/A"}

❍ State: ${
  creditScoreInfo.rewardState
    ? String(creditScoreInfo.rewardState).replace(
        "REWARD_STATE_",
        ""
      )
    : "N/A"
}

❍ End Time: ${
  creditScoreInfo.periodicSummaryEndTime ?? "N/A"
}


━━━━━━━━━━━━━ DIAMOND COST ━━━━━━━━━

❍ Diamond Cost: ${
  diamondCostRes.diamondCost ?? "N/A"
}


━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✨ ALL DATA AUTO-UPDATED FROM FREE FIRE SERVER ✨

━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Powered by

━━━━━━━━━━━━ 𝐁ᴏᴋᴋ𝐨𝐫 x69 ━━━━━━━━━

`;

      return message.reply({
        body: toQuizFont(replyText)
      });

    } catch (err) {

      console.error("FFInfo Error:", err);

      return message.reply(
        toQuizFont(
          "❌ Error while retrieving data, try again later."
        )
      );
    }
  }
};