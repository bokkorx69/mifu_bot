const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");
const fs = require("fs-extra");
const path = require("path");

const API_URL = "https://xalman-apis.vercel.app/api/pinimg";

async function generatePinterestCanvas(imageObjects, query, page, totalPages) {
  const canvasWidth = 800;
  const canvasHeight = 1600;

  const canvas = createCanvas(canvasWidth, canvasHeight);
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#1e1e1e";
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  ctx.fillStyle = "#ffffff";
  ctx.font = "24px Arial";
  ctx.textAlign = "left";
  ctx.fillText("🔍 Pinterest Searcher", 20, 45);

  ctx.font = "16px Arial";
  ctx.fillStyle = "#b0b0b0";
  ctx.fillText(
    `Search results of "${query}", Showing up to ${imageObjects.length} images.`,
    20,
    75
  );

  const numColumns = 3;
  const padding = 15;
  const columnWidth =
    (canvasWidth - padding * (numColumns + 1)) / numColumns;

  const columnHeights = Array(numColumns).fill(100);

  const loadedPairs = await Promise.all(
    imageObjects.map((obj) =>
      loadImage(obj.url)
        .then((img) => ({
          img,
          originalIndex: obj.originalIndex,
          url: obj.url
        }))
        .catch((e) => {
          console.error(`Failed to load image: ${obj.url}`, e.message);
          return null;
        })
    )
  );

  const successful = loadedPairs.filter((x) => x !== null);

  if (successful.length === 0) {
    ctx.fillStyle = "#ff6666";
    ctx.font = "16px Arial";
    ctx.fillText("No images could be loaded for this page.", 20, 110);

    const outputPath = path.join(
      __dirname,
      "cache",
      `pinterest_page_${Date.now()}.png`
    );

    await fs.ensureDir(path.dirname(outputPath));
    fs.writeFileSync(outputPath, canvas.toBuffer("image/png"));

    return {
      outputPath,
      displayedMap: []
    };
  }

  let displayNumber = 0;
  const displayedMap = [];

  for (let i = 0; i < successful.length; i++) {
    const { img, originalIndex } = successful[i];

    const minHeight = Math.min(...columnHeights);
    const columnIndex = columnHeights.indexOf(minHeight);

    const x =
      padding + columnIndex * (columnWidth + padding);

    const y = minHeight + padding;

    const scale = columnWidth / img.width;
    const scaledHeight = img.height * scale;

    ctx.drawImage(
      img,
      x,
      y,
      columnWidth,
      scaledHeight
    );

    displayNumber++;
    displayedMap.push(originalIndex);

    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(x, y, 50, 24);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText(
      `#${displayNumber}`,
      x + 25,
      y + 12
    );

    ctx.fillStyle = "#b0b0b0";
    ctx.font = "10px Arial";
    ctx.textAlign = "right";
    ctx.textBaseline = "alphabetic";

    ctx.fillText(
      `${img.width} x ${img.height}`,
      x + columnWidth - 6,
      y + scaledHeight - 6
    );

    columnHeights[columnIndex] +=
      scaledHeight + padding;
  }

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 18px Arial";
  ctx.textAlign = "center";

  const footerY =
    Math.max(...columnHeights) + 40;

  ctx.fillText(
    `Pinterest - Page ${page}/${totalPages}`,
    canvasWidth / 2,
    footerY
  );

  const outputPath = path.join(
    __dirname,
    "cache",
    `pinterest_page_${Date.now()}.png`
  );

  await fs.ensureDir(path.dirname(outputPath));

  fs.writeFileSync(
    outputPath,
    canvas.toBuffer("image/png")
  );

  return {
    outputPath,
    displayedMap
  };
}

