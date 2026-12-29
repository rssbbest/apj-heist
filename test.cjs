const { chromium } = require("playwright-core");
(async () => {
  let b = await chromium.launch({
    channel: "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    for (let key of ["2", "1", "3"]) {
      let p = await b.newPage({ viewport: { width: 960, height: 540 } });
      p.on("pageerror", (e) => console.error(e.message));
      p.setDefaultTimeout(10000);
      await p.goto(
        require("url").pathToFileURL(require("path").resolve("Play.html")).href,
      );
      await p.waitForTimeout(700);
      let press = (k) => p.keyboard.press(k);
      if (key === "3") await p.screenshot({ path: "menu.png" });
      await press(key);
      await press("Enter");
      let start = Date.now();
      if (key === "3") {
        await p.keyboard.down("Space");
        await p.waitForFunction(() => race.coins >= 2);
        await p.screenshot({ path: "track.png" });
        await p.keyboard.up("Space");
        await p.keyboard.down("ArrowLeft");
        await p.waitForFunction(() => race.grass && race.v < 5);
        await p.keyboard.up("ArrowLeft");
        console.log(await p.evaluate(() => [race.coins, race.v, race.grass]));
        await p.keyboard.down("ArrowRight");
        await p.waitForFunction(() => race.r >= 38.7);
        await p.keyboard.up("ArrowRight");
        await press("p");
        await p.waitForFunction(() => paused);
        await press("p");
        let steering = "";
        while (await p.evaluate(() => mode === "live")) {
          const delta = await p.evaluate(() => {
            let next = race.tokens.find((q) => q.a > race.a + 0.045);
            return (next?.r ?? 39.5) - race.r;
          });
          let key =
            Math.abs(delta) < 0.84
              ? ""
              : delta > 0
                ? "ArrowRight"
                : "ArrowLeft";
          if (key !== steering) {
            if (steering) await p.keyboard.up(steering);
            if (key) await p.keyboard.down(key);
            steering = key;
          }
          await p.waitForTimeout(65);
        }
        console.log(
          await p.evaluate(() => [
            msg,
            race.points,
            race.students.filter((q) => q.passed).length,
          ]),
        );
        await p.close();
        continue;
      }
      await p.waitForFunction(
        () =>
          age >
          (sport === "football" ? 0.65 : runup) +
            speed * (sport === "football" ? 0.28 : 0.92),
      );
      let side = await p.evaluate(() =>
        sport === "football" ? dir : ballInfo.line,
      );
      await press(["ArrowLeft", "Space", "ArrowRight"][side + 1]);
      await p.waitForFunction(() => mode === "replay");
      console.log(key, Date.now() - start, await p.evaluate(() => msg));
      await p.waitForFunction(() => mode === "live");
      console.log("cycle ms", Date.now() - start);
      await p.screenshot({
        path: key === "1" ? "cricket.png" : "football.png",
      });
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
