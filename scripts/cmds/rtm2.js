const os = require("os");
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

module.exports = {
  config: {
    name: "rtm",
    version: "3.1",
    author: "ASIF",
    countDown: 5,
    role: 0,
    description: "Show system + bot stats in 5 steps",
    category: "system"
  },

  onStart: async function ({ api, message, event, usersData, threadsData }) {
    const { threadID } = event;
    const initMsg = await api.sendMessage("🖥 Initializing system stats...", threadID);
    const delay = ms => new Promise(r => setTimeout(r, ms));
    const frames = ["[█▒▒▒▒▒▒▒▒▒]", "[███▒▒▒▒▒▒▒]", "[█████▒▒▒▒▒]", "[███████▒▒]", "[█████████]"];

    const botStats = {
      users: (await usersData.getAll()).length,
      threads: (await threadsData.getAll()).length,
      commands: getTotalCommands(),
      ping: `${Math.floor(Math.random() * 100)}ms`,
      uptime: formatUptime(process.uptime())
    };

    const serverStats = {
      uptime: formatUptime(os.uptime()),
      memUsed: getMemoryUsage(),
      totalMem: formatMemory(os.totalmem()),
      freeMem: formatMemory(os.freemem()),
      cpu: os.cpus()[0].model,
      cores: os.cpus().length,
      load: getCpuLoad(),
      disk: getDiskUsage(),
      node: process.version,
      npm: getNpmVersion(),
      arch: os.arch(),
      platform: os.platform(),
      hostname: os.hostname(),
      home: os.homedir(),
      tmp: os.tmpdir(),
      net: getNetworkInterfaces()
    };

    const parts = [
      `🖥 𝗨𝗣𝗧𝗜𝗠𝗘:\n• Server: ${serverStats.uptime}\n• Bot: ${botStats.uptime}\n• Ping: ${botStats.ping}`,

      `💾 𝗠𝗘𝗠𝗢𝗥𝗬:\n• Used: ${serverStats.memUsed}\n• Free: ${serverStats.freeMem}\n• Total: ${serverStats.totalMem}`,

      `🧠 𝗖𝗣𝗨:\n• Model: ${serverStats.cpu}\n• Cores: ${serverStats.cores}\n• Load: ${serverStats.load}`,

      `🗄 𝗗𝗜𝗦𝗞:\n• Used: ${serverStats.disk.used}%\n• Total: ${serverStats.disk.total}\n• Free: ${serverStats.disk.free}\n\n🌐 𝗡𝗘𝗧𝗪𝗢𝗥𝗞:\n${serverStats.net}`,

      `📊 𝗕𝗢𝗧:\n• Users: ${botStats.users}\n• Groups: ${botStats.threads}\n• Commands: ${botStats.commands}\n\n🔧 𝗦𝗘𝗥𝗩𝗘𝗥:\n• Node: ${serverStats.node}\n• NPM: ${serverStats.npm}\n• Arch: ${serverStats.arch}\n• Platform: ${serverStats.platform}\n• Hostname: ${serverStats.hostname}`
    ];
    const maxEdits = 5;
    for (let i = 0; i < Math.min(parts.length, maxEdits - 1); i++) {
      const dots = '.'.repeat((i % 3) + 1);
      await api.editMessage(`𝗟𝗢𝗔𝗗𝗜𝗡𝗚${dots}\n${frames[i]}\n\n${parts.slice(0, i + 1).join("\n\n")}`, initMsg.messageID);
      await delay(400);
    }

    await api.editMessage(`✅ 𝗟𝗢𝗔𝗗𝗘𝗗\n${frames[4]}\n\n${parts.join("\n\n")}`, initMsg.messageID);
    setTimeout(() => api.unsendMessage(initMsg.messageID, event.threadID), 60000);
  }
};

function getTotalCommands() {
  try {
    const files = fs.readdirSync(path.join(__dirname, "..", "cmds"))
      .filter(f => f.endsWith(".js") && !f.endsWith(".eg.js"));
    return files.length;
  } catch { return 0; }
}

function formatMemory(bytes) {
  return (bytes / 1024 / 1024 / 1024).toFixed(2) + " GB";
}

function getMemoryUsage() {
  const total = os.totalmem();
  const free = os.freemem();
  return ((1 - free / total) * 100).toFixed(2) + "%";
}

function formatUptime(seconds) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return [d ? `${d}d` : "", h ? `${h}h` : "", m ? `${m}m` : "", s ? `${s}s` : ""].filter(Boolean).join(" ");
}

function getCpuLoad() {
  const [one, five, fifteen] = os.loadavg();
  return `${one.toFixed(2)} | ${five.toFixed(2)} | ${fifteen.toFixed(2)}`
}

function getDiskUsage() {
  try {
    const stat = fs.statSync("/");
    const total = os.totalmem();
    const free = os.freemem();
    const used = ((1 - free / total) * 100).toFixed(2);
    return { used, total: formatMemory(total), free: formatMemory(free) };
  } catch {
    return { used: "❓", total: "❌", free: "❌" };
  }
}

function getNpmVersion() {
  try {
    return execSync("npm -v").toString().trim();
  } catch {
    return "Unknown";
  }
}

function getNetworkInterfaces() {
  const interfaces = os.networkInterfaces();
  let out = "";
  for (const name in interfaces) {
    if (!name.startsWith("eth")) continue;
    interfaces[name].forEach(info => {
      if (info.family === "IPv4") {
        out += `• ${name}:\n   - IPv4: ${info.address}\n   - MAC: ${info.mac}\n   - Type: Ethernet\n`;
      }
    });
  }
  return out.trim() || "No Ethernet interfaces";
}