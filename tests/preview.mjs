import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const b = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  let p = await b.newPage({ viewport: { width: 1024, height: 576 } });
  p.on("pageerror", (e) => {
    console.error(e);
    process.exitCode = 1;
  });
  let snap = async (n) => {
    await p.waitForTimeout(530);
    await p.screenshot({ path: "art/" + n + ".png" });
  };
  await p.addInitScript(() => {
    globalThis.soundChecks = { tones: 0, noise: 0 };
    for (const [fn, key] of [
      ["createOscillator", "tones"],
      ["createBufferSource", "noise"],
    ]) {
      const create = AudioContext.prototype[fn];
      AudioContext.prototype[fn] = function (...a) {
        globalThis.soundChecks[key]++;
        return create.apply(this, a);
      };
    }
  });
  await p.goto(pathToFileURL(resolve("dist/Play.html")).href);
  await snap("menu");
  await snap("wall2");
  await snap("wall3");
  await p.keyboard.press("Enter");
  await snap("hall");
  await p.keyboard.press("m");
  await snap("atlas");
  await p.keyboard.press("m");
  await p.keyboard.down("ArrowRight");
  await p.waitForTimeout(640);
  await p.keyboard.up("ArrowRight");
  const sounds = await p.evaluate(() => globalThis.soundChecks);
  if (!sounds.tones || !sounds.noise)
    throw Error("Audio sources did not start");
  console.log("Audio sources:", sounds);
  await p.keyboard.press("p");
  await p.getByText("On a chai break").waitFor({ timeout: 5000 });
  const zeroAura = () =>
    p
      .locator("#stats")
      .filter({ hasText: /^\u2726 0 Aura/ })
      .waitFor({ timeout: 5000 });
  await p.getByRole("button", { name: /Quit/ }).click();
  await p.getByText("Play again", { exact: true }).click();
  await zeroAura();
  await p.reload();
  await p.getByText(/-300 lifetime Aura/).waitFor({ timeout: 5000 });
  await p.keyboard.press("Enter");
  await zeroAura();
  // Use an in-memory test bundle to take reproducible snapshots in distant areas.
  const script = await build({
    stdin: {
      contents:
        readFileSync("src/main.js", "utf8") +
        "\n globalThis.stopByGuard=()=>Object.assign(s,{room:-1,x:-11,z:-.72,age:0,alarm:.999,grace:0,focus:{},delays:{},decoy:0});globalThis.place=(room,x,z)=>{start();Object.assign(s,{room,x,z,ttl:0,grace:0})}",
      resolveDir: resolve("src"),
    },
    write: false,
    bundle: true,
  });
  await p.goto("about:blank");
  await p.setContent(
    readFileSync("index.html", "utf8").replace("/*STYLES*/", () =>
      readFileSync("src/style.css", "utf8"),
    ),
  );
  await p.addScriptTag({ content: script.outputFiles[0].text });
  for (let [room, x, z, name] of [
    [0, 0, 0, "room"],
    [4, 0, 0, "chai"],
    [3, 0, 0, "large"],
    [-1, 0, -2.79, "stairs"],
    [-1, 12, 10, "link"],
  ]) {
    await p.evaluate((args) => globalThis.place(...args), [room, x, z]);
    await snap(name);
  }
  await p.evaluate(() => globalThis.place(0, -6.71, 0.15));
  await p.getByText("Seat taken", { exact: true }).waitFor({ timeout: 5000 });
  await p.keyboard.press("f");
  if (await p.locator("#seatAction").isEnabled())
    throw Error("occupied seat enabled");
  await snap("taken");
  await p.evaluate(() => globalThis.place(0, 1.56, 4.41));
  await p.getByText("Sit [F]", { exact: true }).waitFor({ timeout: 5000 });
  await p.locator("#seatAction").click();
  await p.getByText("SEATED", { exact: true }).waitFor({ timeout: 5000 });
  await snap("seated");
  await p.keyboard.press("f");
  await p.evaluate(() => globalThis.place(0, 0, 4));
  await p.getByText("“You in yellow!”").waitFor({ timeout: 9000 });
  await snap("caught");
  await p.getByText(/My minus sign/).click();
  await p.getByText("Pass already used").waitFor({ timeout: 5000 });
  for (let i = 1; i <= 3; i++) {
    await p.evaluate(() => globalThis.stopByGuard());
    if (i < 3)
      await p
        .locator("#stats")
        .filter({ hasText: "-" + i + "00 Aura" })
        .waitFor({ timeout: 5000 });
    if (i === 2) await snap("guard");
  }
  await p.getByText("Play again", { exact: true }).waitFor({ timeout: 5000 });
  await p.getByText("Play again", { exact: true }).click();
  await zeroAura();
  await p.evaluate(() => globalThis.stopByGuard());
  await p
    .locator("#stats")
    .filter({ hasText: /^\u2726 -100 Aura/ })
    .waitFor({ timeout: 5000 });
  console.log("Verified Aura on retry, reload and the next guard penalty.");
} finally {
  await b.close();
}
