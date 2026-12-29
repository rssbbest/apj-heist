import { test } from "node:test";
import assert from "node:assert/strict";
import {
  rooms,
  runAura,
  tick,
  use,
  action,
  layouts,
  solid,
  answer,
  visible,
  fresh,
  distract,
  reward,
  finish,
} from "../src/logic.js";
import { doors, doorOf, bus, inside, height } from "../src/map.js";
test("a new run resets Aura without losing saved progress", () => {
  const previous = fresh();
  previous.guardHits = 2;
  previous.bonus = 50;
  assert.equal(runAura(previous), -150);
  finish(previous, true, "escaped");
  const profile = reward(previous, { aura: -200, best: 0, wins: 0 });
  assert.equal(profile.aura, 350);
  assert.equal(profile.wins, 1);
  const next = fresh();
  assert.equal(runAura(next), 0);
  next.guardHits++;
  assert.equal(runAura(next), -100);
});
function reachable(room, x, z) {
  let seen = new Set(),
    q = [[x, z]],
    block = layouts[room + 1];
  for (let i = 0; i < q.length; i++) {
    let [a, b] = q[i],
      key = a + "," + b;
    if (seen.has(key)) continue;
    seen.add(key);
    for (let [dx, dz] of [
      [0.5, 0],
      [-0.5, 0],
      [0, 0.5],
      [0, -0.5],
    ]) {
      let u = a + dx,
        v = b + dz;
      if (
        room < 0
          ? !inside(u, v)
          : Math.abs(u) > (room === 3 ? 13 : 9.5) ||
            Math.abs(v) > (room === 3 ? 9 : 6)
      )
        continue;
      if (!solid(block, u, v) && !seen.has(u + "," + v)) q.push([u, v]);
    }
  }
  return seen;
}
test("all paired doors, both wings, independent hall and bus are reachable", () => {
  let hall = reachable(-1, -24, 0);
  assert.equal(doors.length, 11);
  assert.equal(doorOf(1).x, doorOf(2).x);
  assert.equal(doorOf(1).z, doorOf(10).z);
  assert.equal(height(-6), 0);
  assert.equal(height(6), 3);
  for (let d of doors) {
    assert.ok(hall.has(d.x + "," + d.z), "APJ " + d.id);
    let i = rooms.findIndex((r) => r.id === d.id),
      target = rooms[i].target;
    let seen = reachable(i, 0, i === 3 ? 9 : 6);
    assert.ok(
      seen.has(
        Math.round(target[0] * 2) / 2 + "," + Math.round(target[1] * 2) / 2,
      ),
      "target " + d.id,
    );
  }
  assert.ok(hall.has(bus.x + "," + bus.z));
});
test("four chits, quiz, exit, Aura and repeats", () => {
  let s = fresh();
  for (let i = 0; i < 4; i++) {
    let d = doorOf(rooms[i].id);
    s.x = d.x;
    s.z = d.z;
    use(s);
    assert.equal(s.room, i);
    [s.x, s.z] = rooms[i].target;
    use(s);
    assert.equal(s.count, i + 1);
    if (i === 1) {
      let t = s.left;
      tick(s, 0.3);
      assert.equal(s.left, t);
      answer(s, 1);
    }
    assert.notEqual(action(s)?.kind, "collect");
    s.x = 0;
    s.z = i === 3 ? 9 : 6;
    use(s);
    assert.equal(s.room, -1);
  }
  Object.assign(s, bus);
  use(s);
  assert.equal(s.mode, "won");
  assert.equal(s.score, 1000);
  const first = reward(s, { aura: 0, wins: 0, best: 0 });
  assert.equal(first.aura, 550);
  assert.equal(reward(s, first).gain, 150);
});
test("a timeout ends the run and Aura can go negative", () => {
  let s = fresh();
  s.left = 0.01;
  tick(s, 0.02);
  assert.equal(s.mode, "lost");
  assert.equal(reward(s, { aura: 0, best: 0, wins: 0 }).aura, -300);
});
test("blocking and distraction", () => {
  const g = { x: 0, z: 0, angle: 0, arc: 0.6, range: 8 };
  assert.ok(visible(g, { x: 0, z: 4 }, []));
  assert.ok(!visible(g, { x: 0, z: 4 }, [{ x: 0, z: 2, w: 3, d: 1 }]));
  let s = fresh();
  distract(s);
  distract(s);
  assert.equal(s.charges, 2);
});
import { guardCost } from "../src/logic.js";
test("first two ID checks warn, third ends the run, each costs 100 with no double loss", () => {
  const s = fresh(),
    p = { aura: 160, wins: 0, best: 0 };
  s.bag = [0];
  s.count = 1;
  for (let i = 1; i <= 3; i++) {
    Object.assign(s, { x: -11, z: -0.72, age: 0, grace: 0, alarm: 0.999 });
    tick(s, 0.01);
    assert.equal(s.guardHits, i);
    p.aura -= guardCost;
    assert.equal(p.aura, 160 - i * 100);
    assert.equal(s.strikes, 0);
    assert.equal(s.count, 1);
    assert.equal(s.mode, i === 3 ? "lost" : "play");
    if (i < 3) assert.equal(s.x, s.checkpoint.x);
  }
  assert.equal(reward(s, p).aura, -140);
});
test("optional room chai can be taken once", () => {
  let s = fresh();
  s.room = 4;
  [s.x, s.z] = rooms[4].target;
  use(s);
  use(s);
  assert.equal(s.left, 158);
  assert.equal(s.count, 0);
});

