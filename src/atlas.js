import { flights, paths, doors, missions, bus, doorOf } from "./map.js";
import { rooms } from "./logic.js";
export function drawMap(c, s) {
  c.width = 900;
  c.height = 580;
  const g = c.getContext("2d"),
    X = (x) => 84 + 10 * x + 240,
    Y = (z) => 94 + z * 10;
  function text(t, x, y, f = "#fff4da", size = 18) {
    g.font = "800 " + size + "px Arial";
    g.fillStyle = f;
    g.textAlign = "center";
    g.fillText(t, x, y);
  }
  g.fillStyle = "#081e24";
  g.fillRect(0, 0, 900, 580);
  for (let [l, r, n, b] of paths) {
    g.fillStyle = "#375153";
    g.fillRect(X(l), Y(n), 10 * (r - l), 10 * (b - n));
  }
  for (let [l, r, z, w] of flights) {
    for (let j = -6; j <= 6; j++) {
      g.fillStyle = "#97b7ab66";
      g.fillRect(X(j), Y(z) - w * 5 + 1, 3, w * 10 - 2);
    }
    text(l + " ↔ " + r, X(0), Y(z) + 5);
  }
  for (let d of doors) {
    let x = X(d.x),
      y = Y(d.z) + (d.south ? -13 : 14),
      k = missions.indexOf(d.id);
    let got = k !== -1 && s.bag.includes(k);
    g.fillStyle = got ? "#79ebcf" : k !== -1 ? "#ffce55" : "#bac2ba";
    g.fillRect(x - 44, y - 15, 88, 30);
    text((got ? "✓ " : "APJ ") + d.id, x, y + 6, "#102528");
  }
  text("BUS", X(bus.x), Y(bus.z) + 11, "#94ffe1", 16);
  text("■   ANSWER CHIT", 686, 182, "#ffce55");
  text("■   CHAI STOP", 672, 214, "#bac2ba");
  text("●   YOU", 639, 246, "#ff8166");
  text("STAIRCASES", X(0), 28, "#7aeacd", 15);
  let p = s.room < 0 ? s : doorOf(rooms[s.room].id);
  g.beginPath();
  g.arc(X(p.x), Y(p.z), 10, 0, 7);
  g.fillStyle = "#ff613e";
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = "white";
  g.stroke();
}
