
const axios = require("axios");
const mongoose = require("mongoose");

const { Schema, model } = mongoose;

const vipSchema = new Schema({
  uid: { type: String, required: true },
  name: { type: String, default: "" },
  expiry: { type: Number, default: 0 }
});

const VIP = mongoose.models.VIP || model("VIP", vipSchema);

const API = "https://www.noobs-api.pro.bd/ff/info";

function toQuizFont(text) {
  const map = {
    A:"𝐀",B:"𝐁",C:"𝐂",D:"𝐃",E:"𝐄",F:"𝐅",G:"𝐆",H:"𝐇",I:"𝐈",J:"𝐉",K:"𝐊",L:"𝐋",M:"𝐌",
    N:"𝐍",O:"𝐎",P:"𝐏",Q:"𝐐",R:"𝐑",S:"𝐒",T:"𝐓",U:"𝐔",V:"𝐕",W:"𝐖",X:"𝐗",Y:"𝐘",Z:"𝐙",
    a:"𝐚",b:"𝐛",c:"𝐜",d:"𝐝",e:"𝐞",f:"𝐟",g:"𝐠",h:"𝐡",i:"𝐢",j:"𝐣",k:"𝐤",l:"𝐥",m:"𝐦",
    n:"𝐧",o:"𝐨",p:"𝐩",q:"𝐪",r:"𝐫",s:"𝐬",t:"𝐭",u:"𝐮",v:"𝐯",w:"𝐰",x:"𝐱",y:"𝐲",z:"𝐳",
    "0":"𝟎","1":"𝟏","2":"𝟐","3":"𝟑","4":"𝟒",
    "5":"𝟓","6":"𝟔","7":"𝟕","8":"𝟖","9":"𝟗"
  };

  return String(text).split("").map(c => map[c] || c).join("");
}

