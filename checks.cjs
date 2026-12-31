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
      ";window.beginChallenge=()=>{start();time=22;step(.01)};window.nextKey=()=>holes.find(h=>h.life>0&&h.id===task.order[task.index]).key;window.skip=()=>{time=10;step(.01)};window.expire=()=>step(4.6);window.auraTrial=()=>{start();for(let i=0;i<5;i++){show(holes[0],0,1);lock=-1;hit(holes[0])}lock=-1;hit(holes[1]);finish();end(0)};window.fixture=a=>{start();count=a;stats();finish()};window.pick=()=>{const h=holes.find(h=>h.life>0);return {...h,x:screen(h)[0],z:screen(h)[1]}};";
    const js = require("esbuild").buildSync({
      stdin: { contents: src, resolveDir: process.cwd() },
      bundle: true,
      write: false,
    }).outputFiles[0].text;
    await p.route("https://arcade.test/", (route) =>
      route.fulfill({ contentType: "text/html", body: "<html></html>" }),
    );
    await p.goto("https://arcade.test/");
    await p.setContent(fs.readFileSync("template.html", "utf8"));
    await p.addScriptTag({ content: js });

    await p.evaluate(() => beginChallenge());
    await p.waitForTimeout(420);
    await p.screenshot({ path: "challenge.png" });
    await p.keyboard.press("p");
    await p.keyboard.press("Enter");
    for (let n = 0; n < 7; n++) {
      if (n === 3) await p.evaluate(() => skip());
      await p.waitForTimeout(210);
      await p.keyboard.press(await p.evaluate(() => nextKey().toLowerCase()));
    }
    assert.equal(await p.locator("#aura").textContent(), "+255");
    await p.evaluate(() => {
      beginChallenge();
      expire();
    });
    assert.match(await p.locator("#challenge").textContent(), /Time up/);
    await p.evaluate(() => beginChallenge());
    let wrong = await p.evaluate(() => (nextKey() === "Q" ? "w" : "q"));
    await p.keyboard.press(wrong);
    assert.match(await p.locator("#challenge").textContent(), /Out of order/);
    console.log("Both challenges, pause, timeout and wrong order passed");
    await p.evaluate(() => auraTrial());
    assert.equal(await p.locator("#aura").textContent(), "+170");
    await p.keyboard.press("Enter");
    assert.equal(await p.locator("#aura").textContent(), "0");
    assert.match(await p.locator("#bank").textContent(), /170/);
    await p.reload();
    await p.setContent(fs.readFileSync("template.html", "utf8"));
    await p.addScriptTag({ content: js });
    await p.evaluate(() => auraTrial());
    assert.equal(await p.locator("#aura").textContent(), "+70");
    assert.match(await p.locator("#bank").textContent(), /240/);
    console.log(
      "Aura hit, streak, miss, first recruitment, reset and reload passed",
    );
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