test("walk the entire heist with live patrols", () => {
  let s = fresh();
  function walk(x, z) {
    let count = 0;
    while (Math.hypot(x - s.x, z - s.z) > 0.09) {
      if (++count > 700 || s.mode !== "play")
        throw Error(
          "Stopped near " +
            s.x +
            " " +
            s.z +
            " heading to " +
            x +
            " " +
            z +
            " " +
            s.mode +
            " " +
            s.left,
        );
      // Save planes for sustained sightings rather than every brief glance.
      if (s.alarm > 0.72) distract(s);
      let dx = x - s.x,
        dz = z - s.z;
      tick(
        s,
        0.02,
        Math.abs(dx) > 0.06 ? Math.sign(dx) : 0,
        Math.abs(dz) > 0.06 ? Math.sign(dz) : 0,
      );
    }
  }
  function go(...pairs) {
    for (let p of pairs) walk(...p);
  }
  function room(i) {
    // Pause by the APJ 11 door until the lights are about to come back.
    if (i === 3) wait(s, Math.max(0, 7.68 - (s.age % 8)));
    use(s);
    assert.equal(s.room, i);
    let [x, z] = rooms[i].target;
    if (i === 2) {
      go([0, 3], [-8, 3], [-8, z]);
    } else {
      go([0, z], [x, z]);
    }
    use(s);
    if (s.mode === "quiz") answer(s, 1);
    assert.ok(s.bag.includes(i));
    if (i === 2) {
      go([-8, 3], [0, 3]);
    } else go([0, z]);
    go([0, i === 3 ? 9 : 6]);
    use(s);
    assert.equal(s.room, -1);
  }
  go([-19, 0], [-19, -4]);
  room(0);
  go([-19, 0], [-7, 0], [-7, -2.8], [7, -2.8], [7, 0], [19, 0], [19, -4]);
  room(1);
  go([19, 0], [12, 0], [12, 21], [19, 21], [19, 25]);
  room(2);
  go([19, 21], [12, 21], [12, 42], [19, 42], [19, 38]);
  use(s);
  assert.equal(rooms[s.room].id, 6);
  go([0, -2.25], [-8, -2.25]);
  use(s);
  go([0, -2.25], [0, 6]);
  use(s);
  go([19, 42], [36, 42], [36, 38]);
  room(3);
  go([36, 42], [-24, 42]);
  use(s);
  assert.equal(s.mode, "won");
});
import { sit, plead, sentries } from "../src/logic.js";
const lecture = (props = {}) =>
  Object.assign(fresh(), { room: 0, x: 0, z: 4, grace: 0, ...props });
