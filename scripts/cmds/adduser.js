"use strict";

const { findUid } = global.utils;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

module.exports = {
    config: {
        name: "add",
        version: "1.7",
        author: "NTKhang × Bokkor x69",
        countDown: 5,
        role: 1,
        description: {
            vi: "Thêm thành viên vào box chat của bạn",
            en: "𝐀𝐝𝐝 𝐮𝐬𝐞𝐫 𝐭𝐨 𝐛𝐨𝐱 𝐜𝐡𝐚𝐭 𝐨𝐟 𝐲𝐨𝐮"
        },
        category: "𝐛𝐨𝐱 𝐜𝐡𝐚𝐭",
        guide: {
            en: "{pn} [𝐥𝐢𝐧𝐤 𝐩𝐫𝐨𝐟𝐢𝐥𝐞 | 𝐮𝐢𝐝] 𝐨𝐫 𝐫𝐞𝐩𝐥𝐲 𝐭𝐨 𝐚 𝐮𝐬𝐞𝐫 𝐦𝐞𝐬𝐬𝐚𝐠𝐞"
        }
    },

    langs: {
        vi: {
            alreadyInGroup: "Đã có trong nhóm",
            successAdd: "- Đã thêm thành công %1 thành viên vào nhóm",
            failedAdd: "- Không thể thêm %1 thành viên vào nhóm",
            approve: "- Đã thêm %1 thành viên vào danh sách phê duyệt",
            invalidLink: "Vui lòng nhập link facebook hợp lệ",
            cannotGetUid: "Không thể lấy được uid của người dùng này",
            linkNotExist: "Profile url này không tồn tại",
            cannotAddUser: "Bot bị chặn tính năng hoặc người dùng này chặn người lạ thêm vào nhóm"
        },

        en: {
            alreadyInGroup: "𝐀𝐥𝐫𝐞𝐚𝐝𝐲 𝐢𝐧 𝐠𝐫𝐨𝐮𝐩",

            successAdd:
                "✅ - 𝐒𝐮𝐜𝐜𝐞𝐬𝐬𝐟𝐮𝐥𝐥𝐲 𝐚𝐝𝐝𝐞𝐝 %1 𝐦𝐞𝐦𝐛𝐞𝐫𝐬 𝐭𝐨 𝐭𝐡𝐞 𝐠𝐫𝐨𝐮𝐩",

            failedAdd:
                "❌ - 𝐅𝐚𝐢𝐥𝐞𝐝 𝐭𝐨 𝐚𝐝𝐝 %1 𝐦𝐞𝐦𝐛𝐞𝐫𝐬 𝐭𝐨 𝐭𝐡𝐞 𝐠𝐫𝐨𝐮𝐩",

            approve:
                "⏳ - 𝐀𝐝𝐝𝐞𝐝 %1 𝐦𝐞𝐦𝐛𝐞𝐫𝐬 𝐭𝐨 𝐭𝐡𝐞 𝐚𝐩𝐩𝐫𝐨𝐯𝐚𝐥 𝐥𝐢𝐬𝐭",

            invalidLink:
                "𝐏𝐥𝐞𝐚𝐬𝐞 𝐞𝐧𝐭𝐞𝐫 𝐚 𝐯𝐚𝐥𝐢𝐝 𝐟𝐚𝐜𝐞𝐛𝐨𝐨𝐤 𝐥𝐢𝐧𝐤",

            cannotGetUid:
                "𝐂𝐚𝐧𝐧𝐨𝐭 𝐠𝐞𝐭 𝐮𝐢𝐝 𝐨𝐟 𝐭𝐡𝐢𝐬 𝐮𝐬𝐞𝐫",

            linkNotExist:
                "𝐓𝐡𝐢𝐬 𝐩𝐫𝐨𝐟𝐢𝐥𝐞 𝐮𝐫𝐥 𝐝𝐨𝐞𝐬 𝐧𝐨𝐭 𝐞𝐱𝐢𝐬𝐭",

            cannotAddUser:
                "𝐁𝐨𝐭 𝐢𝐬 𝐛𝐥𝐨𝐜𝐤𝐞𝐝 𝐨𝐫 𝐭𝐡𝐢𝐬 𝐮𝐬𝐞𝐫 𝐛𝐥𝐨𝐜𝐤𝐞𝐝 𝐬𝐭𝐫𝐚𝐧𝐠𝐞𝐫𝐬 𝐟𝐫𝐨𝐦 𝐚𝐝𝐝𝐢𝐧𝐠 𝐭𝐨 𝐭𝐡𝐞 𝐠𝐫𝐨𝐮𝐩"
        }
    },

    onStart: async function ({
        message,
        api,
        event,
        args,
        threadsData,
        getLang
    }) {
        try {
            const threadData = await threadsData.get(event.threadID);

            const members = threadData?.members || [];
            const adminIDs = threadData?.adminIDs || [];
            const approvalMode = threadData?.approvalMode || false;

            const botID = api.getCurrentUserID();

            const targetList = [...args];

            if (
                event.type === "message_reply" &&
                event.messageReply?.senderID
            ) {
                targetList.push(event.messageReply.senderID);
            }

            if (!targetList.length) {
                return message.reply(
                    "❌ Please provide a Facebook profile link, UID, or reply to a user's message."
                );
            }

            const success = [];
            const approval = [];
            const failed = [];

            const addFailed = (item, reason) => {
                failed.push({
                    item: String(item),
                    reason: reason || getLang("cannotAddUser")
                });
            };

            const fbRegex =
                /^(?:https?:\/\/)?(?:www\.)?(?:facebook\.com|fb\.com|m\.facebook\.com|facebook\.me)\/.+/i;

            for (const item of targetList) {
                const input = String(item).trim();

                if (!input) {
                    continue;
                }

                let uid = null;

                try {
                    /*
                     * UID
                     */
                    if (/^\d+$/.test(input)) {
                        uid = input;
                    }

                    /*
                     * Facebook profile URL
                     */
                    else if (fbRegex.test(input)) {
                        for (let i = 0; i < 10; i++) {
                            try {
                                uid = await findUid(input);

                                if (uid) {
                                    break;
                                }
                            }

                            catch (err) {
                                if (
                                    err?.name === "SlowDown" ||
                                    err?.name === "CannotGetData"
                                ) {
                                    await sleep(1000);
                                    continue;
                                }

                                if (err?.name === "InvalidLink") {
                                    addFailed(
                                        input,
                                        getLang("invalidLink")
                                    );
                                }

                                else if (err?.name === "LinkNotExist") {
                                    addFailed(
                                        input,
                                        getLang("linkNotExist")
                                    );
                                }

                                else {
                                    addFailed(
                                        input,
                                        err?.message ||
                                        getLang("cannotGetUid")
                                    );
                                }

                                break;
                            }
                        }

                        if (!uid) {
                            if (
                                !failed.some(
                                    x => x.item === input
                                )
                            ) {
                                addFailed(
                                    input,
                                    getLang("cannotGetUid")
                                );
                            }

                            continue;
                        }
                    }

                    /*
                     * Invalid input
                     */
                    else {
                        addFailed(
                            input,
                            getLang("invalidLink")
                        );

                        continue;
                    }

                    /*
                     * Check if already in group
                     */
                    const alreadyInGroup = members.some(
                        member =>
                            String(member.userID) === String(uid) &&
                            member.inGroup
                    );

                    if (alreadyInGroup) {
                        addFailed(
                            input,
                            getLang("alreadyInGroup")
                        );

                        continue;
                    }

                    /*
                     * Add user
                     */
                    console.log(
                        `[ADD] Trying to add UID: ${uid} to thread: ${event.threadID}`
                    );

                    const result = await api.addUserToGroup(
                        uid,
                        event.threadID
                    );

                    /*
                     * Debug response
                     */
                    console.log(
                        "[ADD DEBUG]",
                        JSON.stringify(result, null, 2)
                    );

                    /*
                     * API returned a result
                     */
                    if (result && result.success === true) {
                        if (
                            approvalMode === true &&
                            !adminIDs.includes(botID)
                        ) {
                            approval.push(uid);
                        } else {
                            success.push(uid);
                        }
                    }

                    else {
                        console.log(
                            `[ADD] API did not confirm success for UID: ${uid}`
                        );

                        addFailed(
                            input,
                            getLang("cannotAddUser")
                        );
                    }

                }

                catch (err) {
                    console.error(
                        `[ADD ERROR] UID: ${uid || input}`,
                        err
                    );

                    let reason = getLang("cannotAddUser");

                    if (err?.name === "InvalidLink") {
                        reason = getLang("invalidLink");
                    }

                    else if (err?.name === "CannotGetData") {
                        reason = getLang("cannotGetUid");
                    }

                    else if (err?.name === "LinkNotExist") {
                        reason = getLang("linkNotExist");
                    }

                    else if (err?.message) {
                        reason = err.message;
                    }

                    addFailed(
                        input,
                        reason
                    );
                }

                await sleep(500);
            }

            /*
             * Final response
             */
            let msg = "";

            if (success.length) {
                msg += `${getLang(
                    "successAdd",
                    success.length
                )}\n`;
            }

            if (approval.length) {
                msg += `${getLang(
                    "approve",
                    approval.length
                )}\n`;
            }

            if (failed.length) {
                msg += `${getLang(
                    "failedAdd",
                    failed.length
                )}`;

                for (const item of failed) {
                    msg += `\n    + ${item.item}: ${item.reason}`;
                }
            }

            if (!msg) {
                msg = "❌ Nothing was added.";
            }

            return message.reply(msg);

        }

        catch (err) {
            console.error(
                "[ADD CMD FATAL ERROR]",
                err
            );

            return message.reply(
                `❌ Failed: ${err?.message || "Unknown error"}`
            );
        }
    }
};