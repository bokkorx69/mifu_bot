javascript
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const ADMIN_ID = "61592789681449";

module.exports = {
    config: {
        name: "noti",
        version: "2.0",
        author: "Bokkor x69",
        countDown: 5,
        role: 0,
        description: {
            en: "Send a notification to groups"
        },
        category: "admin",
        guide: {
            en: "{pn} <message>"
        }
    },

    onStart: async function ({ api, event, args, message }) {
        const { senderID, messageReply } = event;

        if (senderID !== ADMIN_ID) {
            return message.reply(
                "𝐎𝐧𝐥𝐲 𝐭𝐡𝐞 𝐚𝐝𝐦𝐢𝐧 𝐜𝐚𝐧 𝐮𝐬𝐞 𝐭𝐡𝐢𝐬 𝐜𝐨𝐦𝐦𝐚𝐧𝐝. 🎀"
            );
        }

        const text = args.join(" ").trim();

        let attachmentStreams = [];

        if (messageReply && messageReply.attachments) {
            const attachments = messageReply.attachments;

            for (const attachment of attachments) {
                if (attachment.type === "photo" ||
                    attachment.type === "video" ||
                    attachment.type === "audio") {
                    attachmentStreams.push(
                        await global.utils.getStreamFromURL(
                            attachment.url
                        )
                    );
                }
            }
        }

        if (!text && attachmentStreams.length === 0) {
            return message.reply(
                "𝐁𝐚𝐛𝐲, 𝐩𝐥𝐞𝐚𝐬𝐞 𝐞𝐧𝐭𝐞𝐫 𝐚 𝐦𝐞𝐬𝐬𝐚𝐠𝐞. 🎀"
            );
        }

        const broadcast = {
            body:
                "🎀 𝐍𝐨𝐭𝐢𝐟𝐢𝐜𝐚𝐭𝐢𝐨𝐧 𝐅𝐫𝐨𝐦 𝐀𝐝𝐦𝐢𝐧\n\n" +
                "👤 𝐀𝐝𝐦𝐢𝐧: @Bokkor x69\n\n" +
                (text || ""),
            mentions: [
                {
                    tag: "@Bokkor x69",
                    id: ADMIN_ID
                }
            ]
        };

        if (attachmentStreams.length > 0) {
            broadcast.attachment = attachmentStreams;
        }

        try {
            const threadList = await api.getThreadList(
                100,
                null,
                ["INBOX"]
            );

            const groups = threadList.filter(
                thread =>
                    thread.isGroup &&
                    thread.threadID !== event.threadID
            );

            let sent = 0;
            let failed = 0;

            for (const group of groups) {
                try {
                    await new Promise((resolve, reject) => {
                        api.sendMessage(
                            { ...broadcast },
                            group.threadID,
                            error => {
                                if (error) reject(error);
                                else resolve();
                            }
                        );
                    });

                    sent++;
                } catch (error) {
                    failed++;
                }
            }

            return message.reply(
                "🎀 𝐍𝐨𝐭𝐢𝐟𝐢𝐜𝐚𝐭𝐢𝐨𝐧 𝐒𝐞𝐧𝐭!\n\n" +
                "✅ 𝐒𝐮𝐜𝐜𝐞𝐬𝐬: " + sent + "\n" +
                "❌ 𝐅𝐚𝐢𝐥𝐞𝐝: " + failed
            );
        } catch (error) {
            console.error("Notification Error:", error);

            return message.reply(
                "𝐒𝐨𝐫𝐫𝐲 𝐛𝐚𝐛𝐲, 𝐧𝐨𝐭𝐢𝐟𝐢𝐜𝐚𝐭𝐢𝐨𝐧 𝐟𝐚𝐢𝐥𝐞𝐝. 💔"
            );
        }
    }
};

