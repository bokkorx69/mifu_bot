"use strict";

const axios = require("axios");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { randomUUID } = require("crypto");

/* =========================================================
   CONFIG
========================================================= */

const SEARCH_API =
    "https://api.nazrul.run.place/nazrul/ytSearch";

const VIDEO_API =
    "https://bokkor-yt-downlond.up.railway.app/api/video/stream";

const AUDIO_API =
    "https://core.apis-noob-x69.rf.gd/api/sing";

const API_KEY = "bokkor_x69";

/* =========================================================
   YOUTUBE URL CHECK
========================================================= */

function isYouTubeUrl(url) {
    return /^https?:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\//i.test(
        String(url || "").trim()
    );
}

/* =========================================================
   SEARCH YOUTUBE
========================================================= */

async function searchYouTube(query) {
    const { data } = await axios.get(SEARCH_API, {
        params: {
            query,
            limit: 5
        },

        headers: {
            "x-api-key": API_KEY
        },

        timeout: 15000
    });

    const results = data?.results;

    if (!Array.isArray(results) || !results.length) {
        throw new Error("No YouTube result found");
    }

    const video = results.find(item => {
        const url = String(item?.url || "");

        return (
            /youtube\.com/i.test(url) ||
            /youtu\.be/i.test(url)
        );
    });

    if (!video?.url) {
        throw new Error("YouTube video URL not found");
    }

    return video;
}

/* =========================================================
   STREAM API TO FILE
========================================================= */

async function streamToFile(url, file) {
    const response = await axios.get(url, {
        responseType: "stream",

        timeout: 300000,

        maxContentLength: Infinity,
        maxBodyLength: Infinity,

        validateStatus: () => true,

        headers: {
            "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/151.0.0.0 Safari/537.36",

            "Accept": "*/*"
        }
    });

    /* =====================================================
       HTTP ERROR
    ===================================================== */

    if (
        response.status < 200 ||
        response.status >= 300
    ) {
        let errorText = "";

        try {
            const chunks = [];

            for await (const chunk of response.data) {
                chunks.push(chunk);
            }

            errorText =
                Buffer.concat(chunks)
                    .toString()
                    .slice(0, 500);

        } catch (_) {}

        throw new Error(
            `API HTTP ${response.status}` +
            (
                errorText
                    ? `: ${errorText}`
                    : ""
            )
        );
    }

    /* =====================================================
       CONTENT TYPE CHECK
    ===================================================== */

    const contentType =
        String(
            response.headers["content-type"] || ""
        ).toLowerCase();

    if (
        contentType.includes("application/json") ||
        contentType.includes("text/html")
    ) {
        let errorText = "";

        try {
            const chunks = [];

            for await (const chunk of response.data) {
                chunks.push(chunk);
            }

            errorText =
                Buffer.concat(chunks)
                    .toString()
                    .slice(0, 500);

        } catch (_) {}

        throw new Error(
            `API returned ${contentType}` +
            (
                errorText
                    ? `: ${errorText}`
                    : ""
            )
        );
    }

    /* =====================================================
       WRITE FILE
    ===================================================== */

    const writer =
        fs.createWriteStream(file);

    await new Promise((resolve, reject) => {
        response.data.pipe(writer);

        response.data.once(
            "error",
            reject
        );

        writer.once(
            "error",
            reject
        );

        writer.once(
            "finish",
            resolve
        );
    });

    /* =====================================================
       CHECK FILE
    ===================================================== */

    if (!fs.existsSync(file)) {
        throw new Error(
            "Media file was not created"
        );
    }

    const size =
        fs.statSync(file).size;

    if (!size) {
        throw new Error(
            "Empty media stream"
        );
    }

    return size;
}

/* =========================================================
   DELETE CACHE
========================================================= */

function deleteCache(file) {
    if (!file) return;

    try {
        if (fs.existsSync(file)) {
            fs.unlinkSync(file);

            console.log(
                "[YT] Cache deleted:",
                path.basename(file)
            );
        }
    } catch (error) {
        console.error(
            "[YT] Cache delete error:",
            error.message
        );
    }
}

/* =========================================================
   COMMAND
========================================================= */

