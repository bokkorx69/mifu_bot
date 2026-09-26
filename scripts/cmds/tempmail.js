"use strict";

const axios = require("axios");

const API = "https://tempmail-api-rose.vercel.app";

const PROVIDERS = {
  g: "gmail.com",
  gmail: "gmail.com",
  o: "outlook.com",
  outlook: "outlook.com",
  h: "hotmail.com",
  hotmail: "hotmail.com",
  e: "high.edu.pl",
  edu: "high.edu.pl"
};

const sessions = new Map();

function threadID(event) {
  return String(event?.threadID || event?.senderID || "global");
}

function isEmail(text) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(
    String(text || "")
  );
}

function getMap(thread) {
  if (!sessions.has(thread)) {
    sessions.set(thread, new Map());
  }

  return sessions.get(thread);
}

function getSession(thread, email) {
  return sessions.get(thread)?.get(email);
}

function lastSession(thread) {
  const map = sessions.get(thread);

  if (!map?.size) return null;

  return [...map.values()]
    .sort((a, b) => b.createdAt - a.createdAt)[0];
}

function clean(text) {
  return String(text || "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

async function createMail(provider) {
  const url = provider
    ? `${API}/api/address?providers=${encodeURIComponent(provider)}`
    : `${API}/api/address`;

  for (let i = 0; i < 3; i++) {
    try {
      const { data } = await axios.get(url, {
        timeout: 15000
      });

      if (data?.email) {
        return data.email;
      }
    } catch {}

    await new Promise(r => setTimeout(r, 500));
  }

  throw new Error("Failed");
}

async function getInbox(email) {
  const { data } = await axios.get(
    `${API}/api/inbox?email=${encodeURIComponent(email)}`,
    {
      timeout: 15000
    }
  );

  return Array.isArray(data?.data)
    ? data.data
    : [];
}

async function showInbox(message, email) {
  try {
    const mails = await getInbox(email);

    if (!mails.length) {
      return message.reply(
        `📭 No mail\n📧 ${email}`
      );
    }

    let out = `📧 ${email}\n`;

    mails.slice(0, 5).forEach((m, i) => {
      const body = clean(
        m.body ||
        m.text ||
        m.content ||
        "No content"
      );

      out +=
        `\n${i + 1}. ${m.subject || "No subject"}\n` +
        `👤 ${m.from || "?"}\n` +
        `📝 ${body.slice(0, 500)}\n`;
    });

    return message.reply(out.trim());

  } catch {
    return message.reply(`❌ Inbox error`);
  }
}

function saveMail(thread, email, provider) {
  const map = getMap(thread);

  map.set(email, {
    email,
    provider:
      provider ||
      email.split("@")[1] ||
      "?",
    createdAt: Date.now()
  });
}

module.exports = {
  config: {
    name: "mail",
    aliases: ["tempmail", "tm"],
    version: "10.0",
    author: "Bokkor x69",
    countDown: 5,
    role: 0,

    shortDescription: "Temp mail",
    longDescription: "Create and check temporary emails.",
    category: "utility",

    guide:
      "{pn}\n" +
      "{pn} gmail\n" +
      "{pn} outlook\n" +
      "{pn} hotmail\n" +
      "{pn} edu\n" +
      "{pn} inbox\n" +
      "{pn} inbox <email>\n" +
      "{pn} info\n" +
      "{pn} info <email>\n" +
      "{pn} delete <email>"
  },

  onStart: async function ({
    event,
    message,
    args
  }) {
    const thread = threadID(event);

    const a = Array.isArray(args)
      ? args.map(x => String(x).trim())
      : [];

    const cmd = (a[0] || "").toLowerCase();
    const target = a[1] || "";

    /*
      mail
      mail gmail
      mail outlook
      mail hotmail
      mail edu
    */

    if (!cmd || PROVIDERS[cmd]) {
      try {
        const email = await createMail(
          PROVIDERS[cmd] || null
        );

        saveMail(
          thread,
          email,
          PROVIDERS[cmd] || email.split("@")[1]
        );

        return message.reply(email);

      } catch {
        return message.reply(`❌ Failed`);
      }
    }

    /*
      mail inbox
      mail inbox email@example.com
    */

    if (
      cmd === "inbox" ||
      cmd === "refresh" ||
      cmd === "check"
    ) {
      let email;

      if (isEmail(target)) {
        email = target;
      } else {
        const last = lastSession(thread);

        if (!last) {
          return message.reply(`📭 No active mail`);
        }

        email = last.email;
      }

      return showInbox(message, email);
    }

    /*
      mail info
      mail info email@example.com
    */

    if (
      cmd === "info" ||
      cmd === "status"
    ) {
      let session;

      if (isEmail(target)) {
        session =
          getSession(thread, target);

        if (!session) {
          session = {
            email: target,
            provider:
              target.split("@")[1] || "?"
          };
        }
      } else {
        session = lastSession(thread);

        if (!session) {
          return message.reply(`📭 No active mail`);
        }
      }

      return message.reply(
        `📧 ${session.email}\n` +
        `🌐 ${session.provider}`
      );
    }

    /*
      mail delete email@example.com
    */

    if (
      cmd === "delete" ||
      cmd === "del" ||
      cmd === "remove"
    ) {
      let email;

      if (isEmail(target)) {
        email = target;
      } else {
        const last = lastSession(thread);

        if (!last) {
          return message.reply(`📭 No active mail`);
        }

        email = last.email;
      }

      const map = sessions.get(thread);

      if (map?.has(email)) {
        map.delete(email);

        if (!map.size) {
          sessions.delete(thread);
        }

        return message.reply(`🗑️ Deleted`);
      }

      return message.reply(`📭 Mail not found`);
    }

    /*
      mail <email>
    */

    if (isEmail(cmd)) {
      return showInbox(message, cmd);
    }

    return message.reply(
      `❌ Use: mail | mail gmail | mail inbox`
    );
  }
};