function wait(s, t) {
  for (let i = 0; i < Math.round(t * 50); i++) tick(s, 0.02);
}
test("a stationary student in the open gets challenged and can talk their way out once", () => {
  const s = lecture();
  wait(s, 1.35);
  assert.equal(s.mode, "excuse");
  assert.ok(s.doubt < 60);
  const left = s.left;
  wait(s, 0.5);
  assert.equal(s.left, left);
  assert.equal(plead(s, s.excuse.correct), true);
  assert.equal(s.strikes, 0);
  s.age = 0;
  s.grace = 0;
  s.alarm = 0.999;
  tick(s, 0.01);
  assert.equal(s.strikes, 1);
  assert.equal(s.mode, "play");
});
test("locked gaze follows a moving student, remembers occluded position then releases", () => {
  const s = lecture();
  wait(s, 0.3);
  const g = sentries(s)[0];
  assert.equal(g.status, "Tracking");
  s.x = 0.91;
  tick(s, 0.02);
  let next = sentries(s)[0];
  assert.ok(next.angle > g.angle);
  assert.ok(Math.abs(next.x - g.x) < 0.00001);
  s.x = 5;
  tick(s, 0.02);
  assert.equal(sentries(s)[0].status, "Searching");
  assert.equal(s.focus.Professor.x, 0.91);
  wait(s, 3.7);
  assert.ok(!s.focus.Professor);
});
test("60% doubt means no negotiation; a timed out or bad excuse costs a chance", () => {
  let s = lecture({ doubt: 60, alarm: 0.999 });
  tick(s, 0.02);
  assert.equal(s.strikes, 1);
  for (let wrong of [true, false]) {
    s = lecture();
    wait(s, 1.35);
    if (wrong) plead(s, (s.excuse.correct + 1) % 3);
    else wait(s, 7.1);
    assert.equal(s.strikes, 1);
    assert.equal(s.mode, "play");
  }
});
test("a bench hides the player, cools doubt and restores their exact position", () => {
  const s = lecture({ x: 1.56, z: 4.41, doubt: 67, alarm: 0.4 });
  assert.equal(sit(s), "sit");
  assert.ok(!s.seat.occupied);
  const x = s.x;
  tick(s, 0.02, 1, 0);
  assert.equal(s.x, x);
  wait(s, 4);
  assert.equal(s.alarm, 0);
  assert.ok(s.doubt < 40);
  assert.equal(s.strikes, 0);
  assert.equal(use(s), "stand");
  assert.equal(s.x, 1.56);
  assert.equal(s.z, 4.41);
  const c = fresh();
  c.x = 10;
  c.z = -1.4;
  assert.equal(sit(c), "sit");
  assert.ok(c.seat.bench);
});

import { flights } from "../src/map.js";
test("all five paired flights are independent walkable connections", () => {
  assert.equal(flights.length, 5);
  for (let [l, r, z] of flights) {
    assert.equal(l + r, 11);
    for (let x = -6; x <= 6; x += 0.1)
      assert.ok(inside(x, z) && !solid(layouts[0], x, z));
  }
  assert.ok(!inside(0, 0) && !inside(0, 21));
});
test("a guard keeps sight as you move and loses you to a paper plane", () => {
  let s = fresh();
  Object.assign(s, { grace: 0, x: -9.5, z: -0.35 });
  tick(s, 0.015);
  const g = sentries(s)[0];
  assert.equal(g.status, "Tracking");
  s.z = 1.6;
  tick(s, 0.015);
  const g2 = sentries(s)[0];
  assert.equal(g2.status, "Tracking");
  assert.notEqual(g.angle, g2.angle);
  assert.ok(Math.abs(g.x - g2.x) < 0.0001);
  distract(s);
  tick(s, 0.02);
  assert.ok(!s.seen);
  assert.deepEqual(s.focus, {});
});

import { pickup, seatTarget } from "../src/logic.js";
test("only APJ 1, 10, 7, 11 have chits; all other rooms only give chai once", () => {
  const s = fresh();
  for (const [i, d] of rooms.entries()) {
    const target = [1, 10, 7, 11].includes(d.id),
      n = s.count,
      seconds = s.left;
    s.room = i;
    [s.x, s.z] = d.target;
    assert.equal(pickup(s), target ? "chit" : "chai");
    assert.equal(action(s).item, pickup(s));
    use(s);
    if (s.mode === "quiz") answer(s, 1);
    assert.equal(s.count, n + Number(target));
    assert.equal(s.left, seconds + (target ? 0 : 8));
    assert.equal(pickup(s), null);
    assert.notEqual(action(s)?.kind, "collect");
  }
  assert.equal(s.count, 4);
});
test("no snapping to an empty neighbour when the closest chair is occupied", () => {
  const s = lecture({ x: -6.71, z: 0.15 });
  assert.equal(seatTarget(s).occupied, true);
  assert.equal(sit(s), undefined);
  assert.equal(s.seat, null);
  use(s);
  assert.equal(s.seat, null);
  s.x = -5.29;
  assert.equal(seatTarget(s).occupied, false);
  assert.equal(sit(s), "sit");
  assert.ok(Math.abs(s.x + 5.29) < 0.01);
  assert.equal(sit(s), "stand");
});
