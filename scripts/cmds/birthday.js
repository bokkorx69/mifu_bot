"use strict";

const { alias } = require("koffi");
const moment = require("moment-timezone");

const BIRTHDAY_DB_KEY = "birthdayConfig";

let restorePromise = null;
let birthdayCheckInterval = null;
let lastBirthdayCheckDate = null;

function getGlobalData() {
    return global.db?.globalData || null;
}

function getBirthdayData() {
    if (!global.__birthdayData) {
        global.__birthdayData = {};
    }

    return global.__birthdayData;
}

/*
=========================================
DATE PARSER
18-3 = 18 March
18-03 = 18 March
=========================================
*/

function parseBirthdayDate(input) {
    if (!input) return null;

    input = String(input).trim();

    const match = input.match(/^(\d{1,2})-(\d{1,2})$/);

    if (!match) return null;

    const day = Number(match[1]);
    const month = Number(match[2]);

    if (month < 1 || month > 12) return null;
    if (day < 1 || day > 31) return null;

    /*
    Check real calendar date
    */

    const testDate = moment(
        `2024-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
        "YYYY-MM-DD",
        true
    );

    if (!testDate.isValid()) return null;

    return `${String(day).padStart(2, "0")}-${String(month).padStart(2, "0")}`;
}

/*
=========================================
SAVE MONGODB
=========================================
*/

async function saveConfig() {
    try {
        const globalData = getGlobalData();

        if (!globalData) {
            console.log(
                "[BIRTHDAY] MongoDB globalData is not available."
            );
            return false;
        }

        const data = {
            birthdays: {
                ...getBirthdayData()
            }
        };

        if (!globalData.existsSync(BIRTHDAY_DB_KEY)) {
            await globalData.create(
                BIRTHDAY_DB_KEY,
                { data }
            );

            console.log(
                "[BIRTHDAY] MongoDB configuration created."
            );

            return true;
        }

        await globalData.set(
            BIRTHDAY_DB_KEY,
            { data }
        );

        return true;

    } catch (err) {
        console.error(
            "[BIRTHDAY] MongoDB save error:",
            err.message
        );

        return false;
    }
}

/*
=========================================
RESTORE MONGODB
=========================================
*/

async function restoreConfig() {

    if (restorePromise)
        return restorePromise;

    restorePromise = (async () => {

        try {

            const globalData = getGlobalData();

            if (!globalData) {
                console.log(
                    "[BIRTHDAY] MongoDB globalData is not available."
                );

                return false;
            }

            const saved =
                await globalData.get(
                    BIRTHDAY_DB_KEY
                );

            if (!saved) {

                global.__birthdayData = {};

                await saveConfig();

                console.log(
                    "[BIRTHDAY] New MongoDB birthday database created."
                );

                return true;
            }

            const data =
                saved.data || {};

            if (
                data.birthdays &&
                typeof data.birthdays === "object"
            ) {

                global.__birthdayData = {
                    ...data.birthdays
                };

            } else {

                global.__birthdayData = {};

            }

            console.log(
                `[BIRTHDAY] MongoDB restore successful | Birthdays: ${
                    Object.keys(getBirthdayData()).length
                }`
            );

            return true;

        } catch (err) {

            console.error(
                "[BIRTHDAY] MongoDB restore error:",
                err.message
            );

            global.__birthdayData =
                global.__birthdayData || {};

            return false;
        }
    })();

    return restorePromise;
}

/*
=========================================
ADD / UPDATE
=========================================
*/

async function addBirthday(
    userId,
    name,
    date
) {

    const data =
        getBirthdayData();

    data[String(userId)] = {
        name: name || "User",
        date
    };

    await saveConfig();

    return (
        `✅ ${name}'s birthday saved on ${date}!`
    );
}

/*
=========================================
DELETE
=========================================
*/

async function deleteBirthday(userId) {

    const data =
        getBirthdayData();

    userId = String(userId);

    if (!data[userId]) {
        return {
            success: false,
            message:
                "❌ No birthday found for this user."
        };
    }

    const name =
        data[userId].name || "User";

    delete data[userId];

    await saveConfig();

    return {
        success: true,
        message:
            `🗑️ ${name}'s birthday has been deleted successfully.`
    };
}

/*
=========================================
LIST
=========================================
*/

function listBirthdays() {

    const data =
        getBirthdayData();

    if (
        !data ||
        Object.keys(data).length === 0
    ) {
        return "❌ No birthdays saved!";
    }

    const sortedData =
        Object.values(data).sort(
            (a, b) => {

                const [
                    dayA,
                    monthA
                ] =
                    a.date
                        .split("-")
                        .map(Number);

                const [
                    dayB,
                    monthB
                ] =
                    b.date
                        .split("-")
                        .map(Number);

                return (
                    monthA - monthB ||
                    dayA - dayB
                );
            }
        );

    let list =
        "🎂 𝐇𝐀𝐏𝐏𝐘 𝐁𝐈𝐑𝐓𝐇𝐃𝐀𝐘 𝐋𝐈𝐒𝐓 ✨\n\n";

    list +=
        "𝐔𝐒𝐄𝐑 𝐍𝐀𝐌𝐄:   𝐃𝐃-𝐌𝐌\n";

    for (const entry of sortedData) {

        const name =
            String(
                entry.name || "User"
            );

        list +=
            `👤 ${name}   ${entry.date}\n`;
    }

    return list;
}

