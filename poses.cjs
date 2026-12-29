const { chromium } = require("playwright-core");
(async () => {
  const b = await chromium.launch({
    channel: "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 960, height: 540 } });
    p.on("pageerror", (e) => console.log(e.message));
    await p.goto(
      require("url").pathToFileURL(require("path").resolve("Play.html")).href,
    );
    await p.keyboard.press("1");
    await p.keyboard.press("Enter");
    await p.evaluate(() => {
      paused = true;
      window.requestAnimationFrame = () => {};
    });
    await p.waitForTimeout(350);
    for (const [kind, height, line, a] of [
      ["FAST", 0.83, 1, 0],
      ["FAST", 0.83, 1, 0.095],
      ["BOUNCER", 1.58, -1, 0.095],
      ["YORKER", 0.2, 0, 0.095],
      ["OFF SPIN", 0.83, 1, 0.34],
    ]) {
      await p.evaluate(
        ([kind, height, line, a]) => {
          ballInfo = {
            kind,
            height,
            line,
            spin: kind.includes("SPIN"),
            bounce: 0.72,
            kmh: 140,
          };
          paused = false;
          mode = a ? "replay" : "live";
          age = a || 0.4;
          aim = line;
          hit = 6;
          msg = "SIX!";
          draw();
        },
        [kind, height, line, a],
      );
      await p.screenshot({ path: "pose" + kind + a + ".png" });
    }
  } finally {
    await b.close();
  }
})();
