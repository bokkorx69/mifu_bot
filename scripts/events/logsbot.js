const { getTime } = global.utils;

module.exports = {
	config: {
		name: "logsbot",
		isBot: true,
		version: "2.3.6",
		author: "ST",
		envConfig: {
			allow: true
		},
		category: "events"
	},

	onStart: async ({ usersData, event, api }) => {

		// Only detect when bot is added to a new group
		if (
			event.logMessageType !== "log:subscribe" ||
			!event.logMessageData?.addedParticipants?.some(
				item => item.userFbId == api.getCurrentUserID()
			)
		) {
			return;
		}

		const { author, threadID } = event;

		// Ignore if bot itself caused the event
		if (author == api.getCurrentUserID()) {
			return;
		}

		// Your log group ID
		const LOG_THREAD_ID = "827684216859328";

		try {
			// Get group information
			const threadInfo = await api.getThreadInfo(threadID);

			const groupName =
				threadInfo?.threadName || "Unknown Group";

			// Get the name of the person who added the bot
			let addedBy = "Unknown User";

			try {
				addedBy = await usersData.getName(author);
			} catch (e) {
				addedBy = author;
			}

			// Current time
			const time = getTime("DD/MM/YYYY HH:mm:ss");

			// Log message
			const msg =
`🎀 Bot has been added to a new group 🎀

• Group Name : 💫 ${groupName}✨

• Added By: ${addedBy}

• Group ID : ${threadID}
• Time : ${time}`;

			// Send message to your log group
			await api.sendMessage(msg, LOG_THREAD_ID);

			console.log(
				`[LOGSBOT] Bot added to new group: ${groupName} (${threadID})`
			);

		} catch (err) {
			console.error(
				"[LOGSBOT] Failed to send add-group log:",
				err?.message || err
			);
		}
	}
};