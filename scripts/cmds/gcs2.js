"use strict";

const axios = require("axios");

module.exports = {
    config: {
        name: "gcimg",
        aliases: ["gcimage", "gcs"],
        version: "4.0",
        author: "♡︎ Bokkor x69 ♡︎",
        countDown: 5,
        role: 0,
        description: "𝗚𝗲𝘁 𝗚𝗿𝗼𝘂𝗽 𝗜𝗺𝗮𝗴𝗲",
        category: "𝗜𝗠𝗔𝗚𝗘",
        guide: {
            en: "{pn} --color [color] --bgcolor [color] --admincolor [color] --membercolor [color] --namecolor [color]"
        }
    },

    onStart: async function ({ api, args, event, message }) {
        let waitingMsg;

        try {
            /* =====================================================
               API CONFIG
            ===================================================== */

            const API_BASE =
                "https://core.apis-noob-x69.rf.gd";

            const API_KEY =
                "bokkor_x69";

            /* =====================================================
               DEFAULT COLORS
            ===================================================== */

            let color = "#ff4d8d";
            let bgColor = "";
            let adminColor = "#ffd84d";
            let memberColor = "#38d9ff";
            let nameColor = "#ffffff";

            /* =====================================================
               ARGUMENT PARSER
            ===================================================== */

            for (let i = 0; i < args.length; i++) {
                const arg = args[i];

                switch (arg) {
                    case "--color":
                        if (args[i + 1]) {
                            color = args[++i];
                        }
                        break;

                    case "--bgcolor":
                        if (args[i + 1]) {
                            bgColor = args[++i];
                        }
                        break;

                    case "--admincolor":
                        if (args[i + 1]) {
                            adminColor = args[++i];
                        }
                        break;

                    case "--membercolor":
                        if (args[i + 1]) {
                            memberColor = args[++i];
                        }
                        break;

                    case "--namecolor":
                        if (args[i + 1]) {
                            nameColor = args[++i];
                        }
                        break;
                }
            }

            /* =====================================================
               GET GROUP INFORMATION
            ===================================================== */

            const threadInfo =
                await api.getThreadInfo(event.threadID);

            if (!threadInfo) {
                throw new Error(
                    "Unable to get group information"
                );
            }

            const participantIDs =
                Array.isArray(threadInfo.participantIDs)
                    ? threadInfo.participantIDs
                    : [];

            const adminIDs =
                Array.isArray(threadInfo.adminIDs)
                    ? threadInfo.adminIDs
                        .map(admin => admin.id)
                        .filter(Boolean)
                    : [];

            /* =====================================================
               GET AVATAR URLS
            ===================================================== */

            const memberURLs =
                getAvatarUrls(participantIDs);

            const adminURLs =
                getAvatarUrls(adminIDs);

            /* =====================================================
               API REQUEST DATA
            ===================================================== */

            const requestData = {
                memberURLs,
                adminURLs,

                groupPhotoURL:
                    threadInfo.imageSrc || "",

                groupName:
                    threadInfo.threadName ||
                    "Group Chat",

                bgColor,
                adminColor,
                memberColor,
                color,
                nameColor
            };

            /* =====================================================
               WAITING MESSAGE
            ===================================================== */

            waitingMsg =
                await api.sendMessage(
                    "⏳ | 𝙿𝚕𝚎𝚊𝚜𝚎 𝚠𝚊𝚒𝚝...",
                    event.threadID
                );

            try {
                api.setMessageReaction(
                    "⏳",
                    event.messageID,
                    () => {},
                    true
                );
            } catch (_) {}

            /* =====================================================
               CALL GCS API
            ===================================================== */

            const response =
                await axios.post(
                    `${API_BASE}/api/gcs`,
                    requestData,
                    {
                        headers: {
                            "x-api-key": API_KEY,
                            "Content-Type":
                                "application/json"
                        },

                        timeout: 120000,

                        maxContentLength:
                            50 * 1024 * 1024,

                        maxBodyLength:
                            50 * 1024 * 1024
                    }
                );

            const data =
                response.data;

            /* =====================================================
               VALIDATE RESPONSE
            ===================================================== */

            if (
                !data ||
                data.status !== true ||
                !data.img
            ) {
                throw new Error(
                    data?.error ||
                    "API did not return an image"
                );
            }

            /* =====================================================
               REMOVE WAITING MESSAGE
            ===================================================== */

            if (waitingMsg?.messageID) {
                try {
                    await message.unsend(
                        waitingMsg.messageID
                    );
                } catch (_) {}
            }

            /* =====================================================
               SUCCESS REACTION
            ===================================================== */

            try {
                api.setMessageReaction(
                    "✅",
                    event.messageID,
                    () => {},
                    true
                );
            } catch (_) {}

            /* =====================================================
               DOWNLOAD IMAGE
            ===================================================== */

            let attachment;

            try {
                attachment =
                    await global.utils.getStreamFromURL(
                        data.img
                    );
            } catch (streamError) {

                console.log(
                    "[GCIMG STREAM ERROR]",
                    streamError.message
                );

                throw new Error(
                    "Unable to download generated image"
                );
            }

            /* =====================================================
               SEND RESULT
            ===================================================== */

            return message.reply({
                body:
                    "♡︎ 𝙷𝚎𝚛𝚎 𝚒𝚜 𝚢𝚘𝚞𝚛 𝚐𝚛𝚘𝚞𝚙 𝚒𝚖𝚊𝚐𝚎 ♡︎\n" +
                    `👑 𝙰𝚍𝚖𝚒𝚗𝚜: ${data.stats?.admins ?? adminIDs.length}\n` +
                    `👥 𝙼𝚎𝚖𝚋𝚎𝚛𝚜: ${data.stats?.members ?? participantIDs.length}`,

                attachment
            });

        } catch (error) {

            /* =====================================================
               REMOVE WAITING MESSAGE
            ===================================================== */

            if (waitingMsg?.messageID) {
                try {
                    await message.unsend(
                        waitingMsg.messageID
                    );
                } catch (_) {}
            }

            /* =====================================================
               ERROR REACTION
            ===================================================== */

            try {
                api.setMessageReaction(
                    "❌",
                    event.messageID,
                    () => {},
                    true
                );
            } catch (_) {}

            /* =====================================================
               ERROR LOG
            ===================================================== */

            console.log(
                "[GCIMG ERROR]",
                error?.response?.data ||
                error?.message ||
                error
            );

            /* =====================================================
               USER ERROR MESSAGE
            ===================================================== */

            let errorMessage =
                "❌ 𝚂𝚎𝚛𝚟𝚎𝚛 𝚒𝚜 𝚋𝚞𝚜𝚢 𝚋𝚊𝚋𝚢. 𝙿𝚕𝚎𝚊𝚜𝚎 𝚝𝚛𝚢 𝚊𝚐𝚊𝚒𝚗 𝚕𝚊𝚝𝚎𝚛.";

            const status =
                error?.response?.status;

            if (status === 401) {
                errorMessage =
                    "❌ 𝙰𝙿𝙸 𝚔𝚎𝚢 𝚒𝚜 𝚖𝚒𝚜𝚜𝚒𝚗𝚐.";
            }

            else if (status === 403) {
                errorMessage =
                    "❌ 𝙸𝚗𝚟𝚊𝚕𝚒𝚍 𝙰𝙿𝙸 𝚔𝚎𝚢.";
            }

            else if (status === 404) {
                errorMessage =
                    "❌ 𝙰𝙿𝙸 𝚎𝚗𝚍𝚙𝚘𝚒𝚗𝚝 𝚠𝚊𝚜 𝚗𝚘𝚝 𝚏𝚘𝚞𝚗𝚍.";
            }

            else if (status === 500) {
                errorMessage =
                    "❌ 𝙸𝚖𝚊𝚐𝚎 𝚐𝚎𝚗𝚎𝚛𝚊𝚝𝚒𝚘𝚗 𝚏𝚊𝚒𝚕𝚎𝚍.";
            }

            else if (
                error?.code === "ECONNABORTED" ||
                error?.code === "ETIMEDOUT"
            ) {
                errorMessage =
                    "⏳ 𝚂𝚎𝚛𝚟𝚎𝚛 𝚒𝚜 𝚝𝚊𝚔𝚒𝚗𝚐 𝚝𝚘𝚘 𝚕𝚘𝚗𝚐.";
            }

            return message.reply(
                errorMessage
            );
        }
    }
};


/* =========================================================
   FACEBOOK AVATAR URL GENERATOR
========================================================= */

function getAvatarUrls(userIDs) {

    const avatarURLs = [];

    const ACCESS_TOKEN =
        "6628568379|c1e620fa708a1d5696fb991c1bde5662";

    for (const userID of userIDs) {

        if (!userID) {
            continue;
        }

        const url =
            `https://graph.facebook.com/${userID}/picture` +
            `?height=1500` +
            `&width=1500` +
            `&access_token=${encodeURIComponent(
                ACCESS_TOKEN
            )}`;

        avatarURLs.push(url);
    }

    return avatarURLs;
}