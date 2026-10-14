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
        name: "flux",
        version: "1.7",
        author: "Ay",
        countDown: 15,
        role: 0,
        description: {
            en: "Generate AI images using Flux Pro"
        },
        category: "image gen",
        guide: {
            en: "{pn} <prompt> --ratio <value>"
        }
    },

    onStart: async function ({ api, event, args, message }) {
        const fullArgs = args.join(" ").trim();

        if (!fullArgs) return;

        const ratioMatch = fullArgs.match(/--ratio\s+(\S+)/i);
        const ratio = ratioMatch ? ratioMatch[1] : "1:1";
        const prompt = fullArgs
            .replace(/--ratio\s+\S+/i, "")
            .trim();

        if (!prompt) return;

        const cacheDir = path.join(__dirname, "cache");
        const filePath = path.join(
            cacheDir,
            `flux_${Date.now()}.png`
        );

        try {
            if (!fs.existsSync(cacheDir)) {
                fs.mkdirSync(cacheDir, { recursive: true });
            }

            api.setMessageReaction(
                "⏳",
                event.messageID,
                () => {},
                true
            );

            const baseUrl = await baseApiUrl();

            const url =
                `${baseUrl}/api/fluxpro` +
                `?prompt=${encodeURIComponent(prompt)}` +
                `&ratio=${encodeURIComponent(ratio)}`;

            const response = await axios.get(url, {
                responseType: "arraybuffer",
                timeout: 120000
            });

            fs.writeFileSync(filePath, Buffer.from(response.data));

            api.setMessageReaction(
                "✅",
                event.messageID,
                () => {},
                true
            );

            return message.reply(
                {
                    body: "𝐇𝐞𝐫𝐞'𝐬 𝐲𝐨𝐮𝐫 𝐢𝐦𝐚𝐠𝐞 𝐛𝐚𝐛𝐲 >3 🎀",
                    attachment: fs.createReadStream(filePath)
                },
                () => {
                    if (fs.existsSync(filePath)) {
                        fs.unlinkSync(filePath);
                    }
                }
            );
        } catch (error) {
            console.error("Flux Error:", error.message);

            api.setMessageReaction(
                "❌",
                event.messageID,
                () => {},
                true
            );

            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }

            return;
        }
    }
};