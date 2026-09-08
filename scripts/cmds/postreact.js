"use strict";

const axios = require("axios");

module.exports.config = {
  name: "postreact",
  aliases: ["postr", "pr"],
  version: "2.0.0",
  author: "Bokkor x69",
  countDown: 5,
  role: 0,
  shortDescription: "React to Facebook posts",
  category: "facebook"
};

const reactions = {
  "1": { name: "like", emoji: "👍", label: "Like" },
  "2": { name: "love", emoji: "❤️", label: "Love" },
  "3": { name: "haha", emoji: "😂", label: "Haha" },
  "4": { name: "wow", emoji: "😮", label: "Wow" },
  "5": { name: "sad", emoji: "😢", label: "Sad" },
  "6": { name: "angry", emoji: "😡", label: "Angry" },
  "7": { name: "heart", emoji: "💖", label: "Heart" },
  "8": { name: "unlike", emoji: "🚫", label: "Unlike" }
};

function extractPostID(text) {
  if (!text) return null;

  const patterns = [
    /\/posts\/(\d+)/i,
    /\/permalink\/(\d+)/i,
    /story_fbid=(\d+)/i,
    /fbid=(\d+)/i,
    /[?&]v=(\d+)/i,
    /\/videos\/(\d+)/i,
    /\/reel\/(\d+)/i,
    /\/photo(?:\.php)?\/?(\d+)/i
  ];

  for (const regex of patterns) {
    const match = text.match(regex);
    if (match && match[1]) return match[1];
  }

  // Direct numeric ID
  if (/^\d+$/.test(text.trim())) {
    return text.trim();
  }

  return null;
}

function cleanUrl(url) {
  return url
    .trim()
    .replace(/[<>]/g, "")
    .replace(/[)\]}>,.!]+$/g, "");
}

async function resolvePostID(api, url) {
  url = cleanUrl(url);

  // First try direct extraction
  let postID = extractPostID(url);
  if (postID) return postID;

  let html = "";

  // Use FCA logged-in session
  try {
    const data = await api.httpGet(url);

    if (typeof data === "string") {
      html = data;
    } else if (data) {
      html = JSON.stringify(data);
    }
  } catch (e) {
    console.log("[postreact] FCA httpGet failed:", e.message);
  }

  if (html) {
    postID = extractPostID(html);
    if (postID) return postID;

    // canonical / og:url
    const urls = [
      ...html.matchAll(
        /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/gi
      ),
      ...html.matchAll(
        /<meta[^>]+property=["']og:url["'][^>]+content=["']([^"']+)["']/gi
      )
    ];

    for (const match of urls) {
      const found = extractPostID(match[1]);
      if (found) return found;
    }
  }

  // Last fallback: normal browser-like request
  try {
    const response = await axios.get(url, {
      maxRedirects: 10,
      timeout: 20000,
      validateStatus: () => true,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
        "Accept":
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9"
      }
    });

    const finalUrl =
      response.request?.res?.responseUrl ||
      response.request?._redirectable?._currentUrl ||
      "";

    postID = extractPostID(finalUrl);
    if (postID) return postID;

    if (typeof response.data === "string") {
      postID = extractPostID(response.data);
      if (postID) return postID;

      const canonical =
        response.data.match(
          /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i
        ) ||
        response.data.match(
          /<meta[^>]+property=["']og:url["'][^>]+content=["']([^"']+)["']/i
        );

      if (canonical) {
        postID = extractPostID(canonical[1]);
        if (postID) return postID;
      }
    }
  } catch (e) {
    console.log("[postreact] Axios resolve failed:", e.message);
  }

  return null;
}

module.exports.onStart = async function ({ api, event, args, message }) {
  if (!args[0]) {
    return message.reply(
      "❌ Please provide a Facebook post URL.\n\n" +
      "Example:\n" +
      "!postreact https://www.facebook.com/share/p/XXXXXXXX/"
    );
  }

  const url = args.join(" ");

  message.reply(
    "⏳ Resolving Facebook post...\n" +
    "Please wait a moment..."
  ).then(async sent => {

    try {
      const postID = await resolvePostID(api, url);

      if (!postID) {
        return message.reply(
          "❌ Could not resolve this Facebook URL.\n\n" +
          "The link may require your logged-in Facebook session or " +
          "Facebook may not expose the original post ID."
        );
      }

      const menu =
        "╭──────────────╮\n" +
        "   𝐏𝐎𝐒𝐓 𝐑𝐄𝐀𝐂𝐓\n" +
        "╰──────────────╯\n\n" +
        "1️⃣ 👍 Like\n" +
        "2️⃣ ❤️ Love\n" +
        "3️⃣ 😂 Haha\n" +
        "4️⃣ 😮 Wow\n" +
        "5️⃣ 😢 Sad\n" +
        "6️⃣ 😡 Angry\n" +
        "7️⃣ 💖 Heart\n" +
        "8️⃣ 🚫 Unlike\n\n" +
        "Reply with a number or reaction name.\n" +
        "Example: `1` or `love`";

      const replyMsg = await message.reply(menu);

      global.GoatBot.onReply.set(replyMsg.messageID, {
        commandName: "postreact",
        author: event.senderID,
        postID: postID
      });

    } catch (err) {
      console.error("[postreact]", err);

      return message.reply(
        "❌ Failed to process the Facebook post.\n" +
        "Error: " + (err.message || "Unknown error")
      );
    }
  });
};

module.exports.onReply = async function ({ api, event, Reply, message }) {
  if (event.senderID !== Reply.author) return;

  const input = event.body.trim().toLowerCase();

  let reaction = reactions[input];

  if (!reaction) {
    const byName = Object.values(reactions).find(
      r => r.name === input
    );

    reaction = byName;
  }

  if (!reaction) {
    return message.reply(
      "❌ Invalid reaction.\n\n" +
      "Use `1-8` or:\n" +
      "like, love, haha, wow, sad, angry, heart, unlike"
    );
  }

  try {
    await api.setPostReaction(
      Reply.postID,
      reaction.name
    );

    return message.reply(
      `${reaction.emoji} ${reaction.label} reaction applied successfully!`
    );

  } catch (err) {
    console.error("[postreact reaction]", err);

    return message.reply(
      "❌ Failed to react to the post.\n\n" +
      (err.message || "Facebook rejected the reaction.")
    );
  }
};