module.exports = {
  config: {
    name: "pinterest",
    aliases: ["pin", "pic"],
    version: "3.0",
    author: "♡︎ Bokkor x69 ♡︎",
    countDown: 10,
    role: 0,
    shortDescription: "Search Pinterest for images",
    longDescription: "Search Pinterest images using Xalman API",
    category: "Image",
    guide: {
      en:
        "{pn} query -[count]\n" +
        "• {pn} goku -5\n" +
        "• {pn} anime wallpaper"
    }
  },

  ST: async function ({ api, args, message, event }) {
    let processingMessage = null;

    try {
      let count = null;

      const countArg = args.find((arg) =>
        /^-\d+$/.test(arg)
      );

      if (countArg) {
        count = parseInt(
          countArg.slice(1),
          10
        );

        count = Math.min(count, 10);

        args = args.filter(
          (arg) => arg !== countArg
        );
      }

      const query = args.join(" ").trim();

      if (!query) {
        return message.reply(
          "Please provide a search query."
        );
      }

      processingMessage = await message.reply(
        "🔍 Searching on Pinterest..."
      );

      const response = await axios.get(API_URL, {
        params: {
          search: query,
          count: 90
        },
        timeout: 30000
      });

      const allImageUrls =
        response.data?.result || [];

      if (
        !Array.isArray(allImageUrls) ||
        allImageUrls.length === 0
      ) {
        if (processingMessage) {
          await message
            .unsend(processingMessage.messageID)
            .catch(() => {});
        }

        return message.reply(
          `No images found for "${query}".`
        );
      }

      // DIRECT SEND
      if (count) {
        const urls =
          allImageUrls.slice(0, count);

        const cacheDir =
          path.join(__dirname, "cache");

        await fs.ensureDir(cacheDir);

        const attachments = [];

        for (let i = 0; i < urls.length; i++) {
          try {
            const imageUrl =
              typeof urls[i] === "string"
                ? urls[i]
                : urls[i]?.url ||
                  urls[i]?.image ||
                  urls[i]?.src;

            if (!imageUrl) continue;

            const imgRes = await axios.get(
              imageUrl,
              {
                responseType: "arraybuffer",
                timeout: 30000,
                headers: {
                  Referer:
                    "https://www.pinterest.com/"
                }
              }
            );

            const imgPath = path.join(
              cacheDir,
              `pin_${Date.now()}_${i}.jpg`
            );

            await fs.outputFile(
              imgPath,
              imgRes.data
            );

            attachments.push(
              fs.createReadStream(imgPath)
            );
          } catch (e) {
            console.error(
              `Failed to download image ${i + 1}:`,
              e.message
            );
          }
        }

        if (processingMessage) {
          await message
            .unsend(processingMessage.messageID)
            .catch(() => {});
        }

        if (!attachments.length) {
          return message.reply(
            "Failed to download images."
          );
        }

        return message.reply(
          {
            body: `Here are ${attachments.length} image(s) for "${query}":`,
            attachment: attachments
          },
          () => {
            attachments.forEach((att) => {
              if (
                att.path &&
                fs.existsSync(att.path)
              ) {
                fs.removeSync(att.path);
              }
            });
          }
        );
      }

      // CANVAS MODE
      const imagesPerPage = 21;

      const totalPages = Math.ceil(
        allImageUrls.length /
          imagesPerPage
      );

      const startIndex = 0;

      const endIndex = Math.min(
        allImageUrls.length,
        imagesPerPage
      );

      const imagesForPage1 =
        allImageUrls
          .slice(startIndex, endIndex)
          .map((item, idx) => {
            const url =
              typeof item === "string"
                ? item
                : item?.url ||
                  item?.image ||
                  item?.src;

            return {
              url,
              originalIndex:
                startIndex + idx
            };
          })
          .filter((x) => x.url);

      const {
        outputPath: canvasPath,
        displayedMap
      } =
        await generatePinterestCanvas(
          imagesForPage1,
          query,
          1,
          totalPages
        );

      const sentMessage =
        await message.reply({
          body:
            `🖼️ Found ${allImageUrls.length} images for "${query}".\n` +
            `Reply with a number or "next".`,
          attachment:
            fs.createReadStream(canvasPath)
        });

      fs.remove(canvasPath).catch(() => {});

      global.GoatBot.onReply.set(
        sentMessage.messageID,
        {
          commandName: this.config.name,
          author: event.senderID,
          allImageUrls,
          query,
          imagesPerPage,
          currentPage: 1,
          totalPages,
          displayedMap,
          displayCount:
            displayedMap.length
        }
      );

      if (processingMessage) {
        await message
          .unsend(processingMessage.messageID)
          .catch(() => {});
      }

    } catch (error) {
      console.error(
        "Pinterest Error:",
        error.response?.data ||
          error.message
      );

      if (processingMessage) {
        await message
          .unsend(processingMessage.messageID)
          .catch(() => {});
      }

      return message.reply(
        "An error occurred. The API might be down."
      );
    }
  },

  onReply: async function ({
    api,
    event,
    message,
    Reply
  }) {
    try {
      if (!Reply) {
        return message.reply(
          "Session expired. Please run the command again."
        );
      }

      const {
        author,
        allImageUrls,
        query,
        imagesPerPage,
        currentPage,
        totalPages,
        displayedMap,
        displayCount
      } = Reply;

      if (
        event.senderID !== author
      ) return;

      const input =
        (event.body || "")
          .trim()
          .toLowerCase();

      // NEXT PAGE
      if (input === "next") {
        if (
          currentPage >= totalPages
        ) {
          return message.reply(
            "This is the last page."
          );
        }

        const nextPage =
          currentPage + 1;

        const startIndex =
          (nextPage - 1) *
          imagesPerPage;

        const endIndex = Math.min(
          startIndex + imagesPerPage,
          allImageUrls.length
        );

        const imagesForNextPage =
          allImageUrls
            .slice(
              startIndex,
              endIndex
            )
            .map((item, idx) => {
              const url =
                typeof item === "string"
                  ? item
                  : item?.url ||
                    item?.image ||
                    item?.src;

              return {
                url,
                originalIndex:
                  startIndex + idx
              };
            })
            .filter((x) => x.url);

        const processingMessage =
          await message.reply(
            `Loading page ${nextPage}...`
          );

        const {
          outputPath: canvasPath,
          displayedMap:
            nextDisplayedMap
        } =
          await generatePinterestCanvas(
            imagesForNextPage,
            query,
            nextPage,
            totalPages
          );

        const sentMessage =
          await message.reply({
            body:
              `🖼️ Page ${nextPage}/${totalPages}.\n` +
              `Reply with a number or "next".`,
            attachment:
              fs.createReadStream(
                canvasPath
              )
          });

        fs.remove(canvasPath).catch(
          () => {}
        );

        await message
          .unsend(
            processingMessage.messageID
          )
          .catch(() => {});

        global.GoatBot.onReply.set(
          sentMessage.messageID,
          {
            commandName:
              this.config.name,
            author,
            allImageUrls,
            query,
            imagesPerPage,
            currentPage: nextPage,
            totalPages,
            displayedMap:
              nextDisplayedMap,
            displayCount:
              nextDisplayedMap.length
          }
        );

        return;
      }

      // IMAGE NUMBER
      const number =
        parseInt(input, 10);

      if (
        isNaN(number) ||
        number <= 0
      ) {
        return message.reply(
          `Reply with a number or "next".`
        );
      }

      if (
        !Array.isArray(
          displayedMap
        ) ||
        number > displayCount
      ) {
        return message.reply(
          "Invalid image number."
        );
      }

      const originalIndex =
        displayedMap[number - 1];

      if (
        originalIndex == null ||
        originalIndex < 0 ||
        originalIndex >=
          allImageUrls.length
      ) {
        return message.reply(
          "Image not found."
        );
      }

      const item =
        allImageUrls[originalIndex];

      const imageUrl =
        typeof item === "string"
          ? item
          : item?.url ||
            item?.image ||
            item?.src;

      if (!imageUrl) {
        return message.reply(
          "Image URL not found."
        );
      }

      const cacheDir =
        path.join(
          __dirname,
          "cache"
        );

      await fs.ensureDir(
        cacheDir
      );

      const imgRes =
        await axios.get(
          imageUrl,
          {
            responseType:
              "arraybuffer",
            timeout: 30000,
            headers: {
              Referer:
                "https://www.pinterest.com/"
            }
          }
        );

      const imgPath =
        path.join(
          cacheDir,
          `pin_single_${Date.now()}.jpg`
        );

      await fs.outputFile(
        imgPath,
        imgRes.data
      );

      await message.reply(
        {
          body: `Image #${number} ❤️`,
          attachment:
            fs.createReadStream(
              imgPath
            )
        },
        () => {
          if (
            fs.existsSync(imgPath)
          ) {
            fs.removeSync(imgPath);
          }
        }
      );

    } catch (error) {
      console.error(
        "Pinterest Reply Error:",
        error.message
      );

      return message.reply(
        "An error occurred."
      );
    }
  }
};