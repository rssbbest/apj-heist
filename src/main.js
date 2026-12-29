import { Foley } from "./sound.js";
const fx = new Foley();
import { createView } from "./view.js";
import {
  guardCost,
  runAura,
  seatTarget,
  pickup,
  plead,
  sit,
  rooms,
  action,
  fresh,
  tick,
  use,
  answer,
  reward,
  distract,
  note,
  clamp,
} from "./logic.js";
import { doorOf, height, bus, waypoint } from "./map.js";
import { drawMap } from "./atlas.js";
const $ = (id) => document.getElementById(id);
let view;
try {
  view = createView($("world"));
} catch (e) {
  $("panel").innerText =
    "This game needs WebGL 2. Enable graphics acceleration in Chrome or Edge.";
  throw e;
}
let s = fresh(),
  keys = {},
  ax = 0,
  az = 0,
  pointer,
  profile = { wins: 0, best: 0, aura: 0 },
  sound,
  audio = true,
  returnTo,
  previous = "title";
const key = "nsut.chits.v1";
try {
  profile = JSON.parse(localStorage.getItem(key)) || profile;
} catch {}
function blip(hz, d = 0.14) {
  if (!audio) return;
  try {
    sound ??= new AudioContext();
    const a = sound.createOscillator(),
      v = sound.createGain();
    a.type = "triangle";
    a.frequency.value = hz;
    v.gain.value = 0.128;
    v.gain.exponentialRampToValueAtTime(0.001, sound.currentTime + d);
    a.connect(v);
    v.connect(sound.destination);
    a.start();
    a.stop(sound.currentTime + d);
  } catch {}
}
function clearInput() {
  keys = {};
  ax = az = 0;
  pointer = null;
  $("nub").style.transform = "";
}
function show(mode, head, content, buttons, foot = "") {
  s.mode = mode;
  clearInput();
  $("hud").hidden = true;
  $("screen").hidden = false;
  $("screen").className = mode;
  $("panel").innerHTML = "<small>" + head + "</small>" + content;
  for (let [txt, fn] of buttons) {
    const b = document.createElement("button");
    b.textContent = txt;
    b.onclick = fn;
    if ($("panel").querySelector("button")) b.className = "alt";
    $("panel").appendChild(b);
  }
  $("panel").insertAdjacentHTML("beforeend", foot);
}
function title() {
  s = fresh();
  show(
    "title",
    "NSUT   /   THE MULTIVERSE     •     APJ",
    "<h1>Chit<br><b>Happens</b></h1><p>Four chits. Three ID checks. One last bus.<br>Your class rep insists this counts as group study.</p>",
    [
      ["Start heist   →", start],
      ["Campus map", atlas],
      ["How to play", help],
    ],
    '<p class="fine"><b>✦ ' +
      profile.aura +
      " lifetime Aura</b> &nbsp; / &nbsp; Best " +
      profile.best +
      " &nbsp; / &nbsp; " +
      (profile.wins
        ? "Card unlocked · The Lost Fresher"
        : "Win to unlock The Lost Fresher") +
      "</p>",
  );
}
function resume() {
  clearInput();
  s.mode = "play";
  $("hud").hidden = false;
  $("screen").hidden = true;
}
function start() {
  fx.enable();
  s = fresh();
  blip(552);
  note(s, "Start at APJ 1. Walk to the door and press E. M opens your map.", 6);
  resume();
}
function back() {
  if (returnTo === "title") title();
  else if (returnTo === "pause") pauseScreen();
  else resume();
}
function atlas() {
  if (s.mode === "map") return back();
  if (!["play", "title", "pause"].includes(s.mode)) return;
  returnTo = s.mode;
  show(
    "map",
    "APJ   /   WAYFINDING",
    '<canvas id="atlas"></canvas><p>Yellow rooms hold chits. The grey rooms give extra time. Walk down the side passages between rows.</p>',
    [["Back   [M]", back]],
  );
  drawMap($("atlas"), s);
}
function help() {
  returnTo = s.mode;
  show(
    "help",
    "Field notes",
    "<h2>Get in. Get out.</h2><p>Collect one chit each from <b>APJ 1, 10, 7 and 11</b>. Each hall pair has its own stairs. Leave through the bottom of each classroom. Get to the bus by APJ 5.</p><p>Use WASD, arrows or the stick. <b>E</b> interacts. <b>M</b> opens the map. <b>Space</b> throws a paper plane, distracting people for three seconds. CCTV keeps watching.</p><p>A green ring marks an empty seat. Red means taken. Press <b>F</b> to sit or stand. Sitting lowers doubt. At full red alert, a lecturer may hear one excuse per room if doubt is below 60%. Three classroom strikes end the run. Guards log your ID. Each catch costs 100 Aura. Two warnings, then they keep your ID and end the run. A chit restores a plane. Extra rooms offer chai.</p><p>First win +500 Aura • Repeat +100 • Loss −300 • Quiz ±50.</p>",
    [["Got it", back]],
  );
}
function pauseScreen() {
  show(
    "pause",
    "APJ / Time stopped",
    "<h2>On a chai break</h2><p>Your bus is waiting.</p>",
    [
      ["Resume", resume],
      ["Map", atlas],
      ["Controls", help],
      [
        audio ? "Mute" : "Sound on",
        () => {
          audio = !audio;
          fx.mute(!audio);
          pauseScreen();
        },
      ],
      [
        "Quit (−300 Aura)",
        () => {
          s.mode = "lost";
          s.reason = "You took the scenic route to the canteen.";
          s.score = 0;
          result();
        },
      ],
    ],
  );
}
function pause() {
  if (s.mode === "play") pauseScreen();
  else if (s.mode === "pause") resume();
  else if (["map", "help"].includes(s.mode)) back();
}
function applyGuardFine() {
  profile.aura -= guardCost;
  try {
    localStorage.setItem(key, JSON.stringify(profile));
  } catch {
    note(s, "−100 Aura • Browser storage unavailable. Session only.");
  }
  blip(138, 0.33);
}
function result() {
  const fines = s.guardHits * guardCost;

  let r = reward(s, profile),
    win = s.mode === "won";
  profile = { aura: r.aura, best: r.best, wins: r.wins };
  let saved = true;
  try {
    localStorage.setItem(key, JSON.stringify(profile));
  } catch {
    saved = false;
  }
  blip(win ? 870 : 105, 0.39);
  show(
    s.mode,
    win ? "APJ / CASE CLOSED" : "APJ / INCIDENT REPORT",
    "<h2>" +
      (win
        ? "Human Google Maps"
        : s.strikes === 3 || s.guardHits === 3
          ? "Caught in 4K"
          : "Certified Lost Fresher") +
      "</h2><p>" +
      s.reason +
      "</p>" +
      (win
        ? '<div id="stamp">★ &nbsp; THE LOST FRESHER<br>“Bhaiya, APJ 7 kahan hai?”</div>'
        : "") +
      "<p>" +
      s.count +
      "/4 chits &nbsp; • &nbsp; " +
      s.score +
      "/1000 points &nbsp; • &nbsp; <b>" +
      (r.gain > fines ? "+" : "") +
      (r.gain - fines) +
      " Aura this run</b>" +
      (fines ? "<br>Includes −" + fines + " Aura in ID warnings." : "") +
      "<br>Lifetime total " +
      r.aura +
      " Aura " +
      (saved ? "" : "(session only)") +
      "</p>",
    [
      ["Play again", start],
      ["Title", title],
    ],
  );
}
function challenge() {
  const q = s.excuse;
  blip(172, 0.26);
  show(
    "excuse",
    "APJ " +
      rooms[s.room].id +
      "   /   " +
      q.role +
      "   •   " +
      Math.floor(s.doubt) +
      "% DOUBT",
    "<h2>“You in yellow!”</h2><p>" +
      q.line +
      '</p><p class="fine">Pick a believable excuse in 7 seconds. You get one pass in this room.</p><div id="answerClock"></div>',
    q.choices.map((text, i) => [i + 1 + "   ·   " + text, () => reply(i)]),
  );
}
function reply(i) {
  if (s.mode !== "excuse") return;
  const ok = plead(s, i);
  blip(ok ? 757 : 136);
  if (s.mode === "lost") result();
  else resume();
}
function pick(i) {
  if (s.mode !== "quiz") return;
  answer(s, i);
  blip(i === 1 ? 823 : 174);
  resume();
}
function interact() {
  let evt = use(s);
  if (!evt) return;
  fx.play(
    evt === "enter" || evt === "leave"
      ? "door"
      : evt === "sit" || evt === "stand"
        ? "seat"
        : "paper",
  );
  blip(evt === "collect" ? 930 : 460);

  if (s.mode === "quiz") {
    show(
      "quiz",
      "SURPRISE QUIZ   /   ±50 AURA",
      '<h2>Quick, before Sir turns!</h2><p>75% attendance in 20 lectures means attending how many?</p><div id="quizTime"></div>',
      [
        ["1  •  14", () => pick(0)],
        ["2  •  15", () => pick(1)],
        ["3  •  My proxy knows", () => pick(2)],
      ],
    );
  } else if (s.mode === "won") result();
}
function toss() {
  if (s.charges && s.decoy <= 0) fx.play("plane");
  distract(s);
}
function tag(id, x, y, z, edge = false) {
  let [u, v] = view.project(x, y, z),
    a = $(id),
    outside =
      u < 53 ||
      v < innerHeight * 0.15 ||
      u > innerWidth - 53 ||
      v > innerHeight * 0.9;
  a.style.left = (edge ? clamp(u, 60, innerWidth - 60) : u) + "px";
  a.style.top =
    (edge ? clamp(v, 0.2 * innerHeight, 0.84 * innerHeight) : v) + "px";
  return outside
    ? Math.abs(u - innerWidth / 2) / innerWidth >
      Math.abs(v - innerHeight / 2) / innerHeight
      ? u < innerWidth / 2
        ? "← "
        : "→ "
      : v < innerHeight / 2
        ? "↑ "
        : "↓ "
    : "";
}
function set(id, txt) {
  if ($(id).textContent !== txt) $(id).textContent = txt;
}
let progress = "";
function hud() {
  const hall = s.room < 0,
    collected = !pickup(s),
    a = action(s),
    seat = seatTarget(s);
  $("seatAction").hidden = !seat && !s.seat;
  $("seatAction").disabled = !!seat?.occupied;
  set(
    "seatAction",
    s.seat ? "Stand [F]" : seat?.occupied ? "Seat taken" : "Sit [F]",
  );
  $("act").hidden = !!s.seat || (!!seat && (!a || a.kind === "sit"));
  $("goal").classList.toggle("chai", pickup(s) === "chai");
  const html =
    "CHITS " +
    s.count +
    "/4 " +
    rooms
      .slice(0, 4)
      .map(
        (d, i) =>
          '<span class="' +
          (s.bag.includes(i) ? "ok" : "") +
          '">' +
          (s.bag.includes(i) ? d.letter : "APJ " + d.id) +
          "</span>",
      )
      .join("");
  if (html !== progress) {
    $("progress").innerHTML = html;
    progress = html;
  }
  set(
    "stats",
    "✦ " +
      runAura(s) +
      " Aura   /   " +
      (hall
        ? "Guard " + "♥".repeat(3 - s.guardHits) + "♡".repeat(s.guardHits)
        : "Class " + "♥".repeat(3 - s.strikes) + "♡".repeat(s.strikes)),
  );
  let sec = Math.ceil(s.left);
  set("time", Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"));
  $("time").style.color = sec < 25 ? "#ff8553" : "#ffe9a3";
  set(
    "throw",
    s.decoy > 0
      ? "Plane " + s.decoy.toFixed(1) + "s"
      : "Plane ×" + s.charges + " [Space]",
  );
  set("act", a ? a.text + "  [E]" : "Interact [E]");
  const y = hall ? height(s.x) : 0;
  tag("playerTag", s.x, y + 2.37, s.z);
  tag("risk", s.x, y + 2.1, s.z);
  const searching = Object.values(s.focus).some((m) => m.lost > 0);
  $("attention").hidden = hall;
  set(
    "stance",
    s.seat
      ? "BLENDING IN"
      : s.seen
        ? s.seen + " · LOCKED"
        : searching
          ? "SEARCHING"
          : s.decoy > 0
            ? "DISTRACTED"
            : s.room === 3 && s.age % 8 > 5
              ? "BLACKOUT"
              : "ON PATROL",
  );
  set("suspicion", "Doubt  " + Math.floor(s.doubt) + "%");
  const meter = $("track").firstChild;
  meter.style.width = s.doubt + "%";
  meter.style.background = s.doubt >= 60 ? "#ff754a" : "#ffcb40";
  set(
    "chance",
    s.excused.includes(s.room)
      ? "Pass already used"
      : s.doubt >= 60
        ? "No excuse at 60%+"
        : "Excuse below 60%",
  );
  set(
    "playerTag",
    s.seat ? "SEATED" : s.seen ? s.seen + " !" : s.grace > 0 ? "SAFE" : "YOU",
  );
  $("hud").classList.toggle("spotted", !!s.seen);
  $("risk").hidden = !s.alarm;
  $("risk").firstChild.style.width = s.alarm * 100 + "%";
  let next = rooms.slice(0, 4).find((_, i) => !s.bag.includes(i)),
    goal = hall ? (next ? doorOf(next.id) : bus) : null;
  let [x, z] = hall
    ? [goal.x, goal.z]
    : collected
      ? [0, s.room === 3 ? 9 : 6.35]
      : rooms[s.room].target;
  let via = hall && waypoint(s, goal);
  if (via) [x, z] = via;
  let arrow = tag(
    "goal",
    x,
    hall ? height(x) + 0.67 : collected ? 0.55 : 2.38,
    z,
    true,
  );
  set(
    "goal",
    (via ? "" : arrow) +
      (via
        ? Math.abs(z - s.z) > Math.abs(x - s.x)
          ? z > s.z
            ? "↓ Passage"
            : "↑ Passage"
          : x > s.x
            ? "Route →"
            : "← Route"
        : hall
          ? next
            ? "APJ " + next.id
            : "BUS"
          : collected
            ? "WAY OUT"
            : pickup(s) === "chit"
              ? "CHIT"
              : "CHAI +8s"),
  );
  $("goal").hidden = Math.hypot(s.x - x, s.z - z) < 2;
  set(
    "hint",
    s.seat
      ? "Seated • F to stand"
      : seat?.occupied && !a
        ? "Seat taken • Try the next chair"
        : a?.kind === "sit"
          ? "Empty seat • F to sit"
          : a
            ? "E   •   " + a.text
            : hall
              ? "WASD to move   /   M for map"
              : "APJ " +
                rooms[s.room].id +
                "   •   " +
                (collected
                  ? "Exit at the bottom"
                  : "F at an empty chair to sit"),
  );
  set(
    "chat",
    s.seat
      ? "Stay seated to cool off. F or E to stand."
      : s.seen
        ? "Spotted! Sit with F, take cover or throw a plane."
        : searching
          ? "Wait. They’re watching your last position."
          : s.ttl > 0
            ? s.notice
            : hall
              ? "Use the side passages at the gaps in the wall."
              : rooms[s.room].tip,
  );
}
$("seatAction").onclick = () => {
  if (sit(s)) fx.play("seat");
};
const map = { arrowleft: "a", arrowright: "d", arrowdown: "s", arrowup: "w" };
onkeydown = (e) => {
  let k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if ([" ", "enter", ...Object.keys(map)].includes(k)) e.preventDefault();
  if (e.repeat) return;
  if (k === "m") atlas();
  else if (k === "p" || k === "escape") pause();
  else if (s.mode === "excuse" && "123".includes(k)) reply(+k - 1);
  else if (s.mode === "quiz" && "123".includes(k)) pick(+k - 1);
  else if (s.mode === "play") {
    if (k === "e" || k === "enter") interact();
    else if (k === "f") {
      if (sit(s)) fx.play("seat");
    } else if (k === " ") toss();
    else keys[map[k] || k] = true;
  } else if (k === "enter" && !["quiz", "excuse"].includes(s.mode))
    $("panel").querySelector("button").click();
};
onkeyup = (e) => {
  let k = e.key.toLowerCase();
  delete keys[map[k] || k];
};
onblur = () => {
  if (s.mode === "play") pauseScreen();
};
$("pause").onclick = pause;
$("map").onclick = atlas;
$("act").onclick = interact;
$("throw").onclick = toss;
function stick(e) {
  if (pointer !== e.pointerId) return;
  let r = $("pad").getBoundingClientRect(),
    u = (e.clientX - r.left) / r.width - 0.5,
    v = (e.clientY - r.top) / r.height - 0.5,
    l = Math.max(0.28, Math.hypot(u, v));
  ax = u / l;
  az = v / l;
  $("nub").style.transform = "translate(" + ax * 67 + "%," + az * 67 + "%)";
}
$("pad").onpointerdown = (e) => {
  pointer = e.pointerId;
  $("pad").setPointerCapture(pointer);
  stick(e);
};
$("pad").onpointermove = stick;
$("pad").onlostpointercapture = clearInput;
title();
let last = performance.now();
function loop(now) {
  let dt = Math.min((now - last) / 1000, 0.12);
  last = now;
  const state = s.mode,
    hits = s.strikes,
    guards = s.guardHits;
  for (let r = dt; r > 0; r -= 0.025)
    tick(
      s,
      Math.min(0.025, r),
      ax + Number(!!keys.d) - Number(!!keys.a),
      az + Number(!!keys.s) - Number(!!keys.w),
    );
  if (s.guardHits > guards) applyGuardFine();
  if (s.strikes > hits) blip(143, 0.33);
  if (s.mode === "lost" && state !== "lost") result();
  if ((state === "quiz" || state === "excuse") && s.mode === "play") resume();
  if (state !== "excuse" && s.mode === "excuse") challenge();
  if (s.mode === "excuse")
    $("answerClock").style.width = (s.excuse.left / 7) * 100 + "%";
  if (s.mode === "quiz") $("quizTime").style.width = s.quiz * 20 + "%";
  if (s.mode === "play" || s.mode === "title" || previous !== s.mode)
    view.draw(s, dt, now * 0.001);
  fx.update(s, dt);
  if (s.mode === "play") hud();
  previous = s.mode;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
