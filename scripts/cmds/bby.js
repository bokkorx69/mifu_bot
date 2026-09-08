"use strict";

const axios = require("axios");

const baseApiUrl = async () => {
    return "https://noobs-api.top/dipto";
};


// ========================================
// GET SENDER ID FROM ALL POSSIBLE EVENTS
// ========================================
function getSenderID(event) {
    const id =
        event?.senderID ||
        event?.senderId ||
        event?.messageReply?.senderID ||
        event?.messageReply?.senderId ||
        event?.message_reply?.senderID ||
        event?.message_reply?.senderId ||
        event?.replyTo?.senderID ||
        event?.replyTo?.senderId ||
        event?.replyTo?.senderID ||
        event?.replyTo?.senderId;

    return id ? String(id) : null;
}


// ========================================
// SAFE REPLY REGISTER
// ========================================
function registerReply(info, event, extra = {}) {

    if (!info || !info.messageID) {
        console.log(
            "[BBY] No messageID returned:",
            info
        );
        return false;
    }

    if (
        !global.GoatBot ||
        !global.GoatBot.onReply ||
        typeof global.GoatBot.onReply.set !== "function"
    ) {
        console.log(
            "[BBY] GoatBot.onReply is not available"
        );
        return false;
    }

    const senderID = getSenderID(event);

    global.GoatBot.onReply.set(
        info.messageID,
        {
            commandName: module.exports.config.name,
            type: "reply",
            messageID: info.messageID,
            author: senderID,
            ...extra
        }
    );

    return true;
}


// ========================================
// SAFE SEND MESSAGE
// ========================================
async function safeSendMessage(
    api,
    message,
    threadID,
    event,
    extra = {}
) {
    return new Promise((resolve) => {

        try {

            api.sendMessage(
                message,
                threadID,
                (error, info) => {

                    if (error) {
                        console.log(
                            "[BBY] sendMessage error:",
                            error
                        );

                        resolve(null);
                        return;
                    }

                    if (
                        !info ||
                        !info.messageID
                    ) {
                        console.log(
                            "[BBY] No messageID returned:",
                            info
                        );

                        resolve(info || null);
                        return;
                    }

                    registerReply(
                        info,
                        event,
                        extra
                    );

                    resolve(info);
                },
                event?.messageID
            );

        } catch (err) {

            console.log(
                "[BBY] safeSendMessage error:",
                err
            );

            resolve(null);
        }
    });
}


// ========================================
// CONFIG
// ========================================
module.exports.config = {

    name: "bby",

    aliases: [
        "baby",
        "bbe",
        "janu",
        "jan",
        "babu",
        "bot"
    ],

    version: "6.9.2",

    author: "dipto",

    countDown: 0,

    role: 0,

    description: "Better than all sim simi",

    category: "chat",

    guide: {
        en:
            "{pn} [anyMessage] OR\n" +
            "teach [YourMessage] - [Reply1], [Reply2], [Reply3]... OR\n" +
            "teach [react] [YourMessage] - [react1], [react2], [react3]... OR\n" +
            "remove [YourMessage] OR\n" +
            "rm [YourMessage] - [indexNumber] OR\n" +
            "msg [YourMessage] OR\n" +
            "list OR\n" +
            "list all OR\n" +
            "edit [YourMessage] - [NewReply]"
    }
};


