import { holes, draw, screen, pickSpot, burst } from "./scene.js";
const $ = (s) => document.querySelector(s),
  names = ["GDG", "DevCom", "IEEE", "TDS", "Decode"],
  colors = ["#66ebff", "#ff9370", "#be9aff", "#ffda52", "#68efad"];
const jokes = [
  "Google Developer Group • Your first task is fixing the projector.",
  "Your pull request to join has been merged.",
  "You passed the circuit round. Bring your own extension board.",
  "Your induction speech starts in five minutes.",
  "You cracked the code. Now decode the society WhatsApp group.",
];
let mode = "demo",
  pool = [],
  bag = [],
  count = [],
  score = 0,
  chain = 0,
  time = 30,
  next = 0,
  t = 0,
  muted = false,
  sound,
  best = 0,
  hammerX = 2.28,
  hammerZ = 0.17,
  smash = -1,
  lock = -1;
try {
  best = +localStorage.nsutSmash || 0;
} catch {}
function beep(hz, end, duration = 0.115) {
  if (muted || !window.AudioContext) return;
  sound ??= new AudioContext();
  if (sound.state === "suspended") sound.resume();
  const o = sound.createOscillator(),
    v = sound.createGain(),
    n = sound.currentTime;
  o.type = "triangle";
  o.frequency.setValueAtTime(hz, n);
  o.frequency.exponentialRampToValueAtTime(end, n + duration);
  v.gain.setValueAtTime(0.25, n);
  v.gain.exponentialRampToValueAtTime(0.001, n + duration);
  o.connect(v).connect(sound.destination);
  o.start();
  o.stop(n + duration);
}
function resize() {
  $("main").style.transform =
    "translate(-50%,-50%) scale(" +
    Math.min(innerWidth / 1280, innerHeight / 800) +
    ")";
}
onresize = resize;
resize();
$("#rows").innerHTML = names
  .map(
    (n, i) =>
      '<div class="row" style="color:' +
      colors[i] +
      '"><span>' +
      n +
      '</span><div class="bar"><i style="background:currentColor"></i></div><b>0</b></div>',
  )
  .join("");

let roundAura = 0,
  lifetime = 0,
  recruited = new Set(),
  newClub = false;
try {
  const data = JSON.parse(localStorage.getItem("whacAura") || "{}");
  if (Number.isSafeInteger(data.total)) lifetime = data.total;
  if (Array.isArray(data.clubs)) recruited = new Set(data.clubs);
} catch {}
const signed = (n) => (n > 0 ? "+" + n : String(n));
function stats() {
  $("#aura").textContent = signed(roundAura);
  $("#aura").style.color = roundAura < 0 ? "#ff9370" : "#ffda52";
  $("#bank").textContent =
    "Lifetime Aura  " + lifetime + "   •   " + recruited.size + "/5 societies";

  $("#score").textContent = score;
  $("#streak").textContent = chain;
  $("#best").textContent =
    "Best " + best + " pts   •   P to pause   •   M for sound";
  document.querySelectorAll(".row").forEach((r, i) => {
    r.lastChild.textContent = count[i] || 0;
    r.querySelector("i").style.width =
      (100 * (count[i] || 0)) / Math.max(5, ...count) + "%";
  });
}
const jibes = [
  ["Junior, Google the answer. I did.", "Your first task? Fix APJ Wi-Fi."],
  [
    "Bhai, you missed the pull request.",
    "Four years of experience for a fresher, please.",
  ],
  ["Junior, bring a multimeter. And chai.", "That swing had zero potential."],
  ["Defend your attendance in 30 seconds.", "Point of order! You missed me."],
  ["Wrong answer on test case 1, junior.", "Time limit exceeded. Again."],
];
let lastTalk = -5,
  speaker,
  serial = 0;
