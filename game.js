const c = document.querySelector("#hud"),
  g = c.getContext("2d");
g.scale(1.5, 1.5);
const ink = "#102738",
  cream = "#fff9e6",
  lime = "#dcff63",
  orange = "#ff8752",
  blue = "#2264cd";
function box(x, y, w, h, f, r = 0) {
  g.fillStyle = f;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}
function line(x, y, u, v, f, w = 2) {
  g.strokeStyle = f;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(u, v);
  g.stroke();
}
function oval(x, y, r, h, f) {
  g.fillStyle = f;
  g.beginPath();
  g.ellipse(x, y, r, h, 0, 0, 7);
  g.fill();
}
function txt(s, x, y, n = 18, f = cream) {
  g.font = "900 " + n + "px Arial";
  g.textAlign = "center";
  g.fillStyle = f;
  g.fillText(s, x, y);
}
function poly(a, f) {
  g.fillStyle = f;
  g.beginPath();
  for (let i = 0; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]);
  g.fill();
}
function button(x, y, w, t, col = lime) {
  box(x, y, w, 52, col, 12);
  txt(t, x + w / 2, y + 33, 19, ink);
}
let t = 0,
  mode = "menu",
  sport,
  stage,
  runs,
  balls,
  age = 0,
  speed = 1,
  hit,
  aim,
  blocked,
  msg,
  dir = 0,
  high,
  dive,
  saves,
  extra,
  stops,
  paid,
  paused = false,
  aura = 0,
  audio;
try {
  aura = +localStorage.matchDay || 0;
} catch {}
function sound(f) {
  try {
    audio ??= new AudioContext();
    let a = audio.createOscillator(),
      b = audio.createGain();
    a.frequency.value = f;
    a.frequency.exponentialRampToValueAtTime(f * 0.45, audio.currentTime + 0.2);
    b.gain.value = 0.17;
    b.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.22);
    a.connect(b);
    b.connect(audio.destination);
    a.start();
    a.stop(audio.currentTime + 0.23);
  } catch {}
}
let race,
  held = {},
  touchKeys = new Map();