module.exports = {

    config: {

        name: "yt",

        version: "9.0",

        author: "Bokkor x69",

        role: 0,

        shortDescription: {
            en: "YouTube downloader"
        },

        longDescription: {
            en: "Download YouTube audio or video"
        },

        category: "media",

        guide: {
            en:
                "{pn} -a <song name>\n" +
                "{pn} -v <video name>"
        }
    },

    /* =====================================================
       ON START
    ===================================================== */

    onStart: async function ({
        api,
        event,
        message,
        args
    }) {

        let file = null;

        try {

            /* =================================================
               ARGUMENTS
            ================================================= */

            const mode =
                String(args[0] || "")
                    .toLowerCase();

            const query =
                args
                    .slice(1)
                    .join(" ")
                    .trim();

            /* =================================================
               HELP
            ================================================= */

            if (
                !["-a", "-v"].includes(mode) ||
                !query
            ) {
                return message.reply(
                    "𝐘𝐓 𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝𝐞𝐫\n\n" +
                    "𝐲𝐭 -𝐚 <𝐬𝐨𝐧𝐠 𝐧𝐚𝐦𝐞>\n" +
                    "𝐲𝐭 -𝐯 <𝐯𝐢𝐝𝐞𝐨 𝐧𝐚𝐦𝐞>"
                );
            }

            /* =================================================
               MODE
            ================================================= */

            const isAudio =
                mode === "-a";

            const start =
                Date.now();

            /* =================================================
               REACTION
            ================================================= */

            try {
                api.setMessageReaction(
                    "⏳",
                    event.messageID,
                    () => {},
                    true
                );
            } catch (_) {}

            /* =================================================
               SEARCH / DIRECT URL
            ================================================= */

            let video;

            if (isYouTubeUrl(query)) {

                video = {
                    url: query,
                    title: "YouTube Media"
                };

            } else {

                video =
                    await searchYouTube(query);
            }

            /* =================================================
               VIDEO URL
            ================================================= */

            const videoUrl =
                String(video?.url || "")
                    .trim();

            if (!isYouTubeUrl(videoUrl)) {
                throw new Error(
                    "Invalid YouTube URL"
                );
            }

            /* =================================================
               SELECT API
            ================================================= */

            const apiUrl =
                isAudio
                    ? AUDIO_API
                    : VIDEO_API;

            /* =================================================
               IMPORTANT
               
               API এখন encoded URL support করে।
               
               তাই AUDIO + VIDEO দুটোতেই
               encodeURIComponent() ব্যবহার করা হচ্ছে।
            ================================================= */

            const streamUrl =
                `${apiUrl}?url=${encodeURIComponent(videoUrl)}`;

            /* =================================================
               LOG
            ================================================= */

            console.log(
                "\n=============================="
            );

            console.log(
                "[YT] Query:",
                query
            );

            console.log(
                "[YT] Mode:",
                isAudio
                    ? "AUDIO"
                    : "VIDEO"
            );

            console.log(
                "[YT] URL:",
                videoUrl
            );

            console.log(
                "[YT] API:",
                apiUrl
            );

            console.log(
                "[YT] Request:",
                streamUrl
            );

            /* =================================================
               CACHE
            ================================================= */

            const extension =
                isAudio
                    ? ".mp3"
                    : ".mp4";

            file =
                path.join(
                    os.tmpdir(),
                    `yt-${randomUUID()}${extension}`
                );

            console.log(
                "[YT] Cache:",
                file
            );

            /* =================================================
               DOWNLOAD STREAM
            ================================================= */

            const size =
                await streamToFile(
                    streamUrl,
                    file
                );

            console.log(
                "[YT] Stream complete:",
                `${(
                    size /
                    1024 /
                    1024
                ).toFixed(2)} MB`
            );

            /* =================================================
               TIME
            ================================================= */

            const time =
                (
                    (Date.now() - start) /
                    1000
                ).toFixed(2);

            /* =================================================
               SUCCESS REACTION
            ================================================= */

            try {
                api.setMessageReaction(
                    "✅",
                    event.messageID,
                    () => {},
                    true
                );
            } catch (_) {}

            /* =================================================
               TITLE
            ================================================= */

            const title =
                video?.title ||
                "YouTube Media";

            /* =================================================
               MESSAGE
            ================================================= */

            const body =
                isAudio
                    ? "𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐒𝐨𝐧𝐠 𝐁𝐚𝐛𝐲 >𝟑 🎀"
                    : "𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐕𝐢𝐝𝐞𝐨 𝐁𝐚𝐛𝐲 >𝟑 🎀";

            /* =================================================
               SEND MEDIA
            ================================================= */

            await message.reply({

                body:
                    `${body}\n\n` +
                    `⚡ 𝐓𝐢𝐦𝐞: ${time}s\n`,

                attachment:
                    fs.createReadStream(file)
            });

            /* =================================================
               DELETE CACHE
            ================================================= */

            deleteCache(file);

            file = null;

            console.log(
                "[YT] Media sent successfully"
            );

        } catch (error) {

            /* =================================================
               ERROR LOG
            ================================================= */

            console.error(
                "[YT ERROR]",
                error?.message || error
            );

            /* =================================================
               ERROR REACTION
            ================================================= */

            try {
                api.setMessageReaction(
                    "❌",
                    event.messageID,
                    () => {},
                    true
                );
            } catch (_) {}

            /* =================================================
               ERROR MESSAGE
            ================================================= */

            let msg =
                error?.message ||
                "Unknown error";

            if (msg.length > 500) {
                msg =
                    msg.slice(0, 500) +
                    "...";
            }

            return message.reply(
                `❌ 𝐘𝐓 𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝 𝐅𝐚𝐢𝐥𝐞𝐝\n\n${msg}`
            );

        } finally {

            /* =================================================
               AUTO CLEANUP
            ================================================= */

            if (file) {
                deleteCache(file);
                file = null;
            }
        }
    }
};