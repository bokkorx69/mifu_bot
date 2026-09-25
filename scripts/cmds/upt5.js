const os = require("os");
const process = require("process");
const { intervalToDuration } = require("date-fns");

module.exports = {
  config: {
    name: "up5",
    version: "3.1",
    author: "Rexy",
    countDown: 5,
    role: 0,
    usePrefix: true,
    description: "Show bot and server uptime information",
    category: "utility",
    guide: {
      en: "{pn}"
    }
  },

  onStart: async ({ message, usersData, threadsData, api, event }) => {
    try {
      // ─────────────────────────────
      // PING
      // ─────────────────────────────
      const startTime = Date.now();

      // ─────────────────────────────
      // UPTIME
      // ─────────────────────────────
      const formatUptime = (seconds) => {
        const duration = intervalToDuration({
          start: 0,
          end: Math.floor(seconds * 1000)
        });

        return `${duration.days || 0}d ${duration.hours || 0}h ${duration.minutes || 0}m ${duration.seconds || 0}s`;
      };

      const serverUptime = formatUptime(os.uptime());
      const botUptime = formatUptime(process.uptime());

      // ─────────────────────────────
      // SYSTEM
      // ─────────────────────────────
      const cpus = os.cpus();

      const cpuModel =
        cpus.length && cpus[0].model
          ? cpus[0].model.replace(/\s+/g, " ").trim().toUpperCase()
          : "UNKNOWN CPU";

      const cores = cpus.length;

      // ─────────────────────────────
      // MEMORY
      // ─────────────────────────────
      const totalMemory = os.totalmem();
      const freeMemory = os.freemem();
      const usedMemory = totalMemory - freeMemory;
      const botMemory = process.memoryUsage().rss;

      const toGB = (bytes) =>
        `${(bytes / (1024 ** 3)).toFixed(2)} GB`;

      const toMB = (bytes) =>
        `${(bytes / (1024 ** 2)).toFixed(2)} MB`;

      // ─────────────────────────────
      // DATABASE
      // ─────────────────────────────
      let totalUsers = 0;
      let totalThreads = 0;

      try {
        totalUsers = (await usersData.getAll()).length;
      } catch {}

      try {
        totalThreads = (await threadsData.getAll()).length;
      } catch {}

      // ─────────────────────────────
      // DATE & TIME
      // ─────────────────────────────
      const now = new Date();

      const pad = (num) =>
        String(num).padStart(2, "0");

      const year = now.getFullYear();
      const month = pad(now.getMonth() + 1);
      const day = pad(now.getDate());

      let hours = now.getHours();
      const minutes = pad(now.getMinutes());
      const seconds = pad(now.getSeconds());

      const ampm = hours >= 12 ? "PM" : "AM";

      hours = hours % 12 || 12;
      hours = pad(hours);

      const dateTime =
        `${year}-${month}-${day} ${hours}:${minutes}:${seconds} ${ampm}`;

      // ─────────────────────────────
      // FINAL PING
      // ─────────────────────────────
      const ping = Date.now() - startTime;

      const pingStatus =
        ping <= 100
          ? "[✅](https://static.xx.fbcdn.net/images/emoji.php/v9/t33/1/16/2705.png)"
          : ping <= 300
            ? "[⚠️](https://static.xx.fbcdn.net/images/emoji.php/v9/tdc/1/16/26a0.png)"
            : "[❌](https://static.xx.fbcdn.net/images/emoji.php/v9/tdd/1/16/274c.png)";

      // ─────────────────────────────
      // MESSAGE
      // ─────────────────────────────
      const uptimeMessage = `
[⏱️](https://static.xx.fbcdn.net/images/emoji.php/v9/tb5/1/16/23f1.png) UPTIME
━━━━━━━━━━━━━━━━
• Server: ${serverUptime}
• Bot: ${botUptime}
• Ping: ${ping}ms ${pingStatus}

[🖥](https://static.xx.fbcdn.net/images/emoji.php/v9/t81/1/16/1f5a5.png) SYSTEM
━━━━━━━━━━━━━━━━
• Platform: ${os.platform()}
• Arch: ${os.arch()}
• CPU: ${cpuModel}
• Cores: ${cores}

[💾](https://static.xx.fbcdn.net/images/emoji.php/v9/tf/1/16/1f4be.png) MEMORY
━━━━━━━━━━━━━━━━
• Total: ${toGB(totalMemory)}
• Used: ${toGB(usedMemory)}
• Free: ${toGB(freeMemory)}
• Bot: ${toMB(botMemory)}

[📊](https://static.xx.fbcdn.net/images/emoji.php/v9/taa/1/16/1f4ca.png) DATABASE
━━━━━━━━━━━━━━━━
• Users: ${totalUsers}
• Threads: ${totalThreads}

[❗](https://static.xx.fbcdn.net/images/emoji.php/v9/t50/1/16/2757.png) NODE: ${process.version}

[🕒](https://static.xx.fbcdn.net/images/emoji.php/v9/taa/1/16/1f552.png) ${dateTime}
      `.trim();

      // ─────────────────────────────
      // SEND NORMAL MESSAGE
      // ─────────────────────────────
      await message.reply(uptimeMessage);

      // ─────────────────────────────
      // SEND FIRE EFFECT SEPARATELY
      // ─────────────────────────────
      if (api && typeof api.sendEffect === "function") {
        api.sendEffect(
          "🔥 UPTIME",
          event.threadID,
          "FIRE",
          (err, data) => {
            if (err) {
              console.error("Uptime Effect Error:", err);
            } else {
              console.log("🔥 Uptime FIRE effect sent:", data);
            }
          }
        );
      }

    } catch (error) {
      console.error("Uptime Command Error:", error);

      return message.reply(
        "[❌](https://static.xx.fbcdn.net/images/emoji.php/v9/tdd/1/16/274c.png) Failed to get uptime information."
      );
    }
  }
};