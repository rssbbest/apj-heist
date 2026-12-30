const fs = require("fs");
const code = require("esbuild").buildSync({
  entryPoints: ["game.js"],
  bundle: true,
  minify: true,
  write: false,
  legalComments: "inline",
}).outputFiles[0].text;
fs.writeFileSync(
  "Play.html",
  fs
    .readFileSync("template.html", "utf8")
    .replace("/*bundle*/", () => code.replace(/<\/script/gi, "<\\/script")) +
    "<!--" +
    fs.readFileSync("node_modules/three/LICENSE", "utf8") +
    "-->",
);
fs.mkdirSync("dist", { recursive: true });
fs.copyFileSync("Play.html", "dist/index.html");