function newRace() {
  race = {
    a: 0,
    r: 39.5,
    v: 0,
    step: 0,
    distance: 0,
    time: 42,
    points: 0,
    coins: 0,
    chain: 0,
    slow: 0,
    energy: 100,
    flash: 0,
    text: "",
    boost: false,
    side: 0,
    tokens: Array.from({ length: 72 }, (_, i) => ({
      a: ((i + 1) * Math.PI * 2) / 74,
      r: [39.5, 37, 41.8, 42.6, 38.65, 36.6][Math.floor(i / 4) % 6],
    })),
    students: Array.from({ length: 20 }, (_, i) => ({
      a: 0.33 + Math.floor(i / 2) * 0.599,
      base: 36.3 + ((i * 3 + Math.floor(i / 2)) % 6) * 1.22,
      r: 0,
      speed: 0.039 + 0.018 * (i % 3),
    })),
  };
  for (let q of race.students) q.r = q.base;
  held = {};
  touchKeys.clear();
}
function raceStep(dt) {
  const a = race,
    down = (...ks) =>
      ks.some((k) => held[k] || [...touchKeys.values()].includes(k));
  let steer = Number(down("d", "arrowright")) - Number(down("a", "arrowleft"));
  a.side += (steer - a.side) * Math.min(1, dt * 14);
  a.r = Math.max(8, Math.min(44.5, a.r + dt * a.side * 7.7));
  a.grass = a.r < 35 || a.r > 43.96;
  a.boost =
    down(" ", "w", "arrowup") && a.energy > 1 && !a.grass && a.slow <= 0;
  a.energy = Math.min(100, Math.max(0, a.energy + dt * (a.boost ? -31 : 9)));
  a.slow -= dt;
  a.flash -= dt;
  a.time -= dt;
  const target = a.slow > 0 ? 2 : a.grass ? 3.3 : a.boost ? 15.6 : 10.8;
  a.v += (target - a.v) * Math.min(1, dt * 7);
  const delta =
    (dt * a.v) /
    (Math.max(33, a.r) * Math.hypot(Math.sin(a.a), 1.32 * Math.cos(a.a)));
  a.a += delta;
  a.distance += a.v * dt;
  a.step += a.v * dt * 1.68;
  for (let q of a.students) {
    q.a += q.speed * dt;
    q.r = q.base + 0.55 * Math.sin(t * 2 + q.base);
    if (
      !q.passed &&
      Math.abs(q.a - a.a) * a.r < 0.7 &&
      Math.abs(q.r - a.r) < 0.82
    ) {
      q.passed = true;
      a.time -= 1.5;
      a.slow = 0.72;
      a.chain = 0;
      a.v = 1.8;
      a.text = "Society stall!  −1.5s";
      a.flash = 1;
      sound(112);
    }
  }
  for (let q of a.tokens)
    if (
      !q.taken &&
      Math.abs(q.a - a.a) * a.r < 1.02 &&
      Math.abs(q.r - a.r) < 1.14
    ) {
      q.taken = true;
      a.coins++;
      a.chain++;
      let pts = a.chain % 5 === 0 ? 50 : 10;
      a.points += pts;
      a.text = pts === 50 ? "Streak!  +50" : "+" + pts;
      a.flash = 0.44;
      sound(690 + (a.chain % 5) * 93);
      a.energy = Math.min(100, a.energy + 4);
    }
  if (a.time <= 0 || a.a >= Math.PI * 2) {
    let win = a.time > 0 && a.coins >= 15;
    finish(win);
    msg = win ? "NSUT Track Star" : a.time <= 0 ? "Time up!" : "Need 15 coins!";
  }
}
function raceHud() {
  const a = race;
  box(0, 0, 960, 58, ink);
  txt("NSUT   /   TRACK", 107, 35, 19, lime);
  txt(a.coins + " / 15 coins", 320, 35, 21, "#ffd657");
  txt(a.points + " PTS", 504, 35, 19);
  txt(
    Math.max(0, a.time).toFixed(1) + "s",
    727,
    35,
    23,
    a.time < 8 ? orange : cream,
  );
  button(861, 0, 90, paused ? "▶" : "Ⅱ");
  box(19, 76, 202, 66, ink, 12);
  txt(
    "LAP    " +
      Math.min(100, Math.floor((100 * a.a) / (Math.PI * 2))) +
      "%     •     " +
      a.v.toFixed(1) +
      " m/s",
    120,
    104,
    15,
  );
  box(34, 118, 172, 8, "#516574", 4);
  box(34, 118, a.energy * 1.72, 8, lime, 4);
  oval(880, 149, 64, 79, "#102738dd");
  g.strokeStyle = "#ef9875";
  g.lineWidth = 7;
  g.beginPath();
  g.ellipse(880, 149, 43, 57, 0, 0, 7);
  g.stroke();
  for (let q of a.students)
    oval(
      880 + q.r * 1.09 * Math.cos(q.a),
      149 - q.r * 1.44 * Math.sin(q.a),
      2,
      2,
      cream,
    );
  oval(
    880 + a.r * 1.09 * Math.cos(a.a),
    149 - a.r * 1.44 * Math.sin(a.a),
    6,
    6,
    lime,
  );
  if (a.flash > 0 || a.grass || a.boost) {
    box(327, 83, 306, 40, ink, 10);
    txt(
      a.grass ? "Off track • grass slows you" : a.flash > 0 ? a.text : "SPRINT",
      480,
      110,
      18,
      a.grass ? orange : lime,
    );
  }
  for (let [x, label] of [
    [24, "←  Left"],
    [756, "Right  →"],
    [390, "Sprint  [Space]"],
  ])
    button(x, 465, 180, label, x === 390 ? lime : cream);
  if (mode === "live" && !paused) return;
  box(143, 148, 674, 273, ink, 22);
  txt(
    paused ? "Race paused" : mode === "end" ? msg : "The last lap",
    480,
    204,
    39,
    lime,
  );
  txt(
    mode === "end"
      ? a.coins + " coins   •   " + a.points + " points   •   " + paid + " Aura"
      : "One lap. Grab 15 coins in 42 seconds. Bumps cost 1.5s.",
    480,
    251,
    19,
  );
  txt(
    "Auto-run • A/D to steer • Hold Space to sprint • Grass slows you",
    480,
    293,
    16,
  );
  button(
    252,
    327,
    225,
    paused ? "Resume" : mode === "end" ? "Retry" : "Run   [Enter]",
  );
  button(493, 327, 215, "Sports menu", cream);
}

