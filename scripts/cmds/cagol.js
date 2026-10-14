const axios = require("axios");

const baseApiUrl = async () => {
    const base = await axios.get(
        "https://raw.githubusercontent.com/mahmudx7/HINATA/main/baseApiUrl.json"
    );
    return base.data.mahmud;
};

module.exports = {
    config: {
        name: "chagol",
        aliases: ["cagol"],
        version: "3.7",
        author: "bokkor x69",
        countDown: 10,
        role: 0,
        description: {
            en: "Give someone a chagol effect"
        },
        category: "fun",
        guide: {
            en: "{pn} <@tag>\n{pn} <uid>\nReply to a message"
        }
    },

    langs: {
        en: {
            noTarget: "Please mention, reply to, or provide the UID of a target.",
            success: "Effect: Chagol\nTarget: %1",
            error: "API error: %1"
        }
    },

    onStart: async function ({ api, event, args, message, getLang }) {
        const { senderID, mentions, messageReply, messageID } = event;

        let targetID;

        if (messageReply) {
            targetID = messageReply.senderID;
        } else if (Object.keys(mentions || {}).length > 0) {
            targetID = Object.keys(mentions)[0];
        } else if (args[0] && /^\d+$/.test(args[0])) {
            targetID = args[0];
        } else {
            targetID = senderID;
        }

        if (!targetID) {
            return message.reply(getLang("noTarget"));
        }

        let targetName = "User";

        try {
            const userInfo = await api.getUserInfo(targetID);

            if (userInfo && userInfo[targetID]) {
                targetName =
                    userInfo[targetID].name ||
                    userInfo[targetID].firstName ||
                    "User";
            }
        } catch (error) {
            targetName = "User";
        }

        api.setMessageReaction("⏳", messageID, () => {}, true);

        try {
            const apiUrl = await baseApiUrl();
            const response = await axios.get(
                `${apiUrl}/api/fun?type=chagol&user=${targetID}`,
                { timeout: 30000 }
            );

            const stream = await global.utils.getStreamFromURL(
                response.config.url
            );

            api.setMessageReaction("🎀", messageID, () => {}, true);

            return message.reply({
                body: "",
                attachment: stream
            });
        } catch (error) {
            console.error("Chagol error:", error.message);
            return message.reply(getLang("error", error.message));
        }
    }
};