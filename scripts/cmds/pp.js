
"use strict";

const axios = require("axios");

module.exports = {
  config: {
    name: "pp",
    aliases: ["profilepic", "profilepicture", "profile", "avatar"],
    version: "2.0.0",
    author: "Bokkor x69",
    countDown: 5,
    role: 0,
    shortDescription: "Get Facebook profile picture",
    longDescription: "Get profile picture using mention, reply, UID or Facebook link",
    category: "image",
    guide: {
      en: "{pn} | {pn} @mention | {pn} UID | {pn} Facebook link"
    }
  },

  onStart: async function ({ event, message, usersData, args }) {
    try {
      let uid = null;

      // 1. Reply
      if (event.type === "message_reply" && event.messageReply?.senderID) {
        uid = event.messageReply.senderID;
      }

      // 2. Mention
      else if (Object.keys(event.mentions || {}).length > 0) {
        uid = Object.keys(event.mentions)[0];
      }

      // 3. UID or Facebook link
      else if (args.length > 0) {
        const input = args.join(" ").trim();

        // Direct UID
        if (/^\d{5,30}$/.test(input)) {
          uid = input;
        }

        // Facebook profile URL
        else {
          const match = input.match(
            /(?:facebook\.com|fb\.com|m\.facebook\.com|www\.facebook\.com)\/(?:profile\.php\?id=)?([^/?&]+)(?:.*)?/i
          );

          if (match) {
            const profile = match[1];

            // Numeric ID from profile URL
            if (/^\d{5,30}$/.test(profile)) {
              uid = profile;
            } else {
              try {
                const user = await usersData.get(profile);
                if (user?.userID) uid = user.userID;
                else if (user?.id) uid = user.id;
              } catch (_) {}
            }
          }

          // Messenger c.us link
          if (!uid) {
            const messengerMatch = input.match(/c\.us\/(\d{5,30})/i);
            if (messengerMatch) uid = messengerMatch[1];
          }
        }
      }

      // 4. Own profile
      if (!uid) {
        uid = event.senderID;
      }

      // 5. Get avatar
      let avatar = await usersData.getAvatarUrl(uid);

      if (!avatar) {
        return message.reply("❌ Profile picture not found.");
      }

      // 6. Send image
      const stream = await global.utils.getStreamFromURL(avatar);

      return message.reply({
        body: "",
        attachment: stream
      });

    } catch (error) {
      console.error("PP Command Error:", error);
      return message.reply("❌ Unable to get profile picture. Please try again.");
    }
  }
};