function start(k) {
  if (k === "running") newRace();
  sport = k;
  stage = extra = stops = saves = paid = 0;
  paused = false;
  level();
}
function level() {
  runs = balls = 0;
  mode = "ready";
  age = 0;
  dive = null;
  blocked = aim = 0;
}

let ballInfo, gesture, over;
const runup = 0.285;
function bowl() {
  const types = ["FAST", "OFF SPIN", "LEG SPIN", "YORKER", "BOUNCER", "SWING"];
  if (!balls) {
    over = [
      [0, 1, 0, 2, 3, 4],
      [2, 0, 1, 4, 3, 5],
      [5, 3, 4, 1, 0, 2],
    ][stage];
    for (let i = 5; i > 2; i--) {
      const j = 2 + Math.floor(Math.random() * (i - 1));
      [over[i], over[j]] = [over[j], over[i]];
    }
    if (stage === 2) {
      over = [5, 3, 4, ...over.filter((n) => n !== 4 && n !== 3 && n !== 5)];
    }
    if (Math.random() < 0.5) [over[0], over[1]] = [over[1], over[0]];
  }
  const kind = types[over[balls]];
  const spin = kind.includes("SPIN"),
    line =
      kind === "OFF SPIN"
        ? 1
        : kind === "LEG SPIN"
          ? -1
          : kind === "YORKER"
            ? 0
            : Math.random() < 0.5
              ? -1
              : 1;
  const kmh = Math.round(
    (spin ? 87 : kind === "SWING" ? 122 : 136) + stage * 5 + Math.random() * 10,
  );
  return {
    kind,
    spin,
    line,
    kmh,
    bounce:
      kind === "YORKER" ? 0.94 : kind === "BOUNCER" ? 0.48 : spin ? 0.59 : 0.75,
    height: kind === "BOUNCER" ? 1.58 : kind === "YORKER" ? 0.2 : 0.83,
  };
}
function delivery() {
  gesture = null;

  mode = "live";
  age = 0;
  hit = null;
  dive = null;
  msg = "";
  aim = 0;
  blocked = stage ? (Math.random() < 0.5 ? -1 : 1) : 0;
  dir = Math.floor(Math.random() * 3) - 1;
  high = Math.random() < 0.5;

  if (sport === "cricket") {
    ballInfo = bowl();
    speed = 65 / ballInfo.kmh;
    if (blocked === ballInfo.line) blocked = -blocked;
  } else speed = 0.65 - balls * 0.035;
}
function act(side = 0, loft = false) {
  if (paused) return;
  if (sport === "running") {
    if (mode === "end") newRace();
    mode = "live";
    return;
  }
  if (mode === "ready") {
    delivery();
    return;
  }
  if (mode === "next") {
    stage++;
    level();
    delivery();
    return;
  }
  if (mode === "end") {
    start(sport);
    return;
  }
  if (mode !== "live" || hit !== null) return;
  if (sport === "football") {
    if (dive === null) {
      dive = side;
      sound(290);
    }
    return;
  }
  aim = side;

  const offset = age - runup - speed,
    error = Math.abs(offset);
  const matched = aim === ballInfo.line,
    wrong = aim * ballInfo.line < 0;
  const perfect = error < (loft ? 0.069 : 0.088),
    good = error < (loft ? 0.124 : 0.155);
  hit = wrong
    ? 0
    : perfect
      ? matched
        ? loft || error < 0.055
          ? 6
          : 4
        : loft
          ? 4
          : 2
      : good
        ? matched
          ? 4
          : 1
        : error < 0.21 && !loft
          ? 1
          : 0;
  if (hit && blocked && aim === blocked) {
    hit = 0;
    stops++;
    msg = stage === 1 ? "Dog takes the ball. Again." : "Offside! Wrong sport.";
  } else
    msg = wrong
      ? "Wrong side! Read the turn."
      : hit === 6
        ? loft
          ? "MAXIMUM! Over APJ!"
          : "SIX! Sweet spot!"
        : hit === 4
          ? "FOUR! Through the gap!"
          : hit
            ? "+" + hit + "  •  " + (matched ? "Quick single" : "Inside edge")
            : offset < 0
              ? "Too early!"
              : "Too late!";
  settle();
}
function settle() {
  mode = "replay";
  age = 0;
  balls++;
  sound(hit ? 690 : 160);
  if (sport === "cricket") runs += hit;
  else saves += hit;
}
function finish(win) {
  mode = "end";
  msg = win
    ? sport === "football"
      ? "The Wall of Dwarka"
      : "Ground Ka Raja"
    : stops >= 3
      ? "Lost to a Dog"
      : "So close. Rematch?";
  let k = "won_" + sport;
  paid = win ? 500 : -300;
  try {
    if (win && localStorage[k]) paid = 100;
    if (win) localStorage[k] = "yes";
    localStorage.matchDay = aura + paid;
  } catch {}
  aura += paid;
}
function tick(dt) {
  if (paused) return;
  t += dt;
  age += dt;
  if (sport === "running" && mode === "live") return raceStep(dt);
  if (mode === "live") {
    if (sport === "cricket" && age > runup + speed + 0.21) {
      hit = 0;
      msg = "Dot ball. Bat on airplane mode?";
      settle();
    }
    if (sport === "football" && age >= 0.65 + speed) {
      hit = Number(dive === dir);
      msg = hit
        ? "SAVED! Hands of steel."
        : dive === null
          ? "Frozen like the NSUT Wi-Fi."
          : "Goal! He read your mind.";
      settle();
    }
  } else if (mode === "replay" && age > (sport === "cricket" ? 0.49 : 0.72)) {
    if (sport === "football") {
      if (balls === 5) finish(saves >= 3);
      else delivery();
    } else if (runs >= 13 + stage * 4) {
      extra += runs - 13 - stage * 4;
      if (stage === 2) finish(true);
      else mode = "next";
    } else if (balls === 6) finish(false);
    else delivery();
  }
}
function draw() {
  g.clearRect(0, 0, 960, 540);
  render({
    ballInfo,
    runup,
    race,
    mode,
    sport,
    t,
    age,
    speed,
    stage,
    blocked,
    dir,
    high,
    dive,
    hit,
    aim,
  });
  if (mode === "menu") {
    box(0, 0, 960, 540, "#0c243854");
    box(210, 65, 540, 403, "#0c2236f2", 24);
    txt("N S U T    /    S P O R T S   C O M P L E X", 480, 121, 15, lime);
    txt("MATCH DAY", 480, 205, 72);
    txt("One ground. Three sports. Zero free periods.", 480, 243, 18);
    ["CRICKET", "FOOTBALL", "TRACK"].forEach((name, i) => {
      button(
        225 + i * 175,
        280,
        160,
        i + 1 + " / " + name,
        [lime, orange, cream][i],
      );
      txt(
        ["Three run chases", "Penalty saves", "Coin rush"][i],
        305 + 175 * i,
        365,
        16,
      );
    });
    txt("✦   " + aura + "  AURA", 480, 430, 19, lime);
    return;
  }
  if (sport === "running") {
    raceHud();
    return;
  }
  let bat = sport === "cricket",
    target = 13 + stage * 4;
  if (mode === "live") {
    if (bat) {
      let p = Math.max(0, (age - runup) / speed);
      const { kind, kmh, line } = ballInfo;
      box(298, 67, 364, 62, ink, 12);
      txt(
        kind +
          "  /  " +
          kmh +
          " km/h   " +
          ["← LEFT", "↑ STRAIGHT", "RIGHT →"][line + 1],
        480,
        92,
        17,
        lime,
      );
      box(318, 105, 324, 10, "#667685", 5);
      box(
        562 - (244 * 0.155) / speed,
        105,
        Math.min(80, (244 * 0.155) / speed) * 2,
        10,
        orange,
        4,
      );
      box(562 - (244 * 0.088) / speed, 103, (488 * 0.088) / speed, 14, lime, 5);
      oval(Math.min(642, 318 + 244 * p), 110, 8, 8, cream);
      if (blocked) {
        let x = 480 + blocked * 323;
        box(x - 70, 184, 140, 34, ink, 8);
        txt("BLOCKED", x, 207, 16, orange);
      }
    } else {
      box(330, 66, 300, 40, ink, 9);
      txt(
        age < 0.65
          ? "Watch the kick…"
          : dive === null
            ? "DIVE NOW!"
            : "Committed!",
        480,
        93,
        18,
        lime,
      );
    }
  }
  box(0, 0, 960, 56, ink);
  txt(
    bat ? "CRICKET   /   LEVEL " + (stage + 1) : "FOOTBALL   /   GK",
    144,
    36,
    19,
    lime,
  );
  txt(
    bat ? runs + " / " + target + " RUNS" : saves + " / 3 SAVES",
    456,
    36,
    23,
  );
  txt(
    (bat ? "BALL " : "SHOT ") +
      Math.min(bat ? 6 : 5, balls + (mode === "replay" ? 0 : 1)) +
      " / " +
      (bat ? 6 : 5),
    717,
    36,
  );
  button(861, 0, 90, paused ? "▶" : "Ⅱ");
  if (mode === "live" || mode === "replay") {
    for (let j = 0; j < 3; j++)
      button(
        155 + j * 220,
        480,
        210,
        [
          bat ? "←  Hit left" : "←  Dive left",
          bat ? "Space   Straight" : "Space   Centre",
          bat ? "Hit right  →" : "Dive right  →",
        ][j],
        j === 1 ? cream : lime,
      );
    if (mode === "replay") {
      box(198, 168, 564, 65, ink, 16);
      txt(msg, 480, 209, 24, hit ? lime : orange);
    }
  }
  if (paused || ["ready", "next", "end"].includes(mode)) {
    box(0, 0, 960, 540, "#07172377");
    box(154, 98, 652, 345, ink, 22);
    let end = mode === "end",
      next = mode === "next";
    txt(
      paused
        ? "Time out"
        : end
          ? msg
          : next
            ? "Target reached!"
            : bat
              ? "Chase " + target + " in 6 balls"
              : "Save 3 of 5 penalties",
      480,
      177,
      38,
      lime,
    );
    txt(
      paused
        ? "The clock is stopped."
        : end
          ? (bat ? runs + " runs this level" : saves + " saves") +
            "    /    " +
            (paid > 0 ? "+" : "") +
            paid +
            " Aura"
          : next
            ? runs + " runs in " + balls + " balls"
            : bat
              ? "Follow the arrow. Hit when the dot reaches green."
              : "Wait for the kick. Watch which way the ball moves.",
      480,
      230,
      19,
    );
    txt(
      paused
        ? "Press P to return."
        : end
          ? paid > 0
            ? "Campus legend."
            : "The NSUT batch group has the replay."
          : next
            ? "Next target: " + (target + 4) + " runs"
            : bat
              ? [
                  "Swipe up for power, tap a side or use ← / Space / →.",
                  "A dog wants the ball. Avoid the blocked side.",
                  "Football invasion! Watch for pace changes.",
                ][stage]
              : "← / Space / → or tap a side. One dive per shot.",
      480,
      271,
      17,
    );
    button(
      252,
      327,
      225,
      paused
        ? "Resume"
        : end
          ? "Retry"
          : next
            ? "Next level"
            : "Start   [Enter]",
    );
    button(493, 327, 215, "Sports menu", cream);
  }
}
function input(side) {
  if (paused) {
    paused = false;
    return;
  }
  act(side);
}
onkeydown = (e) => {
  if (e.repeat) return;
  let k = e.key.toLowerCase();
  if (mode === "menu") {
    if (k === "3") start("running");
    if (k === "1" || k === "2" || k === "enter")
      start(k === "2" ? "football" : "cricket");
    return;
  }
  if (
    sport === "running" &&
    mode === "live" &&
    !paused &&
    k !== "escape" &&
    k !== "p"
  ) {
    held[k] = true;
    return;
  }
  if (k === "escape") {
    mode = "menu";
    paused = false;
  } else if (k === "p") paused = !paused;
  else if (["a", "arrowleft", "d", "arrowright", " ", "enter"].includes(k))
    input(
      k === "a" || k === "arrowleft"
        ? -1
        : k === "d" || k === "arrowright"
          ? 1
          : 0,
    );
};
c.onpointerdown = (e) => {
  let r = c.getBoundingClientRect(),
    x = ((e.clientX - r.left) * 960) / r.width,
    y = ((e.clientY - r.top) * 540) / r.height;
  if (mode === "menu") {
    if (y >= 278 && y < 340 && x >= 225 && x <= 735)
      start(x < 393 ? "cricket" : x < 568 ? "football" : "running");
    return;
  }
  if (x > 855 && y < 62) {
    paused = !paused;
    return;
  }
  if (paused || !["live", "replay"].includes(mode)) {
    if (y >= 325 && y <= 386) {
      if (x > 490) {
        mode = "menu";
        paused = false;
      } else input(0);
    }
    return;
  }
  if (sport === "running") {
    c.setPointerCapture(e.pointerId);
    touchKeys.set(e.pointerId, x < 330 ? "a" : x > 630 ? "d" : " ");
    return;
  }

  if (sport === "cricket" && mode === "live" && y < 470) {
    gesture = { id: e.pointerId, x, y };
    c.setPointerCapture(e.pointerId);
    return;
  }
  input(x < 370 ? -1 : x > 590 ? 1 : 0);
};

c.onpointerup = (e) => {
  if (!gesture || gesture.id !== e.pointerId) return;
  const { x, y } = gesture;
  gesture = null;
  if (mode !== "live" || sport !== "cricket") return;
  const r = c.getBoundingClientRect(),
    dx = ((e.clientX - r.left) * 960) / r.width - x,
    dy = y - ((e.clientY - r.top) * 540) / r.height;
  act(
    Math.hypot(dx, dy) < 22
      ? x < 370
        ? -1
        : x > 590
          ? 1
          : 0
      : Math.abs(dx) > Math.max(18, dy * 0.38)
        ? Math.sign(dx)
        : 0,
    dy > 34,
  );
};
c.onpointercancel = () => (gesture = null);
onkeyup = (e) => delete held[e.key.toLowerCase()];
c.onlostpointercapture = (e) => touchKeys.delete(e.pointerId);
onblur = () => {
  held = {};
  touchKeys.clear();
  if (mode === "live") paused = true;
};
let last = 0;
function loop(now) {
  for (let dt = Math.min(0.26, (now - last) / 1000); dt > 0; dt -= 1 / 60)
    tick(Math.min(dt, 1 / 60));
  last = now;
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
