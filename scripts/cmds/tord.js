"use strict";

const axios = require("axios");

const API = "https://core.apis-noob-x69.rf.gd/api/tord";
const AUTHOR = "♡︎ Bokkor x69 ♡︎";
const ADMIN = "61558455297317";

const bold = s => {
  const a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const b = "𝐀𝐁𝐂𝐃𝐄𝐅𝐆𝐇𝐈𝐉𝐊𝐋𝐌𝐍𝐎𝐏𝐐𝐑𝐒𝐓𝐔𝐕𝐖𝐗𝐘𝐙𝐚𝐛𝐜𝐝𝐞𝐟𝐠𝐡𝐢𝐣𝐤𝐥𝐦𝐧𝐨𝐩𝐪𝐫𝐬𝐭𝐮𝐯𝐰𝐱𝐲𝐳𝟎𝟏𝟐𝟑𝟒𝟓𝟔𝟕𝟖𝟗";
  return String(s).split("").map(x => {
    const i = a.indexOf(x);
    return i >= 0 ? b[i] : x;
  }).join("");
};

const get = async (url, params = {}) =>
  (await axios.get(url, {
    params,
    timeout: 15000
  })).data;

module.exports = {
  config: {
    name: "tord",
    aliases: ["truth", "dare"],
    version: "2.1",
    author: "Bokkor x69",
    countDown: 2,
    role: 0,
    description: "Truth or Dare",
    category: "game"
  },

  onStart: async function ({ message, args, event }) {
    const senderID = event.senderID;
    const cmd = (args[0] || "").toLowerCase();

    try {

      // ADD
      if (cmd === "add") {
        const type = (args[1] || "").toLowerCase();
        const question = args.slice(2).join(" ").trim();

        if (!["t", "d"].includes(type) || !question)
          return message.reply(
            bold("❌ Usage: tord add t/d <question>")
          );

        const d = await get(`${API}/add/${type}`, {
          [type]: question,
          senderID
        });

        return message.reply(
          bold(d.status ? `✅ ${d.message}` : `❌ ${d.message}`)
        );
      }

      // REMOVE
      if (["rmv", "remove", "delete"].includes(cmd)) {
        if (String(senderID) !== ADMIN)
          return message.reply(bold("❌ Admin only."));

        const type = (args[1] || "").toLowerCase();
        const question = args.slice(2).join(" ").trim();

        if (!["t", "d"].includes(type) || !question)
          return message.reply(
            bold("❌ Usage: tord rmv t/d <question>")
          );

        const d = await get(`${API}/rmv/${type}`, {
          [type]: question,
          senderID
        });

        return message.reply(
          bold(d.status ? `✅ ${d.message}` : `❌ ${d.message}`)
        );
      }

      // COUNT
      if (cmd === "count") {
        const type = (args[1] || "").toLowerCase();

        if (!["t", "d"].includes(type))
          return message.reply(
            bold("❌ Usage: tord count t/d")
          );

        const d = await get(`${API}/count/${type}`);

        return message.reply(
          bold(
            `📊 ${d.typeName} Questions: ${d.count}\n\n` +
            `${AUTHOR}`
          )
        );
      }

      // LIST
      if (cmd === "list") {
        const type = (args[1] || "").toLowerCase();
        const page = args[2] || 1;

        if (!["t", "d"].includes(type))
          return message.reply(
            bold("❌ Usage: tord list t/d [page]")
          );

        const d = await get(`${API}/list/${type}`, {
          page,
          limit: 20
        });

        if (!d.status)
          return message.reply(bold(`❌ ${d.message}`));

        const questions = d.questions
          .map((q, i) => `${i + 1}. ${q.question}`)
          .join("\n");

        return message.reply(
          bold(
            `📋 ${d.typeName} Questions\n\n` +
            `${questions || "No questions found."}\n\n` +
            `Page: ${d.pagination.page}/${d.pagination.totalPages}`
          )
        );
      }

      // SEARCH
      if (cmd === "search") {
        const type = (args[1] || "").toLowerCase();
        const q = args.slice(2).join(" ").trim();

        if (!["t", "d"].includes(type) || !q)
          return message.reply(
            bold("❌ Usage: tord search t/d <text>")
          );

        const d = await get(`${API}/search/${type}`, { q });

        if (!d.status)
          return message.reply(bold(`❌ ${d.message}`));

        const questions = d.questions
          .map((x, i) => `${i + 1}. ${x.question}`)
          .join("\n");

        return message.reply(
          bold(
            `🔎 ${d.type === "t" ? "Truth" : "Dare"} Search\n\n` +
            `${questions || "No result found."}`
          )
        );
      }

      // STATS
      if (cmd === "stats") {
        const d = await get(`${API}/stats`);

        return message.reply(
          bold(
            `📊 TORD Stats\n\n` +
            `Truth: ${d.stats.truth}\n` +
            `Dare: ${d.stats.dare}\n` +
            `Total: ${d.stats.total}\n\n` +
            `${AUTHOR}`
          )
        );
      }

      // HELP
      if (["help", "menu"].includes(cmd)) {
        return message.reply(
          bold(
            `🎯 Truth Or Dare\n\n` +
            `tord t → Truth Question\n` +
            `tord d → Dare Question\n\n` +
            `tord add t/d <question>\n` +
            `tord rmv t/d <question>\n` +
            `tord count t/d\n` +
            `tord list t/d [page]\n` +
            `tord search t/d <text>\n` +
            `tord stats`
          )
        );
      }

      // TRUTH / DARE
      if (!["t", "d"].includes(cmd))
        return message.reply(
          bold(
            `🎯 Truth Or Dare\n\n` +
            `𝐭 → Truth Question\n` +
            `𝐝 → Dare Question\n\n` +
            `Example: tord t\n` +
            `Example: tord d`
          )
        );

      const d = await get(`${API}/${cmd}`);

      if (!d.status)
        return message.reply(
          bold(`❌ ${d.message}`)
        );

      const title =
        cmd === "t"
          ? "𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐓𝐫𝐮𝐭𝐡 𝐐𝐮𝐞𝐬𝐭𝐢𝐨𝐧 >𝟑 🎀"
          : "𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐃𝐚𝐫𝐞 𝐐𝐮𝐞𝐬𝐭𝐢𝐨𝐧 >𝟑 🎀";

      return message.reply(
        bold(
          `${title}\n\n` +
          `❯ ${d.question}\n\n` +
          `${AUTHOR}`
        )
      );

    } catch (e) {
      console.error("[TORD]", e.message);

      return message.reply(
        bold("❌ API error, try again later.")
      );
    }
  }
};