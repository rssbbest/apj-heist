const fs = require("fs"),
  assert = require("node:assert/strict"),
  { chromium } = require("playwright-core");
(async () => {
  const b = await chromium.launch({
    channel: "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1024, height: 640 } });
    p.on("pageerror", (e) => console.error(e));
    await p.goto(
      require("url").pathToFileURL(require("path").resolve("Play.html")).href,
    );
    await p.waitForTimeout(750);
    await p.screenshot({ path: "cabinet.png" });
    const src =
      fs.readFileSync("game.js", "utf8") +
      ";window.fixture=a=>{start();count=a;stats();finish()};window.pick=()=>{const h=holes.find(h=>h.life>0);return {...h,x:screen(h)[0],z:screen(h)[1]}};";
    const js = require("esbuild").buildSync({
      stdin: { contents: src, resolveDir: process.cwd() },
      bundle: true,
      write: false,
    }).outputFiles[0].text;
    await p.goto("about:blank");
    await p.setContent(fs.readFileSync("template.html", "utf8"));
    await p.addScriptTag({ content: js });
    for (let [a, name] of [
      [[0, 0, 0, 0, 0], "No hits yet"],
      [[1, 1, 6, 2, 3], "Welcome to IEEE!"],
    ]) {
      await p.evaluate((a) => fixture(a), a);
      assert.equal(await p.locator("h2").innerText(), name);
    }
    for (let n = 2; n <= 5; n++) {
      await p.evaluate(
        (n) => fixture(Array.from({ length: 5 }, (_, i) => +(i < n))),
        n,
      );
      await p.waitForTimeout(450);
      const h = await p.evaluate(() => {
        let { x, z, id, key } = pick();
        return { x, z, id, key };
      });
      if (n % 2) await p.keyboard.press(h.key.toLowerCase());
      else await p.mouse.click(h.x * 0.8, h.z * 0.8);
      assert.equal(
        await p.locator("h2").innerText(),
        "Welcome to " + ["GDG", "DevCom", "IEEE", "TDS", "Decode"][h.id] + "!",
      );
    }
    console.log("Zero, winner, 2-5 way ties, keyboard and mouse passed");
  } finally {
    await b.close();
  }
})();
