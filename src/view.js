import * as T from "three";
import {
  pickup,
  seatTarget,
  rooms,
  sentries,
  layouts,
  ray,
  clamp,
} from "./logic.js";
import { height } from "./map.js";
import { campus } from "./campus.js";
import { group, character, box, bake, cyl, label } from "./models.js";
const pi = Math.PI;
function cone(a) {
  const segments = 52,
    coords = new Float32Array(segments * 9),
    geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(coords, 3));
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.32,
    side: T.DoubleSide,
    color: 0xf64b1b,
    depthWrite: false,
  });
  const mesh = new T.Mesh(geo, mat);
  a.add(mesh);
  mesh.frustumCulled = false;
  mesh.update = (guard, blocks, hall, wide) => {
    let { x, z, angle, arc, range } = guard;
    mat.color.set(
      guard.status === "Tracking"
        ? 0xff1d00
        : guard.status === "Searching"
          ? 0xffb321
          : guard.role === "CCTV"
            ? 0x098aff
            : 0xff481b,
    );
    mesh.visible = !guard.off;
    if (!mesh.visible) return;
    let y = (u) => (hall ? height(u) + 0.17 : 0.063),
      last;
    for (let i = 0; i <= segments; i++) {
      let theta = angle - arc + (2 * arc * i) / segments,
        dx = Math.sin(theta),
        dz = Math.cos(theta);
      let l = ray(blocks, x, z, dx, dz, range);
      if (!hall) {
        const w = wide ? 14 : 10,
          h = wide ? 10 : 7;
        if (dx) l = Math.min(l, (Math.sign(dx) * w - x) / dx);
        if (dz) l = Math.min(l, (Math.sign(dz) * h - z) / dz);
      }
      let u = x + dx * l,
        p = [u, y(u), z + dz * l];
      if (i) coords.set([x, y(x), z, ...last, ...p], (i - 1) * 9);
      last = p;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return mesh;
}
export function createView(el) {
  const R = new T.WebGLRenderer({
    canvas: el,
    antialias: true,
    powerPreference: "high-performance",
  });
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFShadowMap;
  const S = new T.Scene(),
    C = new T.OrthographicCamera(-10, 10, 7, -7, 0.1, 140);
  S.background = new T.Color(0x12242c);
  const sun = new T.DirectionalLight(0xffebc4, 2.04),
    ambient = new T.HemisphereLight(0xfff7ed, 0xcab294, 1.95);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.035;
  Object.assign(sun.shadow.camera, {
    left: -21,
    right: 21,
    bottom: -19,
    top: 19,
    far: 90,
  });
  sun.shadow.camera.updateProjectionMatrix();
  S.add(sun, sun.target, ambient);
  function resize() {
    R.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    R.setSize(innerWidth, innerHeight);
    C.aspect = innerWidth / innerHeight;
  }
  addEventListener("resize", resize);
  resize();
  const cache = new Map(),
    hero = character("player", 0xffb21e),
    actors = [],
    slip = group(S),
    plane = group(S);
  S.add(hero);
  box(slip, 0, 0, 0, 0.893, 1.16, 0.091, 0xffdf76);
  box(slip, 0, 0, 0.058, 0.75, 0.931, 0.032, 0xfff8d8);
  for (let i = 0; i < 4; i++)
    box(slip, 0, 0.259 - i * 0.158, 0.09, 0.55, 0.039, 0.02, 0x35455a);
  bake(slip);
  const cup = group(S);
  cyl(cup, 0, 0, 0, 0.89, 0.82, 0.89, 0x11ad8d);
  cyl(cup, 0, 0.421, 0, 0.97, 0.098, 0.97, 0xfff9dd);
  cyl(cup, 0, 0.477, 0, 0.82, 0.025, 0.82, 0x874124);
  cyl(cup, 0, -0.35, 0, 0.925, 0.064, 0.925, 0xfff6cd);
  const handle = new T.Mesh(
    new T.TorusGeometry(0.24, 0.073, 8, 20),
    new T.MeshStandardMaterial({ color: 0x0a8768 }),
  );
  cup.add(handle);
  handle.position.set(0.49, 0.01, 0);
  bake(cup);
  const marker = new T.Mesh(
    new T.TorusGeometry(0.48, 0.052, 8, 32),
    new T.MeshBasicMaterial({
      color: 0x61ffbb,
      depthTest: false,
      transparent: true,
      opacity: 0.93,
      depthWrite: false,
    }),
  );
  marker.rotation.x = Math.PI / 2;
  marker.renderOrder = 12;
  S.add(marker);
  let ring = new T.Mesh(
    new T.TorusGeometry(0.78, 0.059, 8, 44),
    new T.MeshBasicMaterial({ color: 0xffcc23 }),
  );
  ring.rotation.x = pi / 2;
  S.add(ring);
  let wing = new T.BufferGeometry();
  wing.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        -0.6, 0, -0.5, 0.78, 0, 0, -0.4, 0.12, 0, -0.4, 0.12, 0, 0.78, 0, 0,
        -0.6, 0, 0.5,
      ],
      3,
    ),
  );
  plane.add(
    new T.Mesh(
      wing,
      new T.MeshBasicMaterial({ side: T.DoubleSide, color: 0xffffff }),
    ),
  );
  let sitting = 0,
    current,
    previous,
    phase = 0,
    cx = 0,
    cz = 0;
  function change(room) {
    if (current) S.remove(current);
    if (!cache.has(room)) cache.set(room, campus(room));
    current = cache.get(room);
    S.add(current);
    for (let a of actors) a.root.visible = false;
  }
  function enemy(role, k) {
    let old = actors.find((a) => a.role === role && a.k === k);
    if (old) return old;
    let root = group(S),
      model = role === "CCTV" ? group() : character(role);
    if (role === "CCTV") {
      box(model, 0, 1.72, 0, 0.409, 0.468, 0.727, 0x12202a);
      cyl(model, 0, 1.89, 0.393, 0.18, 0.1, 0.18, 0x128dfa);
      bake(model);
    }
    root.add(model);
    let a = { role, k, root, model, beam: cone(root) };
    actors.push(a);
    return a;
  }
  function project(x, y, z) {
    let v = new T.Vector3(x, y, z).project(C);
    return [((v.x + 1) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2];
  }
  function draw(s, dt, t) {
    const intro = s.mode === "title",
      hall = s.room < 0,
      wide = s.room === 3,
      changed = previous !== s.room,
      flat = (x) => (hall ? height(x) : 0);
    if (changed) {
      change(s.room);
      previous = s.room;
    }
    let targetX = hall
        ? clamp(
            s.x,
            -27 + Math.min(10.8, C.aspect * 5.7),
            (s.z > 32 ? 42 : 27) - Math.min(9.7, C.aspect * 5),
          )
        : clamp(s.x * 0.46, wide ? -4.8 : -2.4, wide ? 4.8 : 2.4),
      targetZ = hall ? clamp(s.z, -0.36, 42.4) : clamp(s.z * 0.56, -4, 4);
    if (changed || intro) {
      cx = targetX;
      cz = targetZ;
    }
    cx += (targetX - cx) * Math.min(1, dt * 8);
    cz += (targetZ - cz) * Math.min(1, dt * 8);
    let zoom = intro ? 4.7 : hall ? 8.3 : 8.15;
    if (!intro && !hall) zoom = wide ? 10.44 : 8.64;
    C.top = zoom;
    C.bottom = -zoom;
    C.right = zoom * C.aspect;
    C.left = -C.right;
    C.updateProjectionMatrix();
    let y = flat(cx),
      focus = intro
        ? new T.Vector3(-21.72, 1.48, -1.15)
        : new T.Vector3(cx, y + 1.18, cz);
    C.position
      .copy(focus)
      .add(
        intro
          ? new T.Vector3(9 + Math.sin(t * 0.25), 9, 16)
          : new T.Vector3(0, 23, 18),
      );
    C.lookAt(focus);
    C.updateMatrixWorld();
    // Snap the light-space centre to whole shadow texels so shadows do not crawl as the camera pans.
    const offset = new T.Vector3(-8, 18, 9),
      axis = offset.clone().normalize();
    const right = new T.Vector3().crossVectors(S.up, axis).normalize(),
      up = new T.Vector3().crossVectors(axis, right);
    const anchor = focus.clone();
    for (const [v, span] of [
      [right, 42],
      [up, 38],
    ]) {
      const step = span / sun.shadow.mapSize.x,
        d = anchor.dot(v);
      anchor.addScaledVector(v, Math.round(d / step) * step - d);
    }
    sun.position.copy(anchor).add(offset);
    sun.target.position.copy(anchor);
    let dark = wide && s.age % 8 > 5;
    ambient.intensity = dark ? 0.92 : 1.95;
    sun.intensity = dark ? 0.35 : 2.04;
    if (s.walking && s.mode === "play") phase += dt * 13;
    sitting = clamp(sitting + (s.seat ? 1 : -1) * dt * 5, 0, 1);
    hero.pose(s.walking ? phase : t * 3, s.walking ? 0.78 : 0.065, sitting);
    hero.position.set(
      intro ? -17.42 : s.x,
      flat(s.x) + 0.035 - sitting * (s.seat?.bench ? 0.04 : 0.33),
      intro ? 1.09 : s.z,
    );
    hero.rotation.y = intro ? 0.214 : s.angle;
    plane.visible = s.decoy > 2.22;
    if (plane.visible) {
      let k = 3.25 - s.decoy;
      plane.position.set(
        s.throwX + 6 * k,
        flat(s.throwX) + 1.3 + 1.8 * Math.sin(k * pi),
        s.throwZ - 2 * k,
      );
      plane.rotation.z = 0.34 - k;
    }
    for (let a of actors) a.root.visible = false;
    let blocks = layouts[s.room + 1];
    for (let [k, g] of sentries(s).entries()) {
      if (Math.abs(g.x - cx) > zoom * C.aspect + 9 || Math.abs(g.z - cz) > 20)
        continue;
      let a = enemy(g.role, k);
      a.root.visible = true;
      a.model.position.set(g.x, flat(g.x) + 0.04, g.z);
      a.model.rotation.y = g.off ? pi : g.angle;
      a.model.pose?.(s.age * 6, g.off || g.moving === false ? 0.04 : 0.47);
      a.beam.update(g, blocks, hall, wide);
      if (intro) a.beam.visible = false;
    }
    const seat = seatTarget(s);
    marker.visible = !!seat && !intro;
    if (seat) {
      marker.position.set(seat.x, flat(seat.x) + 0.86, seat.z);
      marker.material.color.set(seat.occupied ? 0xff6148 : 0x4cffe0);
    }
    const item = pickup(s);
    slip.visible = item === "chit";
    cup.visible = item === "chai";
    ring.visible = !!item;
    if (item) {
      ring.material.color.set(cup.visible ? 0x02c58a : 0xffcc23);
      let [x, z] = rooms[s.room].target;
      slip.position.set(x, 1.23 + 0.17 * Math.sin(t * 4), z);
      slip.rotation.y = Math.sin(t * 2) * 0.65;
      slip.rotation.x = -0.4;
      cup.position.copy(slip.position);
      cup.rotation.y = Math.sin(t * 2) * 0.37;
      ring.position.set(x, 0.085, z);
      ring.scale.setScalar(1 + 0.1 * Math.sin(t * 4));
    }
    R.render(S, C);
  }
  return { draw, project };
}
