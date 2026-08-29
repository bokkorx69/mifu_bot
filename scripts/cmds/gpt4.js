"use strict";

const axios = require("axios");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { randomUUID } = require("crypto");

/* =========================================================
   CONFIG
========================================================= */

const API_BASE =
    "https://workspaceapi-server-production-bb05.up.railway.app";

const API_KEY = "Gptxy";

const GPT_URL = `${API_BASE}/gpt`;
const STATUS_URL = `${API_BASE}/status`;
const CLEAR_URL = `${API_BASE}/clear`;
const DEBUG_URL = `${API_BASE}/debug`;
const FILE_URL = `${API_BASE}/files`;

const GPT_TIMEOUT = 90000;
const FILE_TIMEOUT = 60000;
const DEBUG_TIMEOUT = 60000;
const CLEAR_TIMEOUT = 30000;

const conversations = new Map();

/* =========================================================
   BASIC
========================================================= */

function getThreadID(event) {
    return String(event?.threadID || "");
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function cleanup(file) {
    if (!file) return;

    try {
        fs.rmSync(file, { force: true });
    } catch {}
}

/* =========================================================
   REACTION
========================================================= */

async function react(api, event, emoji) {
    try {
        if (
            api &&
            typeof api.setMessageReaction === "function" &&
            event?.messageID
        ) {
            await Promise.race([
                api.setMessageReaction(
                    emoji,
                    event.messageID,
                    () => {},
                    true
                ),
                sleep(5000)
            ]);
        }
    } catch {}
}

/* =========================================================
   REPLY MESSAGE
========================================================= */

function getReplyMessage(event) {
    return (
        event?.messageReply ||
        event?.repliedToMessage ||
        event?.replied_to_message ||
        event?.replyToMessage ||
        event?.reply_to_message ||
        null
    );
}

function getReplyText(event) {
    const reply = getReplyMessage(event);

    if (!reply) return "";

    if (typeof reply === "string") {
        return reply.trim();
    }

    return String(
        reply.body ||
        reply.text ||
        (
            typeof reply.message === "string"
                ? reply.message
                : ""
        ) ||
        reply.message?.body ||
        reply.message?.text ||
        ""
    ).trim();
}

/* =========================================================
   URL
========================================================= */

function isHttpUrl(value) {
    try {
        const url = new URL(String(value));

        return (
            url.protocol === "http:" ||
            url.protocol === "https:"
        );
    } catch {
        return false;
    }
}

function findUrl(value) {
    const match = String(value || "").match(
        /(?:https?:\/\/|www\.)[^\s<>"']+/i
    );

    if (!match) return null;

    let url = match[0].replace(
        /[),.;!?]+$/,
        ""
    );

    if (/^www\./i.test(url)) {
        url = `https://${url}`;
    }

    return isHttpUrl(url) ? url : null;
}

/* =========================================================
   REPLY IMAGE
========================================================= */

function getAttachmentUrl(attachment) {
    if (!attachment) return null;

    if (typeof attachment === "string") {
        return isHttpUrl(attachment)
            ? attachment
            : null;
    }

    const urls = [
        attachment.url,
        attachment.largePreviewUrl,
        attachment.large_preview_url,
        attachment.previewUrl,
        attachment.preview_url,
        attachment.imageUrl,
        attachment.image_url,
        attachment.src,
        attachment.uri,
        attachment.downloadUrl,
        attachment.download_url,

        attachment.image?.url,
        attachment.image?.src,

        attachment.preview?.url,
        attachment.preview?.src,

        attachment.data?.url,
        attachment.data?.src,

        attachment.payload?.url,
        attachment.payload?.src
    ];

    for (const url of urls) {
        if (isHttpUrl(url)) {
            return url;
        }
    }

    return null;
}

function getReplyImage(event) {
    const reply = getReplyMessage(event);

    if (!reply) return null;

    const attachments =
        reply.attachments ||
        reply.attachment ||
        reply.message?.attachments ||
        reply.message?.attachment ||
        reply.data?.attachments ||
        reply.data?.attachment ||
        [];

    const list = Array.isArray(attachments)
        ? attachments
        : [attachments];

    for (const item of list) {
        const url = getAttachmentUrl(item);

        if (url) {
            return url;
        }
    }

    /*
      Extra fallback:
      Some GoatBot/Facebook reply objects can contain
      the attachment inside nested message structures.
    */

    const nestedCandidates = [
        reply.message,
        reply.data,
        reply.payload,
        reply.message?.data,
        reply.message?.payload
    ];

    for (const nested of nestedCandidates) {
        if (!nested) continue;

        const nestedAttachments =
            nested.attachments ||
            nested.attachment ||
            nested.images ||
            nested.photos ||
            [];

        const nestedList = Array.isArray(nestedAttachments)
            ? nestedAttachments
            : [nestedAttachments];

        for (const item of nestedList) {
            const url = getAttachmentUrl(item);

            if (url) {
                return url;
            }
        }
    }

    return findUrl(getReplyText(event));
}

/* =========================================================
   SAFE AXIOS
========================================================= */

async function request(config) {
    const response = await axios({
        ...config,
        validateStatus: () => true
    });

    if (
        response.status < 200 ||
        response.status >= 300
    ) {
        const msg =
            response.data?.message ||
            response.data?.error ||
            `HTTP ${response.status}`;

        throw new Error(String(msg));
    }

    return response;
}

/* =========================================================
   GPT API
========================================================= */

async function askGPT(
    prompt,
    imgUrl,
    conversationID
) {
    console.log(
        `[GPT] Sending request | prompt=${prompt.slice(0, 80)}`
    );

    const params = {
        prompt,
        apikey: API_KEY
    };

    if (imgUrl) {
        params.imgUrl = imgUrl;
    }

    if (conversationID) {
        params.cID = conversationID;
    }

    const response = await request({
        method: "GET",
        url: GPT_URL,
        params,
        timeout: GPT_TIMEOUT
    });

    console.log("[GPT] Response received");

    if (
        !response.data ||
        typeof response.data !== "object"
    ) {
        throw new Error("Invalid GPT response");
    }

    return response.data;
}

/* =========================================================
   CLEAR
========================================================= */

async function clearConversation() {
    console.log("[GPT] Clearing conversation...");

    const response = await request({
        method: "GET",
        url: CLEAR_URL,
        params: {
            apikey: API_KEY
        },
        timeout: CLEAR_TIMEOUT
    });

    console.log("[GPT] Conversation cleared");

    return response.data;
}

/* =========================================================
   DEBUG
========================================================= */

async function getDebug() {
    console.log("[GPT] Debug request started");

    const response = await request({
        method: "GET",
        url: DEBUG_URL,
        params: {
            apikey: API_KEY
        },
        timeout: DEBUG_TIMEOUT
    });

    console.log("[GPT] Debug response received");

    return response.data;
}

/* =========================================================
   FILE URL
========================================================= */

function getFileUrlFromId(fileId) {
    if (!fileId) return null;

    return (
        `${FILE_URL}/` +
        encodeURIComponent(String(fileId)) +
        `?apikey=${encodeURIComponent(API_KEY)}`
    );
}

function getFileUrl(file) {
    if (!file) return null;

    if (file.file_id) {
        return getFileUrlFromId(file.file_id);
    }

    if (file.fileId) {
        return getFileUrlFromId(file.fileId);
    }

    const raw =
        file.url ||
        file.download_url ||
        file.downloadUrl;

    if (!raw) return null;

    if (/^https?:\/\//i.test(String(raw))) {
        return String(raw);
    }

    const clean = String(raw)
        .replace(/^\/+/, "")
        .replace(/^api\/files\//i, "");

    return getFileUrlFromId(clean);
}

/* =========================================================
   DOWNLOAD FILE
========================================================= */

async function downloadFile(file) {
    const url = getFileUrl(file);

    if (!url) {
        throw new Error("File URL missing");
    }

    console.log("[GPT] Downloading generated file");

    const response = await axios.get(url, {
        responseType: "arraybuffer",
        timeout: FILE_TIMEOUT,
        maxContentLength: 25 * 1024 * 1024,
        maxBodyLength: 25 * 1024 * 1024,
        validateStatus: () => true
    });

    if (
        response.status < 200 ||
        response.status >= 300
    ) {
        throw new Error(
            `File HTTP ${response.status}`
        );
    }

    const buffer = Buffer.from(response.data);

    if (!buffer.length) {
        throw new Error("Generated file is empty");
    }

    const filename =
        file.filename ||
        file.name ||
        "gpt-image.png";

    const extension =
        path.extname(filename) || ".png";

    const filePath = path.join(
        os.tmpdir(),
        `gpt-${randomUUID()}${extension}`
    );

    fs.writeFileSync(
        filePath,
        buffer
    );

    console.log("[GPT] File downloaded");

    return filePath;
}

/* =========================================================
   RESPONSE TEXT
========================================================= */

function getResponseText(data) {
    if (!data) return "";

    const values = [
        data.response,
        data.message,
        data.text,
        data.answer,
        data.result,

        data.data?.response,
        data.data?.message,
        data.data?.text,
        data.data?.answer
    ];

    for (const value of values) {
        if (
            typeof value === "string" &&
            value.trim()
        ) {
            return value.trim();
        }
    }

    return "";
}

/* =========================================================
   FILES
========================================================= */

function getFiles(data) {
    if (!data) return [];

    if (Array.isArray(data.files)) {
        return data.files.filter(
            x =>
                x &&
                typeof x === "object"
        );
    }

    if (
        data.file &&
        typeof data.file === "object"
    ) {
        return [data.file];
    }

    if (
        Array.isArray(data.data?.files)
    ) {
        return data.data.files.filter(
            x =>
                x &&
                typeof x === "object"
        );
    }

    if (
        data.data?.file &&
        typeof data.data.file === "object"
    ) {
        return [data.data.file];
    }

    return [];
}

/* =========================================================
   REGISTER ON REPLY
========================================================= */

function registerOnReply(info, event) {
    try {
        if (
            !info?.messageID &&
            !info?.messageId
        ) {
            console.log(
                "[GPT] Reply message ID not found"
            );

            return;
        }

        const messageID =
            info.messageID ||
            info.messageId;

        const onReply =
            global.GoatBot?.onReply;

        if (
            !onReply ||
            typeof onReply.set !== "function"
        ) {
            console.log(
                "[GPT] GoatBot onReply map not available"
            );

            return;
        }

        onReply.set(
            String(messageID),
            {
                commandName: "gpt",

                messageID:
                    String(messageID),

                author: String(
                    event?.senderID || ""
                )
            }
        );

        console.log(
            `[GPT] onReply registered: ${messageID}`
        );

    } catch (error) {
        console.error(
            "[GPT ONREPLY REGISTER ERROR]",
            error?.message || error
        );
    }
}

/* =========================================================
   REPLY HELPER
========================================================= */

async function replyAndRegister(
    message,
    event,
    content
) {
    return new Promise((resolve, reject) => {
        try {
            message.reply(
                content,
                (err, info) => {
                    if (err) {
                        reject(err);
                        return;
                    }

                    registerOnReply(
                        info,
                        event
                    );

                    resolve(info);
                }
            );
        } catch (error) {
            reject(error);
        }
    });
}

/* =========================================================
   SEND GPT RESULT
========================================================= */

async function sendGPTResult(
    message,
    event,
    data
) {
    const files = getFiles(data);

    /* IMAGE RESPONSE */

    if (files.length) {
        const downloaded = [];

        try {
            for (const file of files) {
                try {
                    const filePath =
                        await downloadFile(file);

                    downloaded.push(filePath);

                } catch (error) {
                    console.error(
                        "[GPT FILE ERROR]",
                        error?.message || error
                    );
                }
            }

            if (!downloaded.length) {
                throw new Error(
                    "Could not download generated file"
                );
            }

            const responseText =
                getResponseText(data);

            await replyAndRegister(
                message,
                event,
                {
                    body:
                        responseText ||
                        "𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐈𝐦𝐚𝐠𝐞 𝐁𝐚𝐛𝐲 >𝟑 🎀",

                    attachment:
                        downloaded.map(
                            file =>
                                fs.createReadStream(file)
                        )
                }
            );

            return;

        } finally {
            setTimeout(() => {
                for (const file of downloaded) {
                    cleanup(file);
                }
            }, 5000);
        }
    }

    /* NORMAL RESPONSE */

    const text =
        getResponseText(data);

    if (!text) {
        throw new Error(
            "GPT returned empty response"
        );
    }

    await replyAndRegister(
        message,
        event,
        text
    );
}

/* =========================================================
   DEBUG RESULT
========================================================= */

async function sendDebugResult(
    message,
    event,
    data
) {
    if (!data) {
        throw new Error(
            "Debug API returned empty data"
        );
    }

    const file =
        data.file ||
        data.data?.file ||
        null;

    const fileId =
        data.file_id ||
        data.fileId ||
        data.data?.file_id ||
        data.data?.fileId;

    if (file || fileId) {
        let filePath = null;

        try {
            const target =
                file ||
                {
                    file_id: fileId,

                    filename:
                        data.filename ||
                        data.data?.filename ||
                        "gpt-debug.png",

                    url:
                        data.url ||
                        data.data?.url
                };

            filePath =
                await downloadFile(target);

            await replyAndRegister(
                message,
                event,
                {
                    body:
                        "𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐃𝐞𝐛𝐮𝐠 𝐈𝐦𝐚𝐠𝐞 𝐁𝐚𝐛𝐲 >𝟑 🎀",

                    attachment:
                        fs.createReadStream(filePath)
                }
            );

            return;

        } finally {
            cleanup(filePath);
        }
    }

    if (data.url) {
        let filePath = null;

        try {
            filePath =
                await downloadFile({
                    url: data.url,

                    filename:
                        data.filename ||
                        "gpt-debug.png"
                });

            await replyAndRegister(
                message,
                event,
                {
                    body:
                        "𝐇𝐞𝐫𝐞 𝐘𝐨𝐮𝐫 𝐃𝐞𝐛𝐮𝐠 𝐈𝐦𝐚𝐠𝐞 𝐁𝐚𝐛𝐲 >𝟑 🎀",

                    attachment:
                        fs.createReadStream(filePath)
                }
            );

            return;

        } finally {
            cleanup(filePath);
        }
    }

    throw new Error(
        "Debug API did not return a file"
    );
}

/* =========================================================
   PARSE COMMAND
========================================================= */

function parseCommand(
    args,
    event
) {
    const list =
        Array.isArray(args)
            ? [...args]
            : [];

    let raw =
        list.join(" ").trim();

    const replyText =
        getReplyText(event);

    let mode = "chat";

    /* GENERATE */

    if (
        /^-g$/i.test(list[0] || "") ||
        /^--generate$/i.test(list[0] || "") ||
        /^generate$/i.test(list[0] || "")
    ) {
        mode = "generate";

        list.shift();

        raw =
            list.join(" ").trim();
    }

    /* EDIT */

    else if (
        /^-e$/i.test(list[0] || "") ||
        /^--edit$/i.test(list[0] || "") ||
        /^edit$/i.test(list[0] || "")
    ) {
        mode = "edit";

        list.shift();

        raw =
            list.join(" ").trim();
    }

    /* CLEAR */

    if (
        /^clear$/i.test(raw) ||
        /^--clear$/i.test(raw)
    ) {
        return {
            action: "clear"
        };
    }

    /* DEBUG */

    if (
        /^debug$/i.test(raw) ||
        /^--debug$/i.test(raw)
    ) {
        return {
            action: "debug"
        };
    }

    /* IMAGE URL */

    let imgUrl =
        findUrl(raw);

    /*
      IMPORTANT FIX:
      If command is edit and user replied to an image,
      always try to get image URL from replied message.
    */

    if (!imgUrl && mode === "edit") {
        imgUrl =
            getReplyImage(event);
    }

    /*
      Normal chat can also detect image reply.
    */

    if (!imgUrl) {
        imgUrl =
            getReplyImage(event);
    }

    /*
      If image URL exists inside command,
      remove it from prompt.
    */

    if (imgUrl) {
        raw =
            raw
                .replace(imgUrl, "")
                .trim();
    }

    /*
      If there is no command text but replied text exists.
    */

    if (
        !raw &&
        replyText &&
        mode === "chat"
    ) {
        raw = replyText;

        if (imgUrl) {
            raw =
                raw
                    .replace(imgUrl, "")
                    .trim();
        }
    }

    /*
      If image is attached/replied and user did not
      explicitly choose a mode, use edit mode.
    */

    if (
        imgUrl &&
        mode === "chat"
    ) {
        mode = "edit";
    }

    return {
        action: "process",
        prompt: raw,
        imgUrl,
        mode
    };
}

/* =========================================================
   PROCESS GPT
========================================================= */

async function processGPT({
    api,
    event,
    message,
    prompt,
    imgUrl,
    mode,
    threadID
}) {
    /*
      NORMAL CHAT:
      No reaction.

      IMAGE GENERATE / EDIT:
      Reaction enabled.
    */

    const useReaction =
        mode !== "chat";

    if (useReaction) {
        await react(
            api,
            event,
            "⏳"
        );
    }

    try {
        let finalPrompt =
            String(prompt || "").trim();

        if (!finalPrompt) {
            throw new Error(
                "Prompt is empty"
            );
        }

        /* GENERATE */

        if (mode === "generate") {
            finalPrompt =
                `Generate an image: ${finalPrompt}`;
        }

        /* EDIT */

        if (mode === "edit") {
            if (!imgUrl) {
                throw new Error(
                    "Image URL required for edit"
                );
            }

            finalPrompt =
                `Edit the provided image according to this instruction: ${finalPrompt}`;
        }

        console.log(
            `[GPT] Mode: ${mode}`
        );

        console.log(
            `[GPT] Image URL: ${imgUrl || "none"}`
        );

        const conversationID =
            conversations.get(threadID);

        const data =
            await askGPT(
                finalPrompt,
                imgUrl,
                conversationID
            );

        /* SAVE CONVERSATION */

        const newCID =
            data.conversation_id ||
            data.conversationId ||
            data.data?.conversation_id ||
            data.data?.conversationId;

        if (newCID) {
            conversations.set(
                threadID,
                String(newCID)
            );

            console.log(
                `[GPT] Conversation saved: ${newCID}`
            );
        }

        await sendGPTResult(
            message,
            event,
            data
        );

        if (useReaction) {
            await react(
                api,
                event,
                "✅"
            );
        }

    } catch (error) {
        console.error(
            "[GPT ERROR]",
            error?.stack ||
            error?.message ||
            error
        );

        if (useReaction) {
            await react(
                api,
                event,
                "❌"
            );
        }

        try {
            await message.reply(
                "𝐒𝐞𝐫𝐯𝐞𝐫 𝐁𝐮𝐬𝐲 𝐁𝐚𝐛𝐲 >𝟑 🎀"
            );
        } catch {}
    }
}

/* =========================================================
   COMMAND
========================================================= */

module.exports = {

    config: {
        name: "gpt",

        version: "10.1.0",

        author: "Bokkor x69",

        role: 0,

        description: {
            en:
                "Advanced GPT chat, image generation, image editing, debug and clear"
        },

        category: "ai",

        countDown: 3
    },

    /* =====================================================
       ON START
    ===================================================== */

    onStart: async function ({
        api,
        event,
        args,
        message
    }) {

        const request =
            parseCommand(
                args,
                event
            );

        const threadID =
            getThreadID(event);

        /* =================================================
           DEBUG
        ================================================= */

        if (
            request.action === "debug"
        ) {
            await react(
                api,
                event,
                "⏳"
            );

            try {
                const data =
                    await getDebug();

                await sendDebugResult(
                    message,
                    event,
                    data
                );

                await react(
                    api,
                    event,
                    "✅"
                );

            } catch (error) {
                console.error(
                    "[GPT DEBUG ERROR]",
                    error?.stack ||
                    error?.message ||
                    error
                );

                await react(
                    api,
                    event,
                    "❌"
                );

                await message.reply(
                    "𝐒𝐞𝐫𝐯𝐞𝐫 𝐁𝐮𝐬𝐲 𝐁𝐚𝐛𝐲 >𝟑 🎀"
                );
            }

            return;
        }

        /* =================================================
           CLEAR
        ================================================= */

        if (
            request.action === "clear"
        ) {
            await react(
                api,
                event,
                "⏳"
            );

            try {
                await clearConversation();

                conversations.delete(
                    threadID
                );

                await react(
                    api,
                    event,
                    "✅"
                );

                await message.reply(
                    "𝐆𝐏𝐓 𝐂𝐨𝐧𝐯𝐞𝐫𝐬𝐚𝐭𝐢𝐨𝐧 𝐂𝐥𝐞𝐚𝐫𝐞𝐝 𝐁𝐚𝐛𝐲 >𝟑 🎀"
                );

            } catch (error) {
                console.error(
                    "[GPT CLEAR ERROR]",
                    error?.stack ||
                    error?.message ||
                    error
                );

                await react(
                    api,
                    event,
                    "❌"
                );

                await message.reply(
                    "𝐒𝐞𝐫𝐯𝐞𝐫 𝐁𝐮𝐬𝐲 𝐁𝐚𝐛𝐲 >𝟑 🎀"
                );
            }

            return;
        }

        /* =================================================
           EMPTY
        ================================================= */

        if (
            !request.prompt &&
            !request.imgUrl
        ) {
            await message.reply(
                "𝐆𝐏𝐓 𝐔𝐬𝐚𝐠𝐞\n\n" +
                "𝐠𝐩𝐭 𝐡𝐞𝐥𝐥𝐨\n" +
                "𝐠𝐩𝐭 -𝐠 𝐠𝐨𝐣𝐨\n" +
                "𝐠𝐩𝐭 -𝐞 𝐚𝐧𝐢𝐦𝐞\n" +
                "𝐠𝐩𝐭 𝐝𝐞𝐛𝐮𝐠\n" +
                "𝐠𝐩𝐭 𝐜𝐥𝐞𝐚𝐫"
            );

            return;
        }

        /* =================================================
           PROCESS
        ================================================= */

        await processGPT({
            api,
            event,
            message,

            prompt:
                request.prompt,

            imgUrl:
                request.imgUrl,

            mode:
                request.mode,

            threadID
        });
    },

    /* =====================================================
       ON REPLY
    ===================================================== */

    onReply: async function ({
        api,
        event,
        message,
        Reply
    }) {

        let prompt =
            String(
                event.body || ""
            ).trim();

        if (!prompt) {
            return;
        }

        /* ONLY ORIGINAL USER CAN CONTINUE */

        if (
            Reply?.author &&
            String(Reply.author) !==
            String(event.senderID)
        ) {
            return;
        }

        let mode = "chat";

        /* =================================================
           AUTO IMAGE URL FROM REPLIED MESSAGE
        ================================================= */

        let imgUrl =
            getReplyImage(event);

        /* =================================================
           -G
        ================================================= */

        if (
            /^-g(?:\s+|$)/i.test(prompt)
        ) {
            mode = "generate";

            imgUrl = null;

            prompt =
                prompt
                    .replace(
                        /^-g(?:\s+|$)/i,
                        ""
                    )
                    .trim();
        }

        /* =================================================
           GPT -G
        ================================================= */

        else if (
            /^gpt\s+-g(?:\s+|$)/i.test(prompt)
        ) {
            mode = "generate";

            imgUrl = null;

            prompt =
                prompt
                    .replace(
                        /^gpt\s+-g(?:\s+|$)/i,
                        ""
                    )
                    .trim();
        }

        /* =================================================
           GENERATE
        ================================================= */

        else if (
            /^generate(?:\s+|$)/i.test(prompt)
        ) {
            mode = "generate";

            imgUrl = null;

            prompt =
                prompt
                    .replace(
                        /^generate(?:\s+|$)/i,
                        ""
                    )
                    .trim();
        }

        /* =================================================
           GPT GENERATE
        ================================================= */

        else if (
            /^gpt\s+generate(?:\s+|$)/i.test(prompt)
        ) {
            mode = "generate";

            imgUrl = null;

            prompt =
                prompt
                    .replace(
                        /^gpt\s+generate(?:\s+|$)/i,
                        ""
                    )
                    .trim();
        }

        /* =================================================
           -E
        ================================================= */

        else if (
            /^-e(?:\s+|$)/i.test(prompt)
        ) {
            mode = "edit";

            prompt =
                prompt
                    .replace(
                        /^-e(?:\s+|$)/i,
                        ""
                    )
                    .trim();

            /*
              Re-check image after detecting edit mode.
            */

            if (!imgUrl) {
                imgUrl =
                    getReplyImage(event);
            }
        }

        /* =================================================
           GPT -E
        ================================================= */

        else if (
            /^gpt\s+-e(?:\s+|$)/i.test(prompt)
        ) {
            mode = "edit";

            prompt =
                prompt
                    .replace(
                        /^gpt\s+-e(?:\s+|$)/i,
                        ""
                    )
                    .trim();

            if (!imgUrl) {
                imgUrl =
                    getReplyImage(event);
            }
        }

        /* =================================================
           EDIT
        ================================================= */

        else if (
            /^edit(?:\s+|$)/i.test(prompt)
        ) {
            mode = "edit";

            prompt =
                prompt
                    .replace(
                        /^edit(?:\s+|$)/i,
                        ""
                    )
                    .trim();

            /*
              IMPORTANT:
              If user replies to image and says:

              edit make it anime

              image URL will be taken automatically.
            */

            if (!imgUrl) {
                imgUrl =
                    getReplyImage(event);
            }
        }

        /* =================================================
           GPT EDIT
        ================================================= */

        else if (
            /^gpt\s+edit(?:\s+|$)/i.test(prompt)
        ) {
            mode = "edit";

            prompt =
                prompt
                    .replace(
                        /^gpt\s+edit(?:\s+|$)/i,
                        ""
                    )
                    .trim();

            if (!imgUrl) {
                imgUrl =
                    getReplyImage(event);
            }
        }

        /* =================================================
           IMAGE REPLY
        ================================================= */

        else if (imgUrl) {
            mode = "edit";
        }

        /*
          Final image check for edit mode.
        */

        if (
            mode === "edit" &&
            !imgUrl
        ) {
            imgUrl =
                getReplyImage(event);
        }

        if (!prompt) {
            return;
        }

        console.log(
            `[GPT REPLY] Mode: ${mode}`
        );

        console.log(
            `[GPT REPLY] Prompt: ${prompt}`
        );

        console.log(
            `[GPT REPLY] Image: ${imgUrl || "none"}`
        );

        await processGPT({
            api,
            event,
            message,

            prompt,

            imgUrl,

            mode,

            threadID:
                getThreadID(event)
        });
    }
};