// ========================================
// ON START
// ========================================
module.exports.onStart = async ({
    api,
    event,
    args,
    usersData
}) => {

    try {

        const link =
            `${await baseApiUrl()}/baby`;

        const dipto =
            args.join(" ").toLowerCase();

        const uid =
            getSenderID(event);


        // ========================================
        // DEBUG SENDER ID
        // ========================================
        if (!uid) {
            console.log(
                "[BBY] Sender ID not found:",
                event
            );
        }


        // ========================================
        // NO ARGUMENT
        // ========================================
        if (!args[0]) {

            const ran = [

                "Hmm bol",

                "Ki kobi ko somoy nai🥱",

                "আপনার কি চরিত্রে সমস্যা যে এতো বার আমাকে বট বলে ডাকতেছেন🧐",

                "🙂বট বট না বলে সিরিয়াস রিলেশন করতে চাইলে bokkor এর ইনবক্স যাও",

                "🙂Bot bot koros kn?",

                "bokkor tomake bhalobashe"

            ];

            return api.sendMessage(

                ran[
                    Math.floor(
                        Math.random() *
                        ran.length
                    )
                ],

                event.threadID,

                event.messageID
            );
        }


        // ========================================
        // REMOVE
        // ========================================
        if (args[0] === "remove") {

            const fina =
                dipto.replace(
                    "remove ",
                    ""
                );

            const dat = (

                await axios.get(

                    `${link}` +
                    `?remove=${encodeURIComponent(fina)}` +
                    `&senderID=${encodeURIComponent(uid || "")}`

                )

            ).data.message;

            return api.sendMessage(

                dat,

                event.threadID,

                event.messageID
            );
        }


        // ========================================
        // RM
        // ========================================
        if (
            args[0] === "rm" &&
            dipto.includes("-")
        ) {

            const [fi, f] =
                dipto
                    .replace("rm ", "")
                    .split(
                        /\s*-\s*/
                    );

            const da = (

                await axios.get(

                    `${link}` +
                    `?remove=${encodeURIComponent(fi)}` +
                    `&index=${encodeURIComponent(f)}` +
                    `&senderID=${encodeURIComponent(uid || "")}`

                )

            ).data.message;

            return api.sendMessage(

                da,

                event.threadID,

                event.messageID
            );
        }


        // ========================================
        // LIST
        // ========================================
        if (args[0] === "list") {

            // LIST ALL
            if (args[1] === "all") {

                const data = (

                    await axios.get(
                        `${link}?list=all`
                    )

                ).data;

                const limit =
                    parseInt(args[2]) || 100;

                const teacherList =
                    data?.teacher?.teacherList || [];

                const limited =
                    teacherList.slice(
                        0,
                        limit
                    );

                const teachers =
                    await Promise.all(

                        limited.map(
                            async (item) => {

                                const number =
                                    Object.keys(
                                        item
                                    )[0];

                                const value =
                                    item[number];

                                let name =
                                    number;

                                try {

                                    name =
                                        await usersData.getName(
                                            number
                                        ) || number;

                                } catch {

                                    name =
                                        number;
                                }

                                return {
                                    name,
                                    value
                                };
                            }
                        )
                    );

                teachers.sort(
                    (a, b) =>
                        b.value - a.value
                );

                const output =
                    teachers
                        .map(
                            (t, i) =>
                                `${i + 1}/ ${t.name}: ${t.value}`
                        )
                        .join("\n");

                return api.sendMessage(

                    `Total Teach = ${teacherList.length}\n` +
                    `👑 | List of Teachers of baby\n` +
                    output,

                    event.threadID,

                    event.messageID
                );
            }


            // NORMAL LIST
            const d = (

                await axios.get(
                    `${link}?list=all`
                )

            ).data;

            return api.sendMessage(

                `❇️ | Total Teach = ${d?.length || "api off"}\n` +
                `♻️ | Total Response = ${d?.responseLength || "api off"}`,

                event.threadID,

                event.messageID
            );
        }


        // ========================================
        // MSG
        // ========================================
        if (args[0] === "msg") {

            const fuk =
                dipto.replace(
                    "msg ",
                    ""
                );

            const d = (

                await axios.get(

                    `${link}` +
                    `?list=${encodeURIComponent(fuk)}`

                )

            ).data.data;

            return api.sendMessage(

                `Message ${fuk} = ${d}`,

                event.threadID,

                event.messageID
            );
        }


        // ========================================
        // EDIT
        // ========================================
        if (args[0] === "edit") {

            const split =
                dipto.split(
                    /\s*-\s*/
                );

            if (split.length < 2) {

                return api.sendMessage(

                    "❌ | Invalid format! Use edit [YourMessage] - [NewReply]",

                    event.threadID,

                    event.messageID
                );
            }

            const oldMessage =
                split[0]
                    .replace(
                        /^edit\s+/i,
                        ""
                    )
                    .trim();

            const newReply =
                split
                    .slice(1)
                    .join(" - ")
                    .trim();

            if (newReply.length < 2) {

                return api.sendMessage(

                    "❌ | Invalid format! Use edit [YourMessage] - [NewReply]",

                    event.threadID,

                    event.messageID
                );
            }

            const dA = (

                await axios.get(

                    `${link}` +
                    `?edit=${encodeURIComponent(oldMessage)}` +
                    `&replace=${encodeURIComponent(newReply)}` +
                    `&senderID=${encodeURIComponent(uid || "")}`

                )

            ).data.message;

            return api.sendMessage(

                `changed ${dA}`,

                event.threadID,

                event.messageID
            );
        }


        // ========================================
        // TEACH
        // ========================================
        if (
            args[0] === "teach" &&
            args[1] !== "amar" &&
            args[1] !== "react"
        ) {

            const parts =
                dipto.split(
                    /\s*-\s*/
                );

            if (parts.length < 2) {

                return api.sendMessage(
                    "❌ | Invalid format!",
                    event.threadID,
                    event.messageID
                );
            }

            const comd =
                parts[0];

            const command =
                parts
                    .slice(1)
                    .join(" - ");

            const final =
                comd
                    .replace(
                        /^teach\s+/i,
                        ""
                    )
                    .trim();

            if (command.length < 2) {

                return api.sendMessage(
                    "❌ | Invalid format!",
                    event.threadID,
                    event.messageID
                );
            }

            const re =
                await axios.get(

                    `${link}` +
                    `?teach=${encodeURIComponent(final)}` +
                    `&reply=${encodeURIComponent(command)}` +
                    `&senderID=${encodeURIComponent(uid || "")}` +
                    `&threadID=${encodeURIComponent(event.threadID || "")}`

                );

            const data =
                re.data;

            let teacher =
                data.teacher;

            try {

                teacher =
                    await usersData.getName(
                        data.teacher
                    ) ||
                    data.teacher;

            } catch {

                teacher =
                    data.teacher;
            }

            return api.sendMessage(

                `✅ Replies added ${data.message}\n` +
                `Teacher: ${teacher}\n` +
                `Teachs: ${data.teachs}`,

                event.threadID,

                event.messageID
            );
        }


        // ========================================
        // TEACH AMAR
        // ========================================
        if (
            args[0] === "teach" &&
            args[1] === "amar"
        ) {

            const parts =
                dipto.split(
                    /\s*-\s*/
                );

            if (parts.length < 2) {

                return api.sendMessage(
                    "❌ | Invalid format!",
                    event.threadID,
                    event.messageID
                );
            }

            const comd =
                parts[0];

            const command =
                parts
                    .slice(1)
                    .join(" - ");

            const final =
                comd
                    .replace(
                        /^teach\s+/i,
                        ""
                    )
                    .trim();

            if (command.length < 2) {

                return api.sendMessage(
                    "❌ | Invalid format!",
                    event.threadID,
                    event.messageID
                );
            }

            const tex = (

                await axios.get(

                    `${link}` +
                    `?teach=${encodeURIComponent(final)}` +
                    `&senderID=${encodeURIComponent(uid || "")}` +
                    `&reply=${encodeURIComponent(command)}` +
                    `&key=intro`

                )

            ).data.message;

            return api.sendMessage(

                `✅ Replies added ${tex}`,

                event.threadID,

                event.messageID
            );
        }


        // ========================================
        // TEACH REACT
        // ========================================
        if (
            args[0] === "teach" &&
            args[1] === "react"
        ) {

            const parts =
                dipto.split(
                    /\s*-\s*/
                );

            if (parts.length < 2) {

                return api.sendMessage(
                    "❌ | Invalid format!",
                    event.threadID,
                    event.messageID
                );
            }

            const comd =
                parts[0];

            const command =
                parts
                    .slice(1)
                    .join(" - ");

            const final =
                comd
                    .replace(
                        /^teach\s+react\s+/i,
                        ""
                    )
                    .trim();

            if (command.length < 2) {

                return api.sendMessage(
                    "❌ | Invalid format!",
                    event.threadID,
                    event.messageID
                );
            }

            const tex = (

                await axios.get(

                    `${link}` +
                    `?teach=${encodeURIComponent(final)}` +
                    `&react=${encodeURIComponent(command)}`

                )

            ).data.message;

            return api.sendMessage(

                `✅ Replies added ${tex}`,

                event.threadID,

                event.messageID
            );
        }


        // ========================================
        // AMAR NAME KI
        // ========================================
        if (
            dipto.includes("amar name ki") ||
            dipto.includes("amr nam ki") ||
            dipto.includes("amar nam ki") ||
            dipto.includes("amr name ki") ||
            dipto.includes("whats my name")
        ) {

            const data = (

                await axios.get(

                    `${link}` +
                    `?text=amar%20name%20ki` +
                    `&senderID=${encodeURIComponent(uid || "")}` +
                    `&key=intro`

                )

            ).data.reply;

            return api.sendMessage(

                data,

                event.threadID,

                event.messageID
            );
        }


        // ========================================
        // NORMAL CHAT
        // ========================================
        const response = (

            await axios.get(

                `${link}` +
                `?text=${encodeURIComponent(dipto)}` +
                `&senderID=${encodeURIComponent(uid || "")}` +
                `&font=1`

            )

        ).data.reply;


        await safeSendMessage(

            api,

            response,

            event.threadID,

            event,

            {
                d: response,
                apiUrl: link
            }
        );

    } catch (e) {

        console.log(
            "[BBY onStart ERROR]",
            e
        );

        return api.sendMessage(

            `❌ Error: ${e.message}`,

            event.threadID,

            event.messageID
        );
    }
};


