const fs = require("fs");
const os = require("os");
const moment = require("moment-timezone");

module.exports = {
  config: {
    name: "stats",
    aliases: ["botstats" , "ping"],
    version: "3.1",
    author: "xalman",
    role: 0,
    shortDescription: "Shows total users, groups, uptime and system stats",
    longDescription: "Fetches total users, groups, uptime, and system information.",
    category: "owner"
  },

  onStart: async function({
    api,
    event,
    args,
    usersData,
    threadsData,
    Threads
  }) {
    try {
      const { threadID, messageID } = event;

      const loadingMsg = await api.sendMessage(
`╭───〔 📊 𝗟𝗢𝗔𝗗𝗜𝗡𝗚 〕───╮
│
│ ░░░░░░░░░░ 𝟬%
│
╰─────────────────────`,
        threadID
      );

      const steps = [
        { percent: 20, filled: 2 },
        { percent: 50, filled: 5 },
        { percent: 80, filled: 8 },
        { percent: 100, filled: 10 }
      ];

      for (const step of steps) {
        const bar =
          "█".repeat(step.filled) +
          "░".repeat(10 - step.filled);

        await api.editMessage(
`╭───〔 📊 𝗟𝗢𝗔𝗗𝗜𝗡𝗚 〕───╮
│
│ ${bar} ${step.percent}%
│
╰─────────────────────`,
          loadingMsg.messageID
        );

        await new Promise(resolve =>
          setTimeout(resolve, 400)
        );
      }

      let usersCount = 0;

      if (
        usersData &&
        typeof usersData.getAll === "function"
      ) {
        const allUsers = await usersData.getAll();

        if (Array.isArray(allUsers)) {
          usersCount = allUsers.length;
        } else if (
          allUsers &&
          typeof allUsers === "object"
        ) {
          usersCount = Object.keys(allUsers).length;
        }
      } else if (
        global.users &&
        typeof global.users === "object"
      ) {
        usersCount = Object.keys(global.users).length;
      } else {
        try {
          const raw = fs.readFileSync(
            "./data/users.json",
            "utf8"
          );

          const parsed = JSON.parse(raw);

          usersCount = Array.isArray(parsed)
            ? parsed.length
            : Object.keys(parsed).length;
        } catch (e) {
          usersCount = 0;
        }
      }

      let groupsCount = 0;

      if (
        threadsData &&
        typeof threadsData.getAll === "function"
      ) {
        const allThreads = await threadsData.getAll();

        if (Array.isArray(allThreads)) {
          groupsCount = allThreads.length;
        } else if (
          allThreads &&
          typeof allThreads === "object"
        ) {
          groupsCount = Object.keys(allThreads).length;
        }
      } else if (
        Threads &&
        typeof Threads.getAll === "function"
      ) {
        const all = await Threads.getAll();

        groupsCount = Array.isArray(all)
          ? all.length
          : Object.keys(all || {}).length;
      } else if (
        api &&
        typeof api.getThreadList === "function"
      ) {
        try {
          const list = await new Promise(
            (resolve, reject) => {
              api.getThreadList(
                500,
                null,
                (err, data) => {
                  if (err) return reject(err);
                  resolve(data || []);
                }
              );
            }
          );

          groupsCount = Array.isArray(list)
            ? list.length
            : 0;
        } catch (e) {}
      }

      if (groupsCount === 0) {
        try {
          const raw = fs.readFileSync(
            "./data/threads.json",
            "utf8"
          );

          const parsed = JSON.parse(raw);

          groupsCount = Array.isArray(parsed)
            ? parsed.length
            : Object.keys(parsed || {}).length;
        } catch (e) {}
      }

      const uptime = process.uptime();

      const days = Math.floor(
        uptime / (3600 * 24)
      );

      const hours = Math.floor(
        (uptime % (3600 * 24)) / 3600
      );

      const minutes = Math.floor(
        (uptime % 3600) / 60
      );

      const seconds = Math.floor(
        uptime % 60
      );

      const uptimeString =
        `${days}d ${hours}h ${minutes}m ${seconds}s`;

      const totalMemory = os.totalmem();
      const freeMemory = os.freemem();
      const usedMemory =
        totalMemory - freeMemory;

      const memPercentage =
        ((usedMemory / totalMemory) * 100)
          .toFixed(1);

      const totalMemoryGB =
        (totalMemory / 1024 / 1024 / 1024)
          .toFixed(2);

      const usedMemoryGB =
        (usedMemory / 1024 / 1024 / 1024)
          .toFixed(2);

      const cpuModel =
        os.cpus()[0]?.model
          ?.split("@")[0]
          ?.trim() || "Unknown";

      const cpuCores = os.cpus().length;

      const cpuLoad =
        os.loadavg()[0].toFixed(2);

      const pingStart = Date.now();

      await api.sendMessage("", threadID);

      const pingEnd = Date.now();
      const ping = pingEnd - pingStart;

      const timeBD = moment()
        .tz("Asia/Dhaka")
        .format("DD MMM YYYY, hh:mm:ss A");

      const nodeVersion = process.version;

      const memoryUsage =
        process.memoryUsage();

      const heapUsedMB =
        (memoryUsage.heapUsed /
          1024 /
          1024).toFixed(2);

      const rssMB =
        (memoryUsage.rss /
          1024 /
          1024).toFixed(2);

      const memBarFilled = Math.round(
        (usedMemory / totalMemory) * 10
      );

      const memBarEmpty =
        10 - memBarFilled;

      const memBar =
        "█".repeat(memBarFilled) +
        "░".repeat(memBarEmpty);

      const health =
        memPercentage < 80
          ? "𝗛𝗲𝗮𝗹𝘁𝗵𝘆 🟢"
          : memPercentage < 90
          ? "𝗪𝗮𝗿𝗻𝗶𝗻𝗴 🟡"
          : "𝗛𝗶𝗴𝗵 𝗨𝘀𝗮𝗴𝗲 🔴";

      const msg =
`╭───〔 📊 𝗕𝗢𝗧 𝗦𝗧𝗔𝗧𝗦 〕───╮
│
│ 👤 𝗨𝘀𝗲𝗿𝘀       : ${usersCount}
│ 👥 𝗚𝗿𝗼𝘂𝗽𝘀      : ${groupsCount}
│ 🎀 𝗦𝘁𝗮𝘁𝘂𝘀      : ${health}
│
│ ⏱️ 𝗨𝗽𝘁𝗶𝗺𝗲      : ${uptimeString}
│ 🕒 𝗧𝗶𝗺𝗲        : ${timeBD}
│
├───〔 💾 𝗥𝗔𝗠 〕───
│
│ ${memBar} ${memPercentage}%
│ ${usedMemoryGB} 𝗚𝗕 / ${totalMemoryGB} 𝗚𝗕
│
├───〔 🖥️ 𝗦𝗬𝗦𝗧𝗘𝗠 〕───
│
│ 🖥️ 𝗖𝗣𝗨         : ${cpuModel}
│ ⚙️ 𝗖𝗼𝗿𝗲𝘀       : ${cpuCores}
│ ⚡ 𝗟𝗼𝗮𝗱        : ${cpuLoad}%
│
├───〔 📡 𝗣𝗘𝗥𝗙𝗢𝗥𝗠𝗔𝗡𝗖𝗘 〕───
│
│ 🏓 𝗣𝗶𝗻𝗴        : ${ping}ms
│ 📦 𝗡𝗼𝗱𝗲        : ${nodeVersion}
│ 🧠 𝗛𝗲𝗮𝗽        : ${heapUsedMB}𝗠𝗕
│ 📊 𝗥𝗦𝗦         : ${rssMB}𝗠𝗕
│
╰─────────────────────`;

      return api.editMessage(
        msg,
        loadingMsg.messageID
      );

    } catch (error) {
      console.error(
        "Stats command error:",
        error
      );

      return api.sendMessage(
        "❌ 𝗘𝗿𝗿𝗼𝗿: Unable to fetch bot stats.",
        event.threadID,
        event.messageID
      );
    }
  }
};