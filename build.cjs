const fs = require("fs"),
  bundle = require("esbuild").buildSync({
    entryPoints: ["stadium.js"],
    bundle: true,
    minify: true,
    globalName: "engine",
    write: false,
  }).outputFiles[0].text;
fs.writeFileSync(
  "Play.html",
  fs
    .readFileSync("template.html", "utf8")
    .replace(
      "/*game*/",
      () =>
        bundle +
        "\nconst render=engine.render;\n" +
        fs.readFileSync("game.js", "utf8"),
    ) +
    "<!--" +
    fs.readFileSync("node_modules/three/LICENSE", "utf8") +
    "-->",
);
fs.mkdirSync("dist",{recursive:true});
fs.copyFileSync("Play.html","dist/index.html");
