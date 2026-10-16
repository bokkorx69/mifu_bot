const { getStreamsFromAttachment } = global.utils;

const ADMIN_ID = "61558455297317";

module.exports = {
    config: {
        name: "noti",
        aliases: ["notification", "notify", "broadcast"],
        version: "3.1.0",
        author: "Bokkor x69",
        countDown: 5,
        role: 0,
        description: {
            en: "Send notifications to available groups"
        },
        category: "admin",
        guide: {
            en: "{pn} <message>"
        },
        envConfig: {
            delayPerGroup: 1500
        }
    },

    onStart: async function ({
        api,
        event,
        args,
        message,
        threadsData
    }) {
        if (String(event.senderID) !== ADMIN_ID) {
            return message.reply(
                "𝐎𝐧𝐥𝐲 𝐁𝐨𝐤𝐤𝐨𝐫 𝐱𝟔𝟗 𝐜𝐚𝐧 𝐮𝐬𝐞 𝐭𝐡𝐢𝐬 𝐜𝐨𝐦𝐦𝐚𝐧𝐝. 🎀"
            );
        }

        const text = args.join(" ").trim();

        const attachments = [
            ...(event.attachments || []),
            ...(event.messageReply?.attachments || [])
        ].filter(item =>
            ["photo", "png", "animated_image", "video", "audio"]
                .includes(item.type)
        );

        if (!text && attachments.length === 0) {
            return message.reply(
                "𝐏𝐥𝐞𝐚𝐬𝐞 𝐞𝐧𝐭𝐞𝐫 𝐚 𝐦𝐞𝐬𝐬𝐚𝐠𝐞 𝐨𝐫 𝐫𝐞𝐩𝐥𝐲 𝐭𝐨 𝐚𝐧 𝐚𝐭𝐭𝐚𝐜𝐡𝐦𝐞𝐧𝐭. 🎀"
            );
        }

        try {
            if (!threadsData ||
                typeof threadsData.getAll !== "function") {
                throw new Error(
                    "threadsData.getAll() is not available."
                );
            }

            const allThreads = await threadsData.getAll();

            if (!Array.isArray(allThreads)) {
                throw new Error("Invalid thread database response.");
            }

            const botID = String(api.getCurrentUserID());

            const groups = allThreads.filter(thread =>
                thread &&
                thread.isGroup &&
                String(thread.threadID) !== String(event.threadID) &&
                Array.isArray(thread.members) &&
                thread.members.some(member =>
                    String(member.userID) === botID &&
                    member.inGroup !== false
                )
            );

            if (groups.length === 0) {
                return message.reply(
                    "𝐍𝐨 𝐚𝐯𝐚𝐢𝐥𝐚𝐛𝐥𝐞 𝐠𝐫𝐨𝐮𝐩𝐬 𝐰𝐞𝐫𝐞 𝐟𝐨𝐮𝐧𝐝. 💔"
                );
            }

            const delayPerGroup = 1500;

            const attachmentStreams = attachments.length
                ? await getStreamsFromAttachment(attachments)
                : [];

            const body =
                "𝐍𝐨𝐭𝐢𝐟𝐢𝐜𝐚𝐭𝐢𝐨𝐧 𝐅𝐫𝐨𝐦 𝐀𝐝𝐦𝐢𝐧 🎀\n\n" +
                "𝐀𝐝𝐦𝐢𝐧: Bokkor x69\n\n" +
                text;

            await message.reply(
                "📢 𝐒𝐭𝐚𝐫𝐭𝐢𝐧𝐠 𝐍𝐨𝐭𝐢𝐟𝐢𝐜𝐚𝐭𝐢𝐨𝐧...\n\n" +
                "👥 𝐆𝐫𝐨𝐮𝐩𝐬: " + groups.length
            );

            let success = 0;
            let failed = 0;
            const errors = [];

            for (const group of groups) {
                try {
                    const payload = {
                        body,
                        mentions: [
                            {
                                tag: "@Bokkor x69",
                                id: ADMIN_ID
                            }
                        ]
                    };

                    if (attachmentStreams.length > 0) {
                        payload.attachment = attachmentStreams;
                    }

                    await new Promise((resolve, reject) => {
                        api.sendMessage(
                            payload,
                            group.threadID,
                            error => {
                                if (error) {
                                    reject(error);
                                } else {
                                    resolve();
                                }
                            }
                        );
                    });

                    success++;
                } catch (error) {
                    failed++;

                    errors.push({
                        threadID: group.threadID,
                        name: group.threadName || "Unknown Group",
                        error:
                            error.errorDescription ||
                            error.message ||
                            String(error)
                    });

                    console.error(
                        "[NOTI] Failed:",
                        group.threadID,
                        error
                    );
                }

                await new Promise(resolve =>
                    setTimeout(resolve, delayPerGroup)
                );
            }

            console.log("[NOTI] Summary:", {
                total: groups.length,
                success,
                failed,
                errors
            });

            return message.reply(
                "🎀 𝐍𝐨𝐭𝐢𝐟𝐢𝐜𝐚𝐭𝐢𝐨𝐧 𝐂𝐨𝐦𝐩𝐥𝐞𝐭𝐞𝐝!\n\n" +
                "📊 𝐓𝐨𝐭𝐚𝐥 𝐆𝐫𝐨𝐮𝐩𝐬: " + groups.length + "\n" +
                "✅ 𝐒𝐮𝐜𝐜𝐞𝐬𝐬: " + success + "\n" +
                "❌ 𝐅𝐚𝐢𝐥𝐞𝐝: " + failed
            );
        } catch (error) {
            console.error("[NOTI] Fatal Error:", error);

            return message.reply(
                "𝐍𝐨𝐭𝐢𝐟𝐢𝐜𝐚𝐭𝐢𝐨𝐧 𝐅𝐚𝐢𝐥𝐞𝐝. 💔\n\n" +
                "𝐄𝐫𝐫𝐨𝐫: " +
                String(error.message || error).slice(0, 400)
            );
        }
    }
};