"use strict";

const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");
const JimpModule = require("jimp");

const Jimp = JimpModule.Jimp || JimpModule.default || JimpModule;

const ACCESS_TOKEN =
  "6628568379|c1e620fa708a1d5696fb991c1bde5662";

const BG = "https://files.catbox.moe/pjfymn.png";
const W = 760;
const H = 506;
const SIZE = 90;

const CACHE_TIME = 5 * 60 * 1000;

const fontMap = {
  A:"𝗔",B:"𝗕",C:"𝗖",D:"𝗗",E:"𝗘",F:"𝗙",G:"𝗚",H:"𝗛",I:"𝗜",J:"𝗝",
  K:"𝗞",L:"𝗟",M:"𝗠",N:"𝗡",O:"𝗢",P:"𝗣",Q:"𝗤",R:"𝗥",S:"𝗦",T:"𝗧",
  U:"𝗨",V:"𝗩",W:"𝗪",X:"𝗫",Y:"𝗬",Z:"𝗭",
  a:"𝗮",b:"𝗯",c:"𝗰",d:"𝗱",e:"𝗲",f:"𝗳",g:"𝗴",h:"𝗵",i:"𝗶",j:"𝗷",
  k:"𝗸",l:"𝗹",m:"𝗺",n:"𝗻",o:"𝗼",p:"𝗽",q:"𝗾",r:"𝗿",s:"𝘀",t:"𝘁",
  u:"𝘂",v:"𝘃",w:"𝘄",x:"𝘅",y:"𝘆",z:"𝘇",
  0:"𝟬",1:"𝟭",2:"𝟮",3:"𝟯",4:"𝟰",
  5:"𝟱",6:"𝟲",7:"𝟳",8:"𝟴",9:"𝟵"
};

const font = t =>
  String(t ?? "").split("").map(x => fontMap[x] || x).join("");

const react = (api, id, emoji) => {
  try {
    api.setMessageReaction?.(emoji, id, () => {}, true);
  } catch {}
};

const uid = u =>
  String(u?.id || u?.userFbId || u?.userId || u?.uid || "");

const gender = g => {
  g = String(g || "").toUpperCase();
  if (["MALE","M","BOY","MAN"].includes(g)) return "MALE";
  if (["FEMALE","F","GIRL","WOMAN"].includes(g)) return "FEMALE";
  return "";
};

const avatarURL = id =>
  `https://graph.facebook.com/${id}/picture?height=1500&width=1500&access_token=${encodeURIComponent(ACCESS_TOKEN)}`;

async function buffer(url) {
  const res = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 20000,
    maxRedirects: 10,
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/151 Safari/537.36"
    }
  });

  return Buffer.from(res.data);
}

/* AUTO DELETE OLD CACHE */

async function cleanCache(dir) {
  try {
    await fs.ensureDir(dir);

    const files = await fs.readdir(dir);
    const now = Date.now();

    for (const name of files) {
      if (!name.startsWith("propose_")) continue;

      const file = path.join(dir, name);
      const stat = await fs.stat(file);

      if (now - stat.mtimeMs > CACHE_TIME) {
        await fs.remove(file);
      }
    }
  } catch (e) {
    console.error("[CACHE CLEAN]", e.message);
  }
}

async function getUser(api, threadID, id) {
  try {
    const info = await api.getThreadInfo?.(threadID);

    const user = info?.userInfo?.find(
      x => uid(x) === String(id)
    );

    if (user) return user;
  } catch {}

  try {
    const info = await api.getUserInfo?.(id);
    return info?.[id] || {};
  } catch {}

  return {};
}

async function avatar(img) {
  const w = img.bitmap.width;
  const h = img.bitmap.height;
  const s = Math.min(w, h);

  img.crop(
    Math.floor((w - s) / 2),
    Math.floor((h - s) / 2),
    s,
    s
  );

  img.resize(SIZE, SIZE);

  try {
    img.circle();
  } catch {}

  return img;
}

