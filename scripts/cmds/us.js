
"use strict";

const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");
const JimpModule = require("jimp");

const Jimp = JimpModule.Jimp || JimpModule.default || JimpModule;

const ACCESS_TOKEN = "6628568379|c1e620fa708a1d5696fb991c1bde5662";

const CACHE_DIR = path.join(__dirname, "cache");
const BG_PATH = path.join(CACHE_DIR, "us.jpg");

const W = 466;
const H = 659;
const CACHE_TIME = 60 * 1000;

const uid = u =>
    String(u?.id || u?.userFbId || u?.userId || u?.uid || "");

const avatarURL = id =>
    `https://graph.facebook.com/${id}/picture?width=1500&height=1500&access_token=${encodeURIComponent(ACCESS_TOKEN)}`;

async function buffer(url) {
    const res = await axios.get(url, {
        responseType: "arraybuffer",
        timeout: 30000,
        maxRedirects: 10,
        headers: {
            "User-Agent": "Mozilla/5.0"
        }
    });

    return Buffer.from(res.data);
}

async function getUser(api, threadID, id) {
    try {
        const info = await api.getThreadInfo(threadID);

        const user = info?.userInfo?.find(
            x => uid(x) === String(id)
        );

        if (user) return user;
    } catch (e) {
        console.error("[USER INFO]", e.message);
    }

    try {
        const info = await api.getUserInfo(id);
        return info?.[id] || {};
    } catch (e) {
        console.error("[USER INFO]", e.message);
    }

    return {};
}

async function getAvatar(id) {
    return await Jimp.read(await buffer(avatarURL(id)));
}

async function createImage(one, two) {
    if (!fs.existsSync(BG_PATH)) {
        throw new Error("Background cache not found!");
    }

    const [img, avone, avtwo] = await Promise.all([
        Jimp.read(BG_PATH),
        getAvatar(one),
        getAvatar(two)
    ]);

    avone.circle();
    avtwo.circle();

    img.resize(W, H);

    img.composite(
        avone.resize(110, 110),
        150,
        76
    );

    img.composite(
        avtwo.resize(100, 100),
        245,
        305
    );

    await fs.ensureDir(CACHE_DIR);

    const output = path.join(
        CACHE_DIR,
        `us_${Date.now()}_${Math.random().toString(36).slice(2)}.png`
    );

    await img.writeAsync(output);

    return output;
}

async function cleanCache() {
    try {
        await fs.ensureDir(CACHE_DIR);

        const files = await fs.readdir(CACHE_DIR);

        for (const file of files) {
            if (!file.startsWith("us_") || !file.endsWith(".png")) {
                continue;
            }

            const filePath = path.join(CACHE_DIR, file);
            const stat = await fs.stat(filePath);

            if (Date.now() - stat.mtimeMs > CACHE_TIME) {
                await fs.remove(filePath);
            }
        }
    } catch (e) {
        console.error("[CACHE CLEAN]", e.message);
    }
}

module.exports = {
    config: {
        name: "us",
        aliases: ["us"],
        version: "2.0",
        author: "Bokkor x69",
        countDown: 5,
        role: 0,
        shortDescription: "We together",
        longDescription: "Create a couple image",
        category: "FUN",
        guide: {
            en: "{pn} [@tag or reply a message]"
        }
    },

    onStart: async function ({ api, message, event }) {
        const {
            senderID,
            threadID,
            messageID
        } = event;

        let output;

        try {
            await cleanCache();

            const mentions = Object.keys(event.mentions || {});

            const targetID =
                mentions[0] ||
                event.messageReply?.senderID;

            if (!targetID) {
                return message.reply(
                    "Please mention someone or reply to a user message."
                );
            }

            const [senderData, targetData] = await Promise.all([
                getUser(api, threadID, senderID),
                getUser(api, threadID, targetID)
            ]);

            // Get both profile pictures
            output = await createImage(
                senderID,
                targetID
            );

            await new Promise((resolve, reject) => {
                message.reply({
                    body: "Just You And Me<3",
                    attachment: fs.createReadStream(output)
                }, (err) => {
                    if (err) reject(err);
                    else resolve();
                });
            });

        } catch (error) {
            console.error("[US ERROR]", error);

            return message.reply(
                `Error generating image: ${error.message}`
            );
        } finally {
            if (output) {
                setTimeout(async () => {
                    try {
                        await fs.remove(output);
                    } catch (e) {
                        console.error("[US CACHE]", e.message);
                    }
                }, CACHE_TIME);
            }
        }
    }
};
