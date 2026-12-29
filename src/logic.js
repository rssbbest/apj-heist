import {
  lecturer,
  watch,
  isTeacher,
  nearby,
  excuseThreshold,
  makeExcuse,
} from "./attention.js";
import { inside, bus, doors, doorOf, spawn, missions } from "./map.js";
export const rooms = [
  {
    id: 1,
    name: "Maths",
    letter: "B",
    color: 0x086c71,
    target: [-8, -2.25],
    board: "Find x.  Show your working.",
    tip: "Move next to an empty chair. Press F to sit and blend in.",
    quip: "Found x. It was on the last page.",
  },
  {
    id: 10,
    name: "Computer lab",
    letter: "U",
    color: 0x2c528b,
    target: [8, -2.25],
    board: "while (alive) { debug(); }",
    tip: "A CCTV camera sweeps the side aisle. Watch for the blue beam.",
    quip: "It works on the lab PC. Nobody touch anything.",
  },
  {
    id: 7,
    name: "Viva",
    letter: "N",
    color: 0x8b3540,
    target: [-8, 0.45],
    board: "VIVA  •  Explain your entire degree",
    tip: "Two examiners. One covers the back row. Use a distraction.",
    quip: "“What did you contribute?”   “The Google Meet link.”",
  },
  {
    id: 11,
    name: "End sem",
    letter: "K",
    color: 0x76448e,
    target: [12.3, -4.2],
    board: "LAST FIVE MINUTES  •  since 9:15",
    tip: "The projector keeps tripping the power. Move when the lights dip.",
    quip: "The last question was printed on the back. Of course.",
  },
];
for (let d of doors)
  if (!rooms.some((r) => r.id === d.id))
    rooms.push({
      id: d.id,
      name: "Study break",
      color: 0x1b6254,
      target: [d.id % 2 ? 8 : -8, -2.25],
      board: "Free chai   •   Bring your own cup",
      tip: "Optional supply room. Grab chai for 8 extra seconds and a plane.",
    });
export const limit = 150,
  clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const dist = (a, x, z) => Math.hypot(a.x - x, a.z - z);