// ========================================
// ON REPLY
// ========================================
module.exports.onReply = async ({
    api,
    event,
    Reply
}) => {

    try {

        if (
            event.type !== "message_reply"
        ) {
            return;
        }

        const uid =
            getSenderID(event);

        const text =
            event.body
                ? event.body.toLowerCase()
                : "";


        const a = (

            await axios.get(

                `${await baseApiUrl()}/baby` +
                `?text=${encodeURIComponent(text)}` +
                `&senderID=${encodeURIComponent(uid || "")}` +
                `&font=1`

            )

        ).data.reply;


        await safeSendMessage(

            api,

            a,

            event.threadID,

            event,

            {
                a
            }
        );

    } catch (err) {

        console.log(
            "[BBY onReply ERROR]",
            err
        );

        return api.sendMessage(

            `Error: ${err.message}`,

            event.threadID,

            event.messageID
        );
    }
};


// ========================================
// ON CHAT
// ========================================
module.exports.onChat = async ({
    api,
    event,
    message
}) => {

    try {

        const body =
            event.body
                ? event.body.toLowerCase()
                : "";

        const uid =
            getSenderID(event);


        const prefixes = [
            "baby",
            "bby",
            "bot",
            "jan",
            "babu",
            "janu"
        ];


        const matched =
            prefixes.some(
                prefix =>
                    body.startsWith(prefix)
            );


        if (!matched) {
            return;
        }


        const arr =
            body.replace(
                /^\S+\s*/,
                ""
            );


        // ========================================
        // RANDOM REPLY
        // ========================================
        const randomReplies = [

            "😘 babu khuda lagse🥺",

            "Hop beda😾,Boss বল boss😼",

            "🐒🐒🐒",

            "bye",

            "naw message daw m.me/bokkor.ahmed.69",

            "mb ney bye",

            "meww",

            "বলো কি বলবা, সবার সামনে বলবা নাকি?🤭🤏",

            "𝗜 𝗹𝗼𝘃𝗲 𝘆𝗼𝘂__😘😘",

            "𝗜 𝗵𝗮𝘁𝗲 𝘆𝗼𝘂__😏😏",

            "গোসল করে আসো যাও😑😩",

            "অ্যাসলামওয়ালিকুম",

            "কেমন আসো",

            "বলেন sir__😌",

            "বলেন ম্যাডাম__😌",

            "আমি অন্যের জিনিসের সাথে কথা বলি না__😏ওকে",

            "🙂🙂🙂",

            "𝗧𝗮𝗿𝗽𝗼𝗿 𝗯𝗼𝗹𝗼_🙂",

            "𝗕𝗲𝘀𝗵𝗶 𝗱𝗮𝗸𝗹𝗲 𝗮𝗺𝗺𝘂 𝗯𝗼𝗸𝗮 𝗱𝗲𝗯𝗮 𝘁__🥺",

            "বেশি bby Bbby করলে leave নিবো কিন্তু 😒😒",

            "meww",

            "bolo baby😒",

            "তোর কথা তোর বাড়ি কেউ শুনে না ,তো আমি কোনো শুনবো ?🤔😂",

            "আমি তো অন্ধ কিছু দেখি না🐸 😎",

            "আম গাছে আম নাই ঢিল কেন মারো, তোমার সাথে প্রেম নাই বেবি কেন ডাকো 😒🫣"

        ];


        // ========================================
        // ONLY PREFIX
        // ========================================
        if (!arr) {

            const reply =
                randomReplies[
                    Math.floor(
                        Math.random() *
                        randomReplies.length
                    )
                ];

            await safeSendMessage(

                api,

                reply,

                event.threadID,

                event
            );

            return;
        }


        // ========================================
        // API CHAT
        // ========================================
        const a = (

            await axios.get(

                `${await baseApiUrl()}/baby` +
                `?text=${encodeURIComponent(arr)}` +
                `&senderID=${encodeURIComponent(uid || "")}` +
                `&font=1`

            )

        ).data.reply;


        await safeSendMessage(

            api,

            a,

            event.threadID,

            event,

            {
                a
            }
        );

    } catch (err) {

        console.log(
            "[BBY onChat ERROR]",
            err
        );

        return api.sendMessage(

            `Error: ${err.message}`,

            event.threadID,

            event.messageID
        );
    }
};