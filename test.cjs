const { chromium } = require("playwright-core");
(async () => {
  let b = await chromium.launch({
    channel: "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    let p = await b.newPage({ viewport: { width: 1024, height: 640 } });
    p.on("pageerror", (e) => console.error(e.message));
    await p.goto(
      require("url").pathToFileURL(require("path").resolve("Play.html")).href,
    );
    await p.waitForTimeout(900);
    await p.screenshot({ path: "cabinet.png" });
    await p.keyboard.press("Enter");
    for (let k of "qweasdzxcqweasdzxc") {
      await p.keyboard.press(k);
      await p.waitForTimeout(160);
    }
    await p.screenshot({ path: "playing.png" });
    await p.keyboard.press("p");
    console.log(await p.locator("article").innerText());
    await p.keyboard.press("Enter");
    await p.waitForFunction(
      () =>
        !document.querySelector("#veil").hidden ||
        document.querySelector("#toast").textContent.includes("TIE"),
      null,
      { timeout: 55000 },
    );
    if (await p.locator("#veil").isHidden())
      for (let k of "asdzxcqwe") {
        await p.keyboard.press(k);
        await p.waitForTimeout(190);
      }
    console.log(await p.locator("article").innerText());
    await p.keyboard.press("Enter");
    console.log("reset", await p.locator("#score").innerText());
  } finally {
    await b.close();
  }
})();