export function furniture(room) {
  const res = [];
  function add(x, z, w, d, type) {
    res.push({ x, z, w, d, type });
  }
  if (room < 0) {
    for (let z of [0, 21, 42])
      for (let side of [-1, 1]) {
        add(side * 23, z - 2.45, 2, 1.3, "locker");
        add(side * 15, z + 2.9, 3.25, 1.24, "plants");
        add(side * 10, z - 2.7, 2.8, 1, "bench");
      }
    add(30, 44.6, 3.6, 1.24, "plants");
  } else {
    for (let row = 0; row < 3; row++)
      for (let side of [-1, 1]) {
        let z = -0.95 + row * 2.68;
        let x = side * 4.58;
        if (room === 2 && row === 1 && side === 1) x += 1.4;
        if (room === 1 && row === 2 && side === -1) x -= 1.3;
        add(x, z, 5.68, 1.25, room === 1 ? "pc" : "desk");
      }
    if (room === 3) {
      for (let side of [-1, 1])
        for (let row = 0; row < 3; row++)
          add(side * 10.5, row * 2.68 - 0.95, 4.1, 1.25, "desk");
      for (let side of [-1, 1]) add(side * 4.58, 7.1, 5.68, 1.25, "desk");
    }
    add(-5.2, -5.78, 2.8, 1.15, "podium");
  }
  return res;
}
export const layouts = [-1, ...rooms.keys()].map(furniture);
export function solid(blocks, x, z, pad = 0.35) {
  return blocks.some(
    (b) =>
      Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad,
  );
}
// Clip each line of sight to the first piece of cover. Rendering and detection share this calculation.
export function ray(blocks, x, z, dx, dz, range) {
  dx = dx || 1e-8;
  dz = dz || 1e-8;
  if (blocks === layouts[0])
    for (let r = 0.16; r < range; r += 0.16)
      if (!inside(x + dx * r, z + dz * r)) {
        range = r;
        break;
      }
  for (let b of blocks) {
    const a = (b.x - x - b.w / 2) / dx,
      c = (b.x - x + b.w / 2) / dx,
      d = (b.z - z - b.d / 2) / dz,
      e = (b.z - z + b.d / 2) / dz;
    let near = Math.max(Math.min(a, c), Math.min(d, e), 0),
      far = Math.min(Math.max(a, c), Math.max(d, e));
    if (near <= far) range = Math.min(range, near);
  }
  return range;
}
export function visible(g, p, blocks) {
  let x = p.x - g.x,
    z = p.z - g.z,
    d = Math.hypot(x, z) || 0.001;
  return (
    !g.off &&
    d < g.range &&
    (d < 0.88 ||
      x * Math.sin(g.angle) + z * Math.cos(g.angle) > d * Math.cos(g.arc)) &&
    ray(blocks, g.x, g.z, x / d, z / d, d) >= d
  );
}
export function sentries(s) {
  let t = s.age,
    list = [],
    rush = s.count === 4;
  const add = (x, z, angle, arc, range, role, off = false) =>
    list.push({
      x,
      z,
      angle,
      arc,
      range,
      role,
      off: off || (s.decoy > 0 && role !== "CCTV"),
    });
  if (s.room < 0) {
    const patrolTime = () => t - (s.delays["guard" + list.length] || 0);
    for (let i = 0; i < 6; i++) {
      let phase = patrolTime() * 0.52 + i * 2.1;
      let dx = Math.cos(phase),
        x = (i % 2 ? 17 : -17) + 7.8 * Math.sin(phase);
      add(
        x,
        Math.floor(i / 2) * 21 - 0.35,
        Math.atan2(dx * 2.8, Math.sin(phase * 2.8)),
        0.59,
        8.4,
        "Guard",
      );
    }
    for (let side of [-1, 1]) {
      let phase = patrolTime() * 0.29 + side;
      add(
        side * 12,
        21 + 18.3 * Math.sin(phase),
        Math.atan2(0.37 * Math.sin(phase * 4), Math.cos(phase)),
        0.52,
        7.8,
        "Guard",
      );
    }
    const q = patrolTime();
    add(
      34 + 5 * Math.sin(q * 0.65),
      41.65,
      Math.PI + Math.sin(q * 0.97) * 1.33,
      0.5,
      8,
      "Guard",
    );
    list.forEach((g, i) => {
      g.key = "guard" + i;
      if (rush) g.range += 1;
      const m = s.focus[g.key];
      if (!m) return;
      g.status = m.lost ? "Searching" : "Tracking";
      g.moving = false;
      g.angle = Math.atan2(m.x - g.x, m.z - g.z);
      g.arc = 0.42;
    });
  } else {
    let dark = s.room === 3 && t % 8 > 5;
    list.push(lecturer(s, "Professor", dark));
    if (s.room === 1)
      add(9.6, 3.25, -1.63 + 0.95 * Math.sin(t * 1.7), 0.36, 8.5, "CCTV");
    if (s.room === 2) list.push(lecturer(s, "Examiner", false));
  }
  return list;
}
export const guardCost = 100;
export const fresh = () => ({
  guardHits: 0,
  ...spawn,
  seat: null,
  focus: {},
  delays: {},
  doubt: 0,
  excused: [],
  tea: [],
  checkpoint: spawn,
  room: -1,
  age: 0,
  left: limit,
  bag: [],
  count: 0,
  strikes: 0,
  alarm: 0,
  grace: 2,
  decoy: 0,
  charges: 3,
  angle: Math.PI / 2,
  walking: false,
  mode: "play",
  eventDone: false,
  quiz: 0,
  bonus: 0,
  seen: "",
  notice: "",
  ttl: 0,
});
export function note(s, msg, ttl = 3) {
  s.notice = msg;
  s.ttl = ttl;
}
export function pickup(s) {
  if (s.room < 0 || s.bag.includes(s.room) || s.tea.includes(s.room))
    return null;
  return missions.includes(rooms[s.room].id) ? "chit" : "chai";
}
export const seatTarget = (s) =>
  s.seat ? null : nearby(s, layouts[s.room + 1]);