function val(value, fallback = "N/A") {
  return value !== undefined && value !== null && value !== ""
    ? value
    : fallback;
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
    try {
      const activeVIP = await VIP.findOne({
        uid: senderID,
        expiry: { $gt: Date.now() }
      });

      if (!activeVIP) {
        await message.reply(
          toQuizFont("❌ This command is only for VIP users! Type '/vip buy' to get VIP.")
        );

        if (api?.setMessageReaction) {
          api.setMessageReaction("❌", messageID, () => {}, true);
        }

        return;
      }

    } catch (err) {
      console.error("VIP Database Error:", err);

      return message.reply(
        toQuizFont("❌ Database error. Please try again later.")
      );
    }

    // Validate UID
    if (!args[0]) {
      return message.reply(
        toQuizFont("⚠️ Usage: ffinfo <uid>")
      );
    }

    const uid = args[0];

    if (!/^\d{5,15}$/.test(uid)) {
      return message.reply(
        toQuizFont("⚠️ Invalid Free Fire UID.")
      );
    }

    let waiting;

    try {

      // Waiting Message
      waiting = await message.reply(
        toQuizFont("💫 Gathering Free Fire player data...")
      );

      // Fetch API
      const res = await axios.get(API, {
        params: { uid },
        timeout: 20000,
        headers: {
          Accept: "application/json"
        }
      });

      const data = res.data;

      if (!data || data.status !== true || !data.player) {
        if (waiting?.messageID) {
          await message.unsend(waiting.messageID).catch(() => {});
        }

        return message.reply(
          toQuizFont("❌ Player not found or API error.")
        );
      }

      // Player Data
      const player = data.player || {};
      const ranks = data.ranks || {};

      const br = ranks.br || {};
      const cs = ranks.cs || {};

      const raw = data.raw || {};

      const basic = raw.basicInfo || {};
      const clan = raw.clanBasicInfo || {};
      const petRaw = raw.petInfo || {};
      const profile = raw.profileInfo || {};
      const socialRaw = raw.socialInfo || {};
      const creditRaw = raw.creditScoreInfo || {};
      const diamondRaw = raw.diamondCostRes || {};

      const guild = data.guild || {};
      const pet = data.pet || {};
      const social = data.social || {};
      const credit = data.creditScore || {};
      const diamonds = data.diamonds || {};

      const clothes = player.clothes || profile.clothes || [];
      const skills = player.equippedSkills || profile.equipedSkills || [];

      // Build Reply
      const replyText = `

━━━━━━━━━━ FREE FIRE PLAYER INFO ━━━━━━━━━━

❍ Name: ${val(player.nickname, basic.nickname)}

❍ UID: ${val(player.uid, uid)}

❍ Region: ${val(player.regionName, player.region)}

❍ Region Flag: ${val(player.regionFlag)}

❍ Level: ${val(player.level, basic.level)}

❍ Likes: ${val(player.likes, basic.liked)}

❍ Account Type: ${val(player.accountType, basic.accountType)}

❍ Experience: ${val(player.exp, basic.exp)}

❍ Season ID: ${val(player.seasonId, basic.seasonId)}

❍ Badge ID: ${val(player.badgeId, basic.badgeId)}

❍ Avatar ID: ${val(player.avatarId, profile.avatarId)}

❍ Banner ID: ${val(player.bannerId)}

❍ Created At: ${val(player.createdAt)}

❍ Last Login: ${val(player.lastLoginAt)}


━━━━━━━━━━━━━━ RANK INFO ━━━━━━━━━━━━━━

❍ BR Rank: ${val(br.current, basic.rank)}

❍ BR Rank Code: ${val(br.currentCode)}

❍ BR Max Rank: ${val(br.max, basic.maxRank)}

❍ BR Points: ${val(br.points, basic.rankingPoints)}

❍ CS Rank: ${val(cs.current, basic.csRank)}

❍ CS Rank Code: ${val(cs.currentCode)}

❍ CS Max Rank: ${val(cs.max, basic.csMaxRank)}

❍ CS Points: ${val(cs.points, basic.csRankingPoints)}

❍ Prime Season Progress: ${val(ranks.primeSeasonProgress, basic.primeSeasonProgress)}


━━━━━━━━━━━━━━ GUILD INFO ━━━━━━━━━━━━━━

❍ Guild Name: ${val(guild.name, clan.clanName)}

❍ Guild ID: ${val(guild.id, clan.clanId)}

❍ Guild Level: ${val(guild.level, clan.clanLevel)}

❍ Members: ${val(guild.members, clan.memberNum)}

❍ Capacity: ${val(guild.capacity, clan.capacity)}

❍ Captain ID: ${val(guild.captainId, clan.captainId)}


━━━━━━━━━━━━━━ PET INFO ━━━━━━━━━━━━━━

❍ Pet Name: ${val(pet.name, petRaw.name)}

❍ Pet ID: ${val(pet.id, petRaw.id)}

❍ Pet Level: ${val(pet.level, petRaw.level)}

❍ Pet Experience: ${val(pet.exp, petRaw.exp)}

❍ Pet Skill ID: ${val(pet.selectedSkillId, petRaw.selectedSkillId)}


━━━━━━━━━━━━━━ PROFILE INFO ━━━━━━━━━━━━━━

❍ Avatar ID: ${val(player.avatarId, profile.avatarId)}

❍ Clothes IDs: ${Array.isArray(clothes) ? clothes.join(", ") || "None" : "N/A"}

❍ Equipped Skills: ${Array.isArray(skills) ? skills.join(", ") || "None" : "N/A"}


━━━━━━━━━━━━━━ SOCIAL INFO ━━━━━━━━━━━━━━

❍ Gender: ${val(social.gender, socialRaw.gender)}

❍ Language: ${val(social.language, socialRaw.language)}

❍ Signature: ${val(social.signature, socialRaw.signature)}

❍ Rank Show: ${val(social.rankShow, socialRaw.rankShow)}


━━━━━━━━━━━━━━ CREDIT SCORE ━━━━━━━━━━━━━━

❍ Score: ${val(credit.score, credit.creditScore ?? creditRaw.creditScore)}

❍ State: ${val(credit.state, credit.rewardState ?? creditRaw.rewardState)}


━━━━━━━━━━━━━━ DIAMOND INFO ━━━━━━━━━━━━━━

❍ Estimated Diamond Cost: ${val(diamonds.estimatedCost, diamondRaw.diamondCost)}


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✨ ALL DATA AUTO-UPDATED ✨

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Powered by

━━━━━━━━━━━━ 𝐁ᴏᴋᴋ𝐨𝐫 x69 ━━━━━━━━━

`;

      // Outfit Image
      const outfitURL = data.media?.outfitImageUrl;

      // Remove waiting message
      if (waiting?.messageID) {
        await message.unsend(waiting.messageID).catch(() => {});
      }

      // Send Image + Info
      if (outfitURL) {
        try {
          const img = await axios.get(outfitURL, {
            responseType: "stream",
            timeout: 15000
          });

          return message.reply({
            body: toQuizFont(replyText),
            attachment: img.data
          });

        } catch (imgError) {
          console.error("FF Image Error:", imgError.message);
        }
      }

      // Fallback Text
      return message.reply({
        body: toQuizFont(replyText)
      });

    } catch (err) {

      console.error("FFInfo Error:", err.response?.data || err.message);

      if (waiting?.messageID) {
        await message.unsend(waiting.messageID).catch(() => {});
      }

      return message.reply(
        toQuizFont(
          err.code === "ECONNABORTED"
            ? "❌ API Timeout. Please try again."
            : "❌ Error while retrieving player data. Try again later."
        )
      );
    }
  }
};
