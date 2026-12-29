// Patrol time stops when a lecturer has a lead. No position snapping on release.
export const excuseThreshold = 60;
export const isTeacher = (g) => g.role === "Professor" || g.role === "Examiner";
export function lecturer(s, role, dark) {
  const back = role === "Examiner",
    memory = s.focus[role];
  const clock = s.age - (s.delays[role] || 0);
  const t = (clock + (back ? 3.2 : 0)) % 12;
  const shift = Math.floor(t / 3),
    p = Math.min(1, (t % 3) / 1.38);
  const f = p * p * (3 - 2 * p);
  const stops = [0, -5, 0, 5, 0],
    angles = [0, -0.71, 0, 0.71, 0];
  const tween = (a) => a[shift] + (a[shift + 1] - a[shift]) * f;
  const x = tween(stops),
    z = back ? 5.85 : -4.33;
  return {
    role,
    x,
    z,
    angle: memory
      ? Math.atan2(memory.x - x, memory.z - z)
      : (back ? Math.PI : 0) + tween(angles),
    arc: memory ? 0.39 : 0.54,
    range: s.room === 3 ? 17 : 13,
    off: dark || s.decoy > 0,
    moving: !memory && p < 1,
    status: memory ? (memory.lost ? "Searching" : "Tracking") : "Patrol",
  };
}
export function watch(s, dt, guards, canSee) {
  let threat = null;
  for (let g of guards) {
    const active = !s.seat && s.grace <= 0 && !g.off;
    if (g.role === "CCTV") {
      if (active && canSee(g)) threat ??= g;
      continue;
    }
    const key = g.key || g.role,
      m = s.focus[key];
    if (m) s.delays[key] = (s.delays[key] || 0) + dt;
    if (g.off) {
      delete s.focus[key];
      continue;
    }
    // Once locked on, keep turning even when the player crosses the cone edge.
    // The same furniture and distance tests still apply.
    if (
      active &&
      canSee(m ? { ...g, angle: Math.atan2(s.x - g.x, s.z - g.z) } : g)
    ) {
      s.focus[key] = { x: s.x, z: s.z, lost: 0 };
      threat ??= g;
    } else if (m) {
      m.lost += dt;
      if (m.lost > 2.6 + s.doubt * 0.014) delete s.focus[key];
    }
  }
  return threat;
}
export function seatSlots(b, index) {
  if (b.type === "bench")
    return [-0.8, 0, 0.8].map((dx) => ({ x: b.x + dx, z: b.z, bench: true }));
  if (!["pc", "desk"].includes(b.type)) return [];
  return [0, 1, 2, 3].map((j) => ({
    x: b.x + ((j - 1.5) * b.w) / 4,
    z: b.z + 0.045,
    occupied: (j + index) % 4 === 0,
  }));
}
export function nearby(s, blocks) {
  let best = null,
    range = 2.05;
  for (let [i, b] of blocks.entries()) {
    if (Math.abs(s.x - b.x) > b.w / 2 + 2 || Math.abs(s.z - b.z) > 2) continue;
    for (let seat of seatSlots(b, i)) {
      let d = Math.hypot(s.x - seat.x, s.z - seat.z);
      if (d < range) {
        best = seat;
        range = d;
      }
    }
  }
  return best;
}
const stories = [
  [
    "“Where are you going? We just started solving for x.”",
    "My minus sign went missing. I’m checking the board.",
    "I found x, sir. I’m leaving it some privacy.",
    "I’m trying to reconnect to the lab server.",
  ],
  [
    "“Why are you away from your terminal?”",
    "My screen froze. I’m checking the network cable.",
    "I’m downloading more RAM.",
    "I’m looking for the determinant.",
  ],
  [
    "“Whose turn is it for the viva?”",
    "I’m next, sir. I came to check the roll list.",
    "My partner did the talking part of the project.",
    "I was told this was an open-mic night.",
  ],
  [
    "“Why are you up during the exam?”",
    "I raised my hand for a supplementary sheet.",
    "I need to consult my emotional support topper.",
    "My answers are still on the bus.",
  ],
  [
    "“You’re not in this section. Why are you here?”",
    "I’m returning a borrowed notebook.",
    "I’m the external examiner.",
    "I heard the chai is free.",
  ],
];
export function makeExcuse(s, role) {
  const [line, valid, ...wrong] = stories[Math.min(4, s.room)];
  const correct = Math.floor(Math.random() * 3);
  wrong.splice(correct, 0, valid);
  return { line, choices: wrong, correct, role, left: 7 };
}
