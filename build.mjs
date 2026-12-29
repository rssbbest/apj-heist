import { build } from "esbuild";
import { copyFileSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
const read = (p) => readFileSync(p, "utf8");
const out = await build({
  entryPoints: ["src/main.js"],
  bundle: true,
  minify: true,
  write: false,
});
const html = read("index.html")
  .replace("/*STYLES*/", () => read("src/style.css"))
  .replace("/*CODE*/", () =>
    out.outputFiles[0].text.replaceAll("</script", "<\\/script"),
  );
mkdirSync("dist", { recursive: true });
writeFileSync(
  "dist/Play.html",
  html + "<!--" + read("node_modules/three/LICENSE") + "-->",
);
copyFileSync("dist/Play.html", "dist/index.html");
