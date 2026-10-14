const a = require("axios");
const f = require("fs");
const u = "http://65.109.80.126:20409/aryan/shortreact";

module.exports = {
  config: {
    name: "shortreact",
    version: "0.0.1",
    author: "ArYAN",
    role: 2,
    category: "Utility"
  },

  onChat: async function ({ message: m, event: e }) {
    const t = e.body?.toLowerCase();
    const g = e.threadID;
    try {
      const r = await a.get(`${u}?groupId=${g}&action=get`);
      const d = r.data?.data;
      if (d) {
        for (const emoji in d) {
          if (d[emoji].some(w => t.includes(w))) {
            m.reaction(emoji, e.messageID);
            break;
          }
        }
      }
    } catch {}
  },

  onStart: async function ({ message: m, args: g, event: e }) {
    const x = e.body.slice(e.body.indexOf(g[0])).trim();
    const s = x.indexOf(" - ");
    if (s === -1) return m.reply("❌ Format: shortreact 🦆 - bokkor");
    const j = x.substring(0, s).trim();
    const k = x.substring(s + 3).trim();
    const w = k.split(",").map(z => z.trim()).filter(z => z.length > 0);
    if (!j || w.length === 0) return m.reply("❌ Format: shortreact emoji - word1,word2,word3");

    const gId = e.threadID;
    try {
      const r = await a.get(`${u}?groupId=${gId}&action=add&emoji=${encodeURIComponent(j)}&words=${encodeURIComponent(w.join(","))}`);
      if (r.data.status) m.reply(`✅ Added React\n•${w.join(", ")} \n React •${j}`);
      else m.reply(`❌ Failed: ${r.data.message}`);
    } catch {
      m.reply("⚠️ API Error while adding reaction.");
    }
  }
};