/*
=========================================
CHECK BIRTHDAYS
=========================================
*/

async function checkBirthdays(
    api,
    usersData
) {

    try {

        const now =
            moment().tz("Asia/Dhaka");

        const todayDate =
            now.format("DD-MM");

        const todayFullDate =
            now.format("YYYY-MM-DD");

        if (
            lastBirthdayCheckDate ===
            todayFullDate
        ) {
            return;
        }

        if (
            now.hours() !== 0 ||
            now.minutes() !== 0
        ) {
            return;
        }

        lastBirthdayCheckDate =
            todayFullDate;

        const birthdays =
            getBirthdayData();

        let sent = false;

        for (
            const userID in birthdays
        ) {

            const user =
                birthdays[userID];

            if (
                !user ||
                user.date !== todayDate
            ) {
                continue;
            }

            try {

                const userData =
                    await usersData.get(
                        userID
                    );

                const userName =
                    userData?.name ||
                    user.name ||
                    "User";

                const birthdayMsg =
`𝑯𝒂𝒑𝒑𝒚 𝑩𝒊𝒓𝒕𝒉𝒅𝒂𝒚, ${userName}! 𝑾𝒊𝒔𝒉 𝒚𝒐𝒖 𝒎𝒂𝒏𝒚 𝒎𝒂𝒏𝒚 𝒉𝒂𝒑𝒑𝒚 𝒓𝒆𝒕𝒖𝒓𝒏𝒔 𝒐𝒇 𝒕𝒉𝒆 𝒅𝒂𝒚❣️🌼🌻 G𝐨𝐝 𝐛𝐥𝐞𝐬𝐬 𝐲𝐨𝐮 𝐚𝐥𝐰𝐚𝐲𝐬♡︎☺︎︎

𝐈 𝐰𝐚𝐧𝐭 𝐭𝐨 𝐰𝐢𝐬𝐡 𝐲𝐨𝐮𝐫 𝐡𝐚𝐩𝐩𝐲 𝐥𝐢𝐟𝐞 🌻❣️🌎❤️

𝐀𝐥𝐰𝐚𝐲𝐬 𝐤𝐞𝐞𝐩 𝐬𝐦𝐢𝐥𝐞 😊 𝐨𝐧 𝐲𝐨𝐮𝐫 𝐟𝐚𝐜𝐞❤`;

                await api.sendMessage(
                    {
                        body: birthdayMsg,
                        mentions: [
                            {
                                tag: userName,
                                id: String(userID)
                            }
                        ]
                    },
                    "9481265011934435"
                );

                console.log(
                    `✅ Birthday wish sent to ${userName}`
                );

                sent = true;

            } catch (error) {

                console.error(
                    `[BIRTHDAY] Error sending wish to ${userID}:`,
                    error.message
                );
            }
        }

        if (sent) {
            console.log(
                "✅ Birthday wishes sent today."
            );
        }

    } catch (error) {

        console.error(
            "[BIRTHDAY] Check error:",
            error.message
        );
    }
}

