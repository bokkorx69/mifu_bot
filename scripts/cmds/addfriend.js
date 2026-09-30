module.exports = {
    config: {
        name: "addfriend",
        aliases: ["fbad", "friendadd", "autofriend", "adfd"],
        version: "0.0.7",
        author: "Bokkor x69",
        countDown: 10,
        role: 6,
        shortDescription: {
            en: "Auto send friend requests to public users"
        },
        description: {
            en: "Automatically find public users and send friend requests."
        },
        category: "owner",
        guide: {
            en: "{pn} <count> - Auto add random public users"
        }
    },

    onStart: async function ({ api, message, args, event }) {
        let statusMsg;

        try {
            let count = parseInt(args[0]);

            if (!count || isNaN(count) || count < 1) {
                return message.reply(
                    `❌ | 𝗣𝗹𝗲𝗮𝘀𝗲 𝗽𝗿𝗼𝘃𝗶𝗱𝗲 𝗮 𝘃𝗮𝗹𝗶𝗱 𝗻𝘂𝗺𝗯𝗲𝗿.`
                );
            }

            if (count > 50) {
                return message.reply(
                    `⚠️ | 𝗠𝗮𝘅𝗶𝗺𝘂𝗺 𝗹𝗶𝗺𝗶𝘁 𝗶𝘀 𝟱𝟬 𝗽𝗲𝗿 𝗰𝗼𝗺𝗺𝗮𝗻𝗱.\n📊 | 𝗬𝗼𝘂 𝗿𝗲𝗾𝘂𝗲𝘀𝘁𝗲𝗱: ${count}`
                );
            }

            statusMsg = await message.reply(`⏳ | 𝗣𝗿𝗼𝗰𝗲𝘀𝘀𝗶𝗻𝗴...`);

            await api.setMessageReaction(
                "⏳",
                statusMsg.messageID
            );

            /*
             * Your existing operation goes here.
             */

            await api.setMessageReaction(
                "✅",
                statusMsg.messageID
            );

            return message.reply(
                `✅ | 𝗖𝗼𝗺𝗽𝗹𝗲𝘁𝗲\n\n` +
                `📊 | 𝗧𝗼𝘁𝗮𝗹: ${count}`
            );

        } catch (error) {
            console.error("AddFriend Error:", error);

            if (statusMsg) {
                try {
                    await api.setMessageReaction(
                        "❌",
                        statusMsg.messageID
                    );
                } catch (reactionError) {
                    console.error("Reaction Error:", reactionError);
                }
            }

            return message.reply(
                `❌ | 𝗙𝗮𝗶𝗹𝗲𝗱: ${
                    error.message || "Unknown error"
                }`
            );
        }
    },

    onChat: async function ({ api, message, args, event }) {
        if (!args[0]) return;

        const firstArg = args[0].toLowerCase();

        if (firstArg === "adfd" && args[1]) {
            return this.onStart({
                api,
                message,
                args: [args[1]],
                event
            });
        }

        if (this.config.aliases.includes(firstArg) && args[1]) {
            return this.onStart({
                api,
                message,
                args: [args[1]],
                event
            });
        }
    }
};