export function findSeat(s) {
  const target = seatTarget(s);
  return target?.occupied ? null : target;
}
export function sit(s) {
  if (s.mode !== "play") return;
  if (s.seat) {
    Object.assign(s, s.seat.origin);
    s.seat = null;
    note(s, "Back on your feet. Watch the cone.", 1.35);
    return "stand";
  }
  const seat = seatTarget(s);
  if (seat?.occupied) {
    note(s, "Seat taken. Move beside an empty chair.", 1.7);
    return;
  }
  if (!seat) {
    note(s, "Get closer to an empty bench first.", 1.2);
    return;
  }
  s.seat = { ...seat, origin: { x: s.x, z: s.z, angle: s.angle } };
  s.x = seat.x;
  s.z = seat.z;
  s.angle = seat.bench ? 0 : Math.PI;
  s.walking = false;
  if (s.seen) s.doubt = Math.min(100, s.doubt + 8);
  s.seen = "";
  note(s, "Head down. Look like you understand the derivation.", 2);
  return "sit";
}
export function action(s) {
  if (s.seat) return { kind: "stand", text: "Stand up" };
  if (s.room < 0) {
    for (let [i, d] of rooms.entries())
      if (dist(s, doorOf(d.id).x, doorOf(d.id).z) < 2.15)
        return { kind: "enter", i, text: "Enter APJ " + d.id };
    if (dist(s, bus.x, bus.z) < 2.2)
      return {
        kind: "escape",
        text: s.count === 4 ? "Catch the bus" : "Check bus pass",
      };
  } else {
    let d = rooms[s.room];
    const item = pickup(s);
    if (item && dist(s, ...d.target) < 1.72)
      return {
        kind: "collect",
        item,
        text: item === "chit" ? "Grab answer chit" : "Drink chai +8s",
      };
    if (dist(s, 0, s.room === 3 ? 9 : 6.42) < 2)
      return { kind: "leave", text: "Leave classroom" };
  }
  return findSeat(s) ? { kind: "sit", text: "Sit down" } : null;
}
export function finish(s, win, reason) {
  s.mode = win ? "won" : "lost";
  s.reason = reason;
  s.score = win
    ? Math.min(
        1000,
        Math.round(700 + (200 * s.left) / limit + 50 * (2 - s.strikes)),
      )
    : s.count * 125;
}
// Guard fines are already debited from the saved profile; the HUD starts from zero.
export function runAura(s) {
  return s.bonus - s.guardHits * guardCost;
}
export function reward(s, profile) {
  // Three automatic ID fines already cover the normal 300 Aura loss.
  let gain =
    (s.mode === "won"
      ? profile.wins
        ? 100
        : 500
      : s.guardHits === 3
        ? 0
        : -300) + s.bonus;
  return {
    aura: profile.aura + gain,
    wins: profile.wins + Number(s.mode === "won"),
    best: Math.max(profile.best, s.score),
    gain,
  };
}
export function use(s) {
  if (s.mode !== "play") return;
  let a = action(s);
  if (!a) {
    note(
      s,
      s.room < 0
        ? "Walk up to a numbered door."
        : "Stand next to the glowing slip or the bottom exit.",
      1.5,
    );
    return;
  }
  if (a.kind === "sit" || a.kind === "stand") return sit(s);
  if (a.kind === "escape") {
    if (s.count < 4)
      return note(
        s,
        "Conductor: “Four chits or you’re walking to Dwarka Mor.”",
      );
    finish(
      s,
      true,
      "The four answers spell BUNK. Your class rep planned a treasure hunt during a test.",
    );
  } else if (a.kind === "collect") {
    if (a.item === "chai") {
      s.tea.push(s.room);
      s.left += 8;
      s.charges++;
      note(s, "+8 seconds   •   One chai. Zero sleep.");
      return "tea";
    }
    s.bag.push(s.room);
    s.count++;
    s.charges = Math.min(4, s.charges + 1);
    s.grace = 2.2;
    note(s, "+ " + rooms[s.room].letter + "   •   " + rooms[s.room].quip, 4);
    if (s.count === 2 && !s.eventDone) {
      s.mode = "quiz";
      s.quiz = 5;
      s.eventDone = true;
    }
  } else {
    if (a.kind === "enter") {
      s.room = a.i;
      s.x = 0;
      s.z = s.room === 3 ? 8.83 : 5.92;
      s.angle = Math.PI;
      note(s, rooms[a.i].tip, 4);
    } else {
      let d = doorOf(rooms[s.room].id);
      s.x = d.x;
      s.z = d.z + (d.south ? -1 : 1);
      s.checkpoint = { x: s.x, z: s.z };
      s.angle = d.south ? Math.PI : 0;
      s.room = -1;
      note(
        s,
        s.count === 4
          ? "B U N K   •   Run to the bus stop at the bottom left!"
          : "Follow the door numbers. M opens the map.",
      );
    }
    s.focus = {};
    s.delays = {};
    s.seen = "";
    s.grace = 1.6;
    s.alarm = 0;
    s.decoy = 0;
    s.walking = false;
  }
  return a.kind;
}
export function distract(s) {
  if (s.mode !== "play" || s.decoy > 0) return;
  if (!s.charges)
    return note(s, "Out of paper planes. Grab a chit to restock.");
  if (s.seen && s.room >= 0) s.doubt = Math.min(100, s.doubt + 12);
  s.focus = {};
  s.charges--;
  s.decoy = 3.25;
  s.alarm = 0;
  s.throwX = s.x;
  s.throwZ = s.z;
  note(
    s,
    s.room === 1
      ? "Professor distracted. CCTV has no sense of humour."
      : "“Who threw that?”   •   Move now!",
    2.4,
  );
}
export function answer(s, i) {
  if (s.mode !== "quiz") return;
  s.mode = "play";
  s.bonus = i === 1 ? 50 : -50;
  note(
    s,
    (i === 1 ? "+50 Aura   •   " : "−50 Aura   •   ") + rooms[s.room].quip,
  );
  s.grace = 2;
}
export function tick(s, dt, u = 0, v = 0) {
  if (s.mode === "excuse") {
    s.excuse.left -= dt;
    if (s.excuse.left <= 0) plead(s, -1);
    return;
  }
  if (s.mode === "quiz") {
    s.quiz -= dt;
    if (s.quiz <= 0) answer(s, -1);
    return;
  }
  if (s.mode !== "play") return;
  s.left = Math.max(0, s.left - dt);
  s.age += dt;
  s.ttl -= dt;
  s.decoy -= dt;
  s.grace -= dt;
  if (!s.left)
    return finish(
      s,
      false,
      "The bus left. Your friend sent a photo of your empty seat.",
    );
  const hall = s.room < 0,
    blocks = layouts[s.room + 1],
    mx = hall ? 50 : s.room === 3 ? 13.62 : 9.62,
    mz = hall ? 50 : s.room === 3 ? 9.38 : 6.38;
  if (s.seat) u = v = 0;
  let speed = (dt * (hall ? 5.45 : 4.36)) / Math.max(1, Math.hypot(u, v));
  let x = clamp(s.x + u * speed, -mx, mx),
    z = clamp(s.z + v * speed, -mz, mz);
  let ox = s.x,
    oz = s.z;
  if ((!hall || inside(x, s.z)) && !solid(blocks, x, s.z)) s.x = x;
  if ((!hall || inside(s.x, z)) && !solid(blocks, s.x, z)) s.z = z;
  s.walking = Math.hypot(ox - s.x, oz - s.z) > 0.0001;
  if (s.walking) s.angle = Math.atan2(s.x - ox, s.z - oz);
  const enemy = watch(s, dt, sentries(s), (g) => visible(g, s, blocks));
  s.seen = enemy?.role || "";
  if (s.room >= 0) {
    const floor = 18 * s.excused.length;
    s.doubt = clamp(
      s.doubt + dt * (enemy ? (s.walking ? 26 : 21) : s.seat ? -10 : -0.65),
      floor,
      100,
    );
  }
  const rate = hall ? (s.walking ? 0.88 : 0.68) : 0.8 + s.doubt * 0.005;
  s.alarm = clamp(s.alarm + dt * (enemy ? rate : s.seat ? -1.65 : -0.49), 0, 1);
  if (s.alarm >= 1 && enemy) {
    if (enemy.role === "Guard") return warnGuard(s);
    if (
      isTeacher(enemy) &&
      s.doubt < excuseThreshold &&
      !s.excused.includes(s.room)
    ) {
      s.excuse = makeExcuse(s, enemy.role);
      s.mode = "excuse";
      s.walking = false;
    } else strike(s, enemy.role);
  }
}
function release(s) {
  s.alarm = 0;
  s.grace = 3.5;
  s.seen = "";
  s.focus = {};
  s.walking = false;
}
function warnGuard(s) {
  s.guardHits++;
  release(s);
  if (s.guardHits === 3)
    return finish(
      s,
      false,
      "Third entry in the security register. The guard keeps your ID. “Come back with your mentor.”",
    );
  s.x = s.checkpoint.x;
  s.z = s.checkpoint.z;
  const reason =
    s.guardHits === 1
      ? "“Lost fresher? Fine. Take the correct staircase.”"
      : "“Wrong staircase AGAIN? I’ve written down your roll number.”";
  note(
    s,
    "ID warning " +
      s.guardHits +
      "/3   •   −" +
      guardCost +
      " Aura   •   " +
      reason,
    4.4,
  );
}
function strike(s, role) {
  s.strikes++;
  release(s);
  if (s.strikes === 3)
    return finish(
      s,
      false,
      role +
        " confiscated your ID. Your new elective is explaining this to the dean.",
    );
  s.x = 0;
  s.z = s.room === 3 ? 8.83 : 6;
  note(
    s,
    role + ": “ID card, please.”   •   " + (3 - s.strikes) + " chances left.",
    3.3,
  );
}
export function plead(s, i) {
  if (s.mode !== "excuse") return;
  const q = s.excuse;
  s.mode = "play";
  s.excuse = null;
  if (i !== q.correct) {
    strike(s, q.role);
    if (s.mode === "play")
      note(
        s,
        i < 0
          ? "Silence is not an excuse. −1 chance."
          : "“Very creative. Write it in the incident register.” −1 chance.",
      );
    return false;
  }
  s.excused.push(s.room);
  s.doubt = Math.min(100, s.doubt + 16);
  release(s);
  note(
    s,
    "“Fine. Just this once.” No chance lost. This room remembers you.",
    4,
  );
  return true;
}