module.exports = {

    config: {

        name: "birthday",
        aliases: ["bday"],

        version: "2.1.0",

        author: "Bokkor x69",

        category: "utility",

        countDown: 3,

        role: 0,

        description: {
            en:
                "MongoDB Birthday Manager"
        },

        guide: {
            en:
                "{pn} add <UID> <name> <DD-MM>\n" +
                "{pn} add @user <DD-MM>\n" +
                "{pn} delete <UID>\n" +
                "{pn} list"
        }
    },

    /*
    =========================================
    ON LOAD
    =========================================
    */

    onLoad: async function () {

        await restoreConfig();

        if (!birthdayCheckInterval) {

            birthdayCheckInterval =
                setInterval(
                    async () => {

                        try {

                            const api =
                                global.GoatBot?.api;

                            const usersData =
                                global.db?.usersData ||
                                global.usersData;

                            if (
                                !api ||
                                !usersData
                            ) {
                                return;
                            }

                            await checkBirthdays(
                                api,
                                usersData
                            );

                        } catch (err) {

                            console.error(
                                "[BIRTHDAY INTERVAL ERROR]",
                                err.message
                            );
                        }

                    },
                    30 * 1000
                );

            if (
                birthdayCheckInterval.unref
            ) {
                birthdayCheckInterval.unref();
            }
        }
    },

    /*
    =========================================
    ON START
    =========================================
    */

    onStart: async function ({
        message,
        args,
        usersData,
        event
    }) {

        await restoreConfig();

        const action =
            (args[0] || "")
                .toLowerCase();

        /*
        =========================================
        ADD
        =========================================
        */

        if (
            ["add", "set"].includes(action)
        ) {

            let userId;
            let name;
            let dateInput;

            /*
            REPLY
            */

            if (
                event.messageReply?.senderID
            ) {

                userId =
                    String(
                        event.messageReply.senderID
                    );

                dateInput =
                    args.find(
                        arg =>
                            /^\d{1,2}-\d{1,2}$/.test(arg)
                    );

                try {

                    name =
                        await usersData.getName(
                            userId
                        );

                } catch {

                    name = "User";
                }
            }

            /*
            MENTION
            */

            else if (
                event.mentions &&
                Object.keys(
                    event.mentions
                ).length
            ) {

                userId =
                    String(
                        Object.keys(
                            event.mentions
                        )[0]
                    );

                dateInput =
                    args.find(
                        arg =>
                            /^\d{1,2}-\d{1,2}$/.test(arg)
                    );

                try {

                    name =
                        await usersData.getName(
                            userId
                        );

                } catch {

                    name = "User";
                }
            }

            /*
            UID + NAME + DATE
            */

            else {

                userId =
                    args[1];

                const dateIndex =
                    args.findIndex(
                        arg =>
                            /^\d{1,2}-\d{1,2}$/.test(arg)
                    );

                dateInput =
                    dateIndex !== -1
                        ? args[dateIndex]
                        : null;

                if (
                    userId &&
                    /^\d+$/.test(
                        userId
                    )
                ) {

                    if (
                        dateIndex > 2
                    ) {

                        name =
                            args
                                .slice(
                                    2,
                                    dateIndex
                                )
                                .join(" ");

                    } else {

                        try {

                            name =
                                await usersData.getName(
                                    userId
                                );

                        } catch {

                            name =
                                "User";
                        }
                    }
                }
            }

            if (
                !userId ||
                !/^\d+$/.test(
                    String(userId)
                )
            ) {

                return message.reply(
                    "❌ Please provide a valid UID, mention or reply to a user."
                );
            }

            /*
            DATE
            */

            const date =
                parseBirthdayDate(
                    dateInput
                );

            if (!date) {

                return message.reply(
                    "❌ Invalid date!\n\n" +
                    "Use DD-MM format.\n" +
                    "Example: 18-3 = 18 March\n" +
                    "Example: 05-12 = 5 December"
                );
            }

            name =
                name || "User";

            const response =
                await addBirthday(
                    String(userId),
                    name,
                    date
                );

            return message.reply(
                response
            );
        }

        /*
        =========================================
        DELETE
        =========================================
        */

        if (
            [
                "delete",
                "del",
                "remove",
                "rm"
            ].includes(action)
        ) {

            let userId;

            /*
            Reply user
            */

            if (
                event.messageReply?.senderID
            ) {

                userId =
                    String(
                        event.messageReply.senderID
                    );

            }

            /*
            Mention
            */

            else if (
                event.mentions &&
                Object.keys(
                    event.mentions
                ).length
            ) {

                userId =
                    String(
                        Object.keys(
                            event.mentions
                        )[0]
                    );

            }

            /*
            UID
            */

            else if (
                args[1] &&
                /^\d+$/.test(
                    args[1]
                )
            ) {

                userId =
                    String(args[1]);
            }

            if (!userId) {

                return message.reply(
                    "❌ Please provide a UID, mention or reply to a user."
                );
            }

            const result =
                await deleteBirthday(
                    userId
                );

            return message.reply(
                result.message
            );
        }

        /*
        =========================================
        LIST
        =========================================
        */

        if (
            [
                "list",
                "ls",
                "show"
            ].includes(action)
        ) {

            return message.reply(
                listBirthdays()
            );
        }

        /*
        =========================================
        HELP
        =========================================
        */

        return message.reply(

`╭────────────────────❍
│ 🎂 𝐁𝐈𝐑𝐓𝐇𝐃𝐀𝐘 𝐌𝐀𝐍𝐀𝐆𝐄𝐑
╰────────────────────❍

╭─❍ 𝐀𝐃𝐃
│ birthday add <UID> <Name> <DD-MM>
│ birthday add @user <DD-MM>
│ Reply + birthday add <DD-MM>
╰──────────────

╭─❍ 𝐃𝐄𝐋𝐄𝐓𝐄
│ birthday delete <UID>
│ Reply + birthday delete
│ birthday rm <UID>
╰──────────────

╭─❍ 𝐋𝐈𝐒𝐓
│ birthday list
╰──────────────

📌 𝐃𝐚𝐭𝐞 𝐅𝐨𝐫𝐦𝐚𝐭:
18-3 = 18 March
05-12 = 5 December

🗄️ 𝐒𝐭𝐨𝐫𝐚𝐠𝐞: 𝐌𝐨𝐧𝐠𝐨𝐃𝐁
🌏 𝐓𝐢𝐦𝐞𝐳𝐨𝐧𝐞: 𝐀𝐬𝐢𝐚/𝐃𝐡𝐚𝐤𝐚`
        );
    },

    onChat: async function ({
        api,
        usersData
    }) {

        await checkBirthdays(
            api,
            usersData
        );
    }
};