function talk(h, line) {
  speaker = h;
  lastTalk = t;
  const el = $("#quip");
  el.firstElementChild.textContent = names[h.id] + "  /  SENIOR";
  el.firstElementChild.style.color = colors[h.id];
  el.lastElementChild.textContent = line;
}
function show(h, id, duration) {
  h.id = id;
  h.age = 0;
  h.life = duration;
  h.down = 0;
  h.set(id, names[id], colors[id]);
  if (mode === "run" && t - lastTalk > 3.2) talk(h, jibes[id][serial++ % 2]);
}
function clear() {
  for (const h of holes) {
    h.life = h.down = 0;
    h.id = -1;
    h.age = 0;
  }
}

let task = null,
  challengeIndex = 0,
  wins = 0,
  feedbackUntil = 0;
function shuffled(list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function issueChallenge() {
  clear();
  const order = shuffled(pool).slice(0, 3 + challengeIndex);
  task = { order, index: 0, until: t + 4.5, bonus: challengeIndex ? 100 : 60 };
  challengeIndex++;
  const places = shuffled(holes);
  pool.forEach((id, i) => show(places[i], id, Infinity));
  beep(330, 920, 0.26);
  renderChallenge();
}
function renderChallenge() {
  const el = $("#challenge");
  el.hidden = false;
  el.innerHTML =
    "<strong>SENIOR CHALLENGE  " +
    challengeIndex +
    "  /  HIT IN ORDER</strong><span>" +
    task.order
      .map(
        (id, i) =>
          '<b style="color:' +
          colors[id] +
          ";opacity:" +
          (i < task.index ? 0.45 : 1) +
          '">' +
          (i < task.index ? "✓ " : "") +
          names[id] +
          "</b>",
      )
      .join(" → ") +
    "</span><strong>+" +
    task.bonus +
    " AURA</strong><i></i>";
}
function resolveChallenge(success, reason) {
  if (success) {
    roundAura += task.bonus;
    wins++;
    beep(620, 1460, 0.35);
  }
  const el = $("#challenge");
  el.textContent = success
    ? "Senior impressed!  +" + task.bonus + " Aura"
    : reason + "  •  No bonus this time!";
  feedbackUntil = t + 1.45;
  task = null;
  next = 0;
  for (const h of holes) if (h.life > 0) h.life = 0.16;
}
function challengeHit(id) {
  if (!task) return;
  if (task.order[task.index] !== id)
    return resolveChallenge(false, "Out of order, junior!");
  task.index++;
  if (task.index === task.order.length) resolveChallenge(true);
  else renderChallenge();
}

function start() {
  task = null;
  challengeIndex = wins = feedbackUntil = 0;
  $("#challenge").hidden = true;
  clear();
  pool = [0, 1, 2, 3, 4];
  bag = [];
  count = pool.map(() => 0);
  roundAura = 0;
  newClub = false;
  score = chain = 0;
  time = 30;
  next = 0;
  mode = "run";
  lock = smash = -1;
  $("#go").textContent = "Pause • P";
  $("#veil").hidden = true;
  $("#toast").textContent = "";
  stats();
  beep(400, 810);
}
function dialog(tag, title, reason, action, color = "#ffce45") {
  $("#veil").hidden = false;
  $("#tag").textContent = tag;
  $("h2").textContent = title;
  $("h2").style.color = color;
  $("#reason").textContent = reason;
  $("#summary").textContent =
    "Round Aura " +
    signed(roundAura) +
    "  •  Lifetime " +
    lifetime +
    (newClub ? "  •  First recruitment +100" : "");

  $("#again").textContent = action;
  $("#tally").textContent = names
    .map((n, i) => n + " " + count[i])
    .join("   ·   ");
}
function end(id) {
  if (mode === "end") return;
  newClub = id >= 0 && !recruited.has(names[id]);
  if (newClub) {
    roundAura += 100;
    recruited.add(names[id]);
  }
  lifetime += roundAura;
  try {
    localStorage.setItem(
      "whacAura",
      JSON.stringify({ total: lifetime, clubs: [...recruited] }),
    );
  } catch {}

  mode = "end";
  best = Math.max(best, score);
  try {
    localStorage.nsutSmash = best;
  } catch {}
  stats();
  $("#go").textContent = "Play again";
  $("#toast").textContent = "";
  dialog(
    "NSUT  /  " + score + " POINTS  /  " + wins + " OF 2 CHALLENGES",
    id < 0 ? "No hits yet" : "Welcome to " + names[id] + "!",
    id < 0 ? "Hit the key below a mole while it is up." : jokes[id],
    "Play again • Enter",
    colors[id],
  );
  beep(id < 0 ? 190 : 440, id < 0 ? 70 : 1200, 0.36);
}
function finish() {
  task = null;
  $("#challenge").hidden = true;
  const max = Math.max(...count);
  pool = pool.filter((i) => count[i] === max);
  if (!max) return end(-1);
  if (pool.length === 1) return end(pool[0]);
  mode = "tie";
  clear();
  hammerX = 2.28;
  hammerZ = 0.17;
  $("#toast").textContent = "TIE BREAK  /  Next hit wins!";
  const spots = [
    [3, 5],
    [3, 4, 5],
    [0, 2, 6, 8],
    [0, 2, 4, 6, 8],
  ][pool.length - 2];
  for (let s of spots)
    show(
      holes[s],
      pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
      Infinity,
    );
}
function toggle() {
  if (mode === "demo" || mode === "end") return start();
  if (mode === "paused") {
    mode = previous;
    $("#veil").hidden = true;
    $("#go").textContent = "Pause • P";
  } else {
    previous = mode;
    mode = "paused";
    $("#go").textContent = "Resume";
    dialog(
      "NSUT / ARCADE",
      "Paused",
      "Hit +10 Aura, miss −5. Every fifth consecutive hit adds 25. First recruitment per society adds 100. Most hits wins.",
      "Resume • Enter",
    );
  }
}
let previous;
$("#again").onclick = $("#go").onclick = toggle;
$("#mute").onclick = () => {
  muted = !muted;
  $("#mute").textContent = muted ? "Sound off" : "Sound on";
  beep(410, 680);
};
function hit(h) {
  if (!["run", "tie"].includes(mode) || t < lock) return;
  lock = t + 0.105;
  smash = t;
  hammerX = h.x;
  hammerZ = h.z;
  if (h.life > 0) {
    h.life = 0;
    h.down = 0.18;
    burst(h, t);
    if (h === speaker && t - lastTalk < 1.6)
      talk(h, "Arre! Senior ki bhi attendance lagao!");
    chain++;
    roundAura += chain % 5 === 0 ? 35 : 10;
    count[h.id]++;
    challengeHit(h.id);
    let add = 10 + Math.min(10, chain - 1) * 2;
    score += add;
    beep(185, 70);
    beep(460 + chain * 12, 890, 0.16);
    const a = document.createElement("div");
    a.className = "pop";
    a.style.cssText =
      "left:" +
      (screen(h)[0] - 15) +
      "px;top:" +
      (screen(h)[1] - 57) +
      "px;color:" +
      colors[h.id];
    a.textContent = "+" + add;
    $("main").append(a);
    setTimeout(() => a.remove(), 650);
    if (mode === "tie") return end(h.id);
  } else {
    chain = 0;
    roundAura -= 5;
    challengeHit(-1);
    beep(145, 56);
  }
  stats();
}
onkeydown = (e) => {
  if (e.repeat) return;
  const k = e.key.toUpperCase();
  if (k === "ENTER" || k === " ") {
    e.preventDefault();
    toggle();
  } else if (k === "P" || k === "ESCAPE") {
    if (mode !== "demo" && mode !== "end") toggle();
  } else if (k === "M") $("#mute").click();
  else {
    let h = holes.find((a) => a.key === k);
    if (h) hit(h);
  }
};
onblur = () => {
  if (mode === "run" || mode === "tie") toggle();
};
function pointer(e, press) {
  const r = $("canvas").getBoundingClientRect(),
    x = ((e.clientX - r.left) / r.width - 0.5) * 11,
    z = ((e.clientY - r.top) / r.height - 0.5) * 12.5;
  const h = pickSpot(x * 80 + 440, z * 64 + 400);
  if (press && h) hit(h);
  else if (t - smash > 0.18) {
    hammerX = h ? h.x + 0.42 : x;
    hammerZ = h ? h.z + 0.28 : z + 0.5;
  }
}
$("canvas").onpointermove = (e) => pointer(e, false);
$("canvas").onpointerdown = (e) => pointer(e, true);
function step(dt) {
  if (mode === "paused" || mode === "end") return;
  t += dt;
  if (mode === "demo" && t - lastTalk > 3.1) {
    const h = holes[(serial % 5) * 2];
    talk(h, jibes[h.id][serial++ % 2]);
  }
  if (mode === "run") {
    time = Math.max(0, time - dt);
    $("#clock").textContent = time.toFixed(1);
    next -= dt;
    if (!time) {
      finish();
      if (mode === "tie") lock = t + 0.28;
    } else if (task) {
      if (t >= task.until) resolveChallenge(false, "Time up!");
      else
        $("#challenge i").style.transform =
          "scaleX(" + (task.until - t) / 4.5 + ")";
    } else if (time <= [22, 10][challengeIndex]) issueChallenge();
    else if (next <= 0) {
      const available = holes.filter((h) => h.life <= 0 && h.down <= 0);
      if (!bag.length) bag = pool.slice();
      const odds = bag.filter(
        (id) => !holes.some((h) => h.life > 0 && h.id === id),
      );
      const choices = odds.length ? odds : bag,
        id = choices[Math.floor(Math.random() * choices.length)];
      bag.splice(bag.indexOf(id), 1);
      show(
        available[Math.floor(Math.random() * available.length)],
        id,
        0.86 + time * 0.029,
      );
      next = 0.32 + time * 0.012;
    }
  }
  if (!task && t >= feedbackUntil) $("#challenge").hidden = true;
  holes.forEach((h, i) => {
    h.age += dt;
    if (h.life > 0 && h.life <= dt && mode === "run" && t - lastTalk > 2.15)
      talk(h, jibes[h.id][serial++ % 2]);
    h.life -= dt;
    h.down = Math.max(0, h.down - dt);
    const up = h.life > 0,
      scale = up ? Math.min(1, h.age * 9, h.life * 9) : h.down / 0.18;
    h.body.visible = scale > 0;
    if (scale > 0) {
      h.body.scale.set(1 + 0.12 * (1 - scale), scale, 1);
      h.body.position.y = 0.26 + scale * (0.07 + 0.06 * Math.sin(t * 5 + i));
      const tease =
        up && ((h === speaker && t - lastTalk < 2) || h.life < 0.36);
      h.paws[1].position.y = tease ? 0.02 + 0.22 * Math.sin(t * 19) : -0.419;
      h.paws[1].position.x = tease ? 0.79 : 0.615;
      h.eyes.forEach(
        (m) =>
          (m.scale.y =
            (m.scale.x > 0.04 ? 0.105 : 0.023) *
            ((t + i * 0.3) % 2.92 < 0.12 ? 0.1 : 1)),
      );
      h.face.position.y =
        0.77 +
        0.095 * Math.sin(t * 6 + i) +
        0.17 * Math.sin(Math.min(1, h.age * 3.2) * Math.PI);
      h.face.position.x = tease ? 0.14 * Math.sin(t * 9) : 0;
      h.face.rotation.z = Math.sin(t * 3 + i) * 0.12;
      h.face.rotation.y = Math.cos(t * 2 + i) * 0.16;
    }
    h.light.scale.setScalar(
      task && up && task.order[task.index] === h.id
        ? 1.09 + 0.05 * Math.sin(t * 17)
        : 1,
    );
    h.light.visible = up || h.down > 0;
    h.cap.position.y = 0.24 - (h.down > 0 ? 0.09 : 0);
  });
  draw(
    hammerX,
    hammerZ,
    Math.max(0, 1 - Math.abs(t - smash - 0.075) / 0.095),
    t,
    mode === "demo",
  );
}
clear();
stats();
[0, 2, 4, 6, 8].forEach((n, i) => show(holes[n], i, Infinity));
let last = performance.now();
function frame(now) {
  step(Math.min(1, (now - last) / 1000));
  last = now;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
