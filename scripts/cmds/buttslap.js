const axios = require("axios");
const fs = require("fs");
const path = require("path");

const baseApiUrl = async () => {
    const base = await axios.get(
        "https://raw.githubusercontent.com/mahmudx7/HINATA/main/baseApiUrl.json"
    );
    return base.data.mahmud;
};

module.exports = {
    config: {
        name: "buttslap",
        version: "2.7",
        author: "bokkor x69",
        countDown: 10,
        role: 0,
        description: {
            en: "Give someone a buttslap effect"
        },
        category: "fun",
        guide: {
            en: "{pn} <@tag>\n{pn} <uid>\nReply to a message"
        }
    },

    langs: {
        en: {
            noTarget: "Please mention, reply to, or provide the UID of a target.",
            success: "Effect: Buttslap\nTarget: %1",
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

        const cacheDir = path.join(__dirname, "cache");
        const filePath = path.join(
            cacheDir,
            `buttslap_${targetID}_${Date.now()}.png`
        );

        try {
            if (!fs.existsSync(cacheDir)) {
                fs.mkdirSync(cacheDir, { recursive: true });
            }

            const apiUrl = await baseApiUrl();

            const response = await axios.get(
                `${apiUrl}/api/fun?type=buttslap&user=${senderID}&user2=${targetID}`,
                {
                    responseType: "arraybuffer",
                    timeout: 30000
                }
            );

            fs.writeFileSync(filePath, Buffer.from(response.data));

            api.setMessageReaction("🎀", messageID, () => {}, true);

            return message.reply(
                {
                    body: "",
                    attachment: fs.createReadStream(filePath)
                },
                () => {
                    if (fs.existsSync(filePath)) {
                        fs.unlinkSync(filePath);
                    }
                }
            );
        } catch (error) {
            console.error("Buttslap error:", error.message);

            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }

            return message.reply(getLang("error", error.message));
        }
    }
};