async function createImage(
  senderID,
  targetID,
  senderGender,
  targetGender,
  output
) {
  const cache = path.dirname(output);
  const bgPath = path.join(cache, "propose2_bg.png");

  if (!fs.existsSync(bgPath)) {
    await fs.writeFile(bgPath, await buffer(BG));
  }

  const [bg, sender, target] = await Promise.all([
    Jimp.read(bgPath),
    Jimp.read(await buffer(avatarURL(senderID))),
    Jimp.read(await buffer(avatarURL(targetID)))
  ]);

  await avatar(sender);
  await avatar(target);

  bg.resize(W, H);

  senderGender = gender(senderGender);
  targetGender = gender(targetGender);

  let girl, boy;

  if (
    senderGender === "MALE" &&
    targetGender === "FEMALE"
  ) {
    boy = sender;
    girl = target;
  } else if (
    senderGender === "FEMALE" &&
    targetGender === "MALE"
  ) {
    girl = sender;
    boy = target;
  } else if (senderGender === "MALE") {
    boy = sender;
    girl = target;
  } else if (targetGender === "MALE") {
    boy = target;
    girl = sender;
  } else if (targetGender === "FEMALE") {
    girl = target;
    boy = sender;
  } else if (senderGender === "FEMALE") {
    girl = sender;
    boy = target;
  } else {
    girl = sender;
    boy = target;
  }

  /* LEFT = GIRL */

  bg.composite(girl, 210, 65);

  /* RIGHT = BOY */

  bg.composite(boy, 458, 105);

  await bg.writeAsync(output);

  return output;
}

module.exports = {
  config: {
    name: "propose2",
    aliases: ["proposal", "propose"],
    version: "10.0",
    author: "Bokkor x69",
    countDown: 5,
    role: 0,
    category: "fun",
    shortDescription: font("Proposal image"),
    guide: {
      en: "{pn} @mention"
    }
  },

  onStart: async function({
    api,
    event,
    message
  }) {
    const {
      senderID,
      threadID,
      messageID
    } = event;

    let output;

    try {
      react(api, messageID, "⏳");

      const cache = path.join(__dirname, "cache");

      /* CLEAN OLD FILES */

      await cleanCache(cache);

      const mentions = Object.keys(
        event.mentions || {}
      );

      const targetID =
        mentions[0] ||
        event.messageReply?.senderID;

      if (
        !targetID ||
        String(targetID) === String(senderID)
      ) {
        react(api, messageID, "❌");

        return message.reply(
          font("Mention someone or reply to their message.")
        );
      }

      const [senderData, targetData] =
        await Promise.all([
          getUser(api, threadID, senderID),
          getUser(api, threadID, targetID)
        ]);

      const senderName =
        senderData?.name ||
        senderData?.fullName ||
        "User";

      const targetName =
        targetData?.name ||
        targetData?.fullName ||
        "Partner";

      await fs.ensureDir(cache);

      output = path.join(
        cache,
        `propose_${Date.now()}.png`
      );

      await createImage(
        senderID,
        targetID,
        senderData?.gender || senderData?.sex,
        targetData?.gender || targetData?.sex,
        output
      );

      const percent =
        Math.floor(Math.random() * 21) + 80;

      const body =
        `💌 ${font(senderName)} × ${font(targetName)}\n\n` +
        `❤️ ${font("Love Compatibility")}: ${font(percent)}%\n\n` +
        `「 ${font("Please be mine")} 😍❤️ 」`;

      const stream =
        fs.createReadStream(output);

      return message.reply(
        {
          body,
          attachment: stream
        },
        () => {
          react(api, messageID, "✅");

          /* DELETE CURRENT IMAGE */

          try {
            if (fs.existsSync(output)) {
              fs.removeSync(output);
            }
          } catch {}
        }
      );

    } catch (error) {
      console.error(
        "[PROPOSE2 ERROR]",
        error
      );

      react(api, messageID, "❌");

      try {
        if (output && fs.existsSync(output)) {
          fs.removeSync(output);
        }
      } catch {}

      return message.reply(
        font("Try again baby ❌")
      );
    }
  }
};