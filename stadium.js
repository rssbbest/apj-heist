import { createBatter } from "./batter.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const R = new T.WebGLRenderer({
    canvas: document.querySelector("#stadium"),
    antialias: true,
  }),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(54, 16 / 9, 0.04, 240);
R.setSize(1024, 576, false);
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFSoftShadowMap;
scene.background = new T.Color(0x9ed6f2);
scene.fog = new T.Fog(0xfff0d5, 33, 117);
let sun = new T.DirectionalLight(0xffe1b1, 2.8);
sun.position.set(-17, 23, -10);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -17,
  right: 17,
  top: 18,
  bottom: -18,
  far: 75,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.normalBias = 0.023;
scene.add(sun, new T.HemisphereLight(0xeafaff, 0xffdaaf, 1.79));
const pi = Math.PI,
  navy = 0x152339,
  ivory = 0xfff8e7,
  red = 0xe94f31,
  kit = 0x1767dc,
  skin = 0xb66c40;
function group(parent = scene, x = 0, y = 0, z = 0) {
  let a = new T.Group();
  parent.add(a);
  a.position.set(x, y, z);
  return a;
}
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(0.5, 12, 9),
  bush = new T.DodecahedronGeometry(0.5, 0),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 12),
  materials = {};
function shape(a, x, y, z, w, h, d, color, geo = cube) {
  let m = new T.Mesh(
    geo,
    (materials[color] ??= new T.MeshStandardMaterial({ color })),
  );
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  a.add(m);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function egg(...v) {
  return shape(...v, ball);
}
function batch(a) {
  let parts = [];
  for (let m of [...a.children])
    if (m.isMesh) {
      m.updateMatrix();
      let geo = (
        m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      ).applyMatrix4(m.matrix);
      let data = new Float32Array(geo.attributes.position.count * 3);
      for (let i = 0; i < data.length; i += 3)
        m.material.color.toArray(data, i);
      geo.setAttribute("color", new T.BufferAttribute(data, 3));
      parts.push(geo);
      a.remove(m);
    }
  if (parts.length) {
    let m = new T.Mesh(
      mergeGeometries(parts),
      new T.MeshStandardMaterial({ vertexColors: true }),
    );
    m.castShadow = m.receiveShadow = true;
    a.add(m);
  }
}
function paint(w, h, fn) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  fn(c.getContext("2d"), w, h);
  let tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
function panel(a, x, y, z, w, h, tex, flat = false) {
  let m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({
      map: tex,
      transparent: true,
      side: T.DoubleSide,
    }),
  );
  m.receiveShadow = true;
  a.add(m);
  m.position.set(x, y, z);
  if (flat) m.rotation.x = -pi / 2;
  return m;
}
const ground = group();
const turf = paint(1024, 1024, (g, w, h) => {
  g.fillStyle = "#63a046";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 200000; i++) {
    g.fillStyle = i % 2 ? "#16361839" : "#f1f7993d";
    g.fillRect(
      Math.random() * w,
      Math.random() * h,
      1 + Math.random() * 4,
      1 + Math.random() * 8,
    );
  }
});
turf.wrapS = turf.wrapT = T.RepeatWrapping;
turf.repeat.set(16, 16);
panel(scene, 0, 0, 0, 170, 170, turf, true);
for (let i = 0; i < 7; i++) {
  let strip = new T.Mesh(
    new T.RingGeometry(35 + i * 1.28, 36.28 + i * 1.28, 180),
    new T.MeshStandardMaterial({ color: 0xb34e39 }),
  );
  strip.rotation.x = -pi / 2;
  strip.position.y = 0.018;
  strip.scale.y = 1.32;
  scene.add(strip);
  let edge = new T.Mesh(
    new T.RingGeometry(35 + i * 1.28, 35.09 + i * 1.28, 180),
    (materials[ivory] ??= new T.MeshStandardMaterial({ color: ivory })),
  );
  edge.rotation.x = -pi / 2;
  edge.position.y = 0.035;
  edge.scale.y = 1.32;
  scene.add(edge);
}
let rand = 11;
function random() {
  rand = (rand * 16807) % 2147483647;
  return rand / 2147483647;
}
for (let i = 0; i < 120; i++) {
  let a = i * 0.05236,
    x = 57 * Math.sin(a),
    z = 68 * Math.cos(a);
  shape(ground, x, 2, z, 0.65, 5, 0.65, 0x553622);
  for (let j = 0; j < 3; j++)
    shape(
      ground,
      x + random() * 3,
      4.2 + j * 1.5 + random(),
      z + random() * 3,
      7,
      6,
      7,
      [0x194635, 0x286443, 0x4c8545][j],
      bush,
    );
}
for (let i = -5; i <= 5; i++) {
  let x = i * 12,
    h = 10 + random() * 12;
  shape(ground, x, h / 2, -76, 11.8, h, 9, 0xae876c);
  shape(ground, x, h + 0.8, -76, 6, 1.6, 5, 0x8a786f);
  for (let j = 2; j < h; j += 2.6)
    for (let k = -2; k <= 2; k++)
      shape(ground, x + k * 2, j, -71.4, 1.32, 1.6, 0.25, 0x405366);
}
for (let z of [-18, 0, 18])
  for (let i = 0; i < 10; i++) {
    shape(
      ground,
      -45 - i * 0.78,
      0.29 + i * 0.56,
      z,
      0.81,
      0.58,
      16.9,
      i % 2 ? 0xb96c49 : 0xc87b53,
    );
    for (let j = 0; j < 2; j++)
      shape(
        ground,
        -44.9 - i * 0.78,
        0.14 + i * 0.56 + j * 0.28,
        z - 7.7,
        0.84,
        0.3,
        1.1,
        0xf2cca0,
      );
  }
for (let x of [-37, 37])
  for (let z of [-41, 41]) {
    shape(ground, x, 9, z, 0.24, 18, 0.24, navy, tube);
    shape(ground, x, 18, z, 6, 2, 0.3, navy);
    for (let i = -3; i <= 3; i++)
      for (let j of [-0.46, 0.46])
        shape(ground, x + i * 0.79, 18 + j, z + 0.2, 0.62, 0.6, 0.2, ivory);
  }
batch(ground);
const sign = paint(1024, 128, (g) => {
  g.fillStyle = "#112d37";
  g.fillRect(0, 0, 1024, 128);
  g.fillStyle = "#ebff77";
  g.font = "900 70px Arial";
  g.textAlign = "center";
  g.fillText("NSUT   /   SPORTS COMPLEX", 512, 88, 980);
});
for (let i = -2; i <= 2; i++) {
  let a = group(scene, 29 * Math.sin(i * 0.54), 1, -38 * Math.cos(i * 0.54));
  a.rotation.y = -i * 0.54;
  for (const angle of [0, pi]) {
    const board = panel(a, 0, 0, 0, 16, 2, sign);
    board.material.side = T.FrontSide;
    board.rotation.y = angle;
  }
}
const pitch = group(),
  goal = group();
shape(pitch, 0, 0.009, 0, 3.3, 0.02, 22, 0xd7b787);
for (let d of [-1, 1]) {
  shape(pitch, 0, 0.024, d * 8.8, 3.3, 0.008, 0.07, ivory);
  for (let j = -1; j <= 1; j++)
    shape(pitch, j * 0.139, 0.409, d * 9.95, 0.05, 0.82, 0.05, 0xffcd5b, tube);
  shape(pitch, 0, 0.835, d * 9.95, 0.35, 0.04, 0.045, ivory);
  shape(goal, d * 3.66, 1.24, 10, 0.115, 2.48, 0.115, ivory, tube);
  shape(goal, d * 8, 0.02, 4, 0.08, 0.02, 12, ivory);
}
shape(goal, 0, 2.46, 10, 7.42, 0.115, 0.115, ivory);
shape(goal, 0, 0.02, 10, 24, 0.02, 0.07, ivory);
shape(goal, 0, 0.02, -2, 16, 0.02, 0.07, ivory);
for (let side of [-1, 1]) {
  for (let n = 0; n < 13; n++)
    shape(goal, side * 3.66, 0.18 * n, 10.48, 0.015, 0.015, 0.96, ivory);
  for (let n = 1; n <= 5; n++)
    shape(goal, side * 3.66, 1.17, 10 + 0.19 * n, 0.015, 2.34, 0.015, ivory);
}
batch(goal);
batch(pitch);
let shirt = 1;
function athlete(a, color, keeper = false) {
  const number = color === kit ? 7 : keeper ? 1 : ++shirt,
    skin = [0xb66c40, 0x93492a, 0xcb8853, 0x844525][number % 4];
  let root = group(a),
    body = group(root, 0, 0.91, 0),
    legs = [],
    arms = [];
  egg(body, 0, 0.315, 0, 0.555, 0.755, 0.369, color);
  shape(body, 0, 0.019, 0, 0.435, 0.257, 0.317, navy);
  egg(body, 0, 0.84, 0.013, 0.301, 0.384, 0.326, skin);
  egg(body, 0, 0.962, -0.03, 0.32, 0.213, 0.337, navy);
  for (let i of [-1, 1]) {
    egg(body, 0.071 * i, 0.852, 0.193, 0.03, 0.039, 0.025, navy);
    let leg = group(root, i * 0.132, 0.92, 0),
      arm = group(body, i * 0.29, 0.544, 0);
    egg(leg, 0, -0.223, 0, 0.203, 0.573, 0.244, navy);
    let shin = (leg.shin = group(leg, 0, -0.443, 0)),
      fore = (arm.fore = group(arm, 0, -0.285, 0));
    shape(shin, 0, -0.135, 0, 0.16, 0.055, 0.18, color, tube);
    egg(shin, 0, -0.195, 0, 0.158, 0.483, 0.179, ivory);
    egg(shin, 0, -0.407, 0.061, 0.187, 0.14, 0.34, navy);
    egg(arm, 0, -0.127, 0, 0.173, 0.401, 0.226, color);
    egg(fore, 0, -0.151, 0, 0.137, 0.408, 0.146, skin);
    egg(
      fore,
      0,
      -0.357,
      0,
      keeper ? 0.21 : 0.145,
      0.21,
      0.16,
      keeper ? ivory : skin,
    );
    batch(shin);
    batch(fore);
    batch(arm);
    batch(leg);
    arms.push(arm);
    legs.push(leg);
  }
  batch(body);
  let num = paint(128, 128, (g) => {
    g.fillStyle = "white";
    g.font = "900 94px Arial";
    g.textAlign = "center";
    g.fillText(String(number), 64, 104);
  });
  panel(body, 0, 0.335, -0.205, 0.36, 0.39, num).rotation.y = pi;
  root.pose = (step, reach) => {
    body.rotation.y = step * 0.26;
    body.rotation.x = Math.abs(step) * 0.17;
    body.position.y = 0.91 + Math.abs(step) * 0.06;
    for (let i = 0; i < 2; i++) {
      legs[i].rotation.x = step * (i ? 1 : -1);
      arms[i].rotation.x = step * (i ? -1 : 1);
      legs[i].shin.rotation.x = Math.max(0, legs[i].rotation.x) * 0.87;
      arms[i].fore.rotation.x = keeper ? -0.18 : -0.32 - Math.abs(step) * 0.9;
      arms[i].rotation.z = (i ? 1 : -1) * reach;
    }
  };
  root.arms = arms;
  root.legs = legs;
  return root;
}
const poseBat = createBatter({
  T,
  pitch,
  group,
  shape,
  egg,
  tube,
  batch,
  paint,
  panel,
  kit,
  navy,
  ivory,
});
let bowler = athlete(pitch, red),
  keeper = athlete(goal, 0x92d428, true),
  striker = athlete(goal, red),
  invader = athlete(pitch, 0xeb7733);

keeper.rotation.y = pi;
let cherry = egg(pitch, 0, 0, 0, 0.151, 0.151, 0.151, 0xd81524);
let soccer = group(goal);
egg(soccer, 0, 0, 0, 0.396, 0.396, 0.396, ivory);
for (let i = 0; i < 12; i++) {
  let a = i * 2.4,
    y = (i + 0.5) / 6 - 1,
    r = Math.sqrt(1 - y * y);
  shape(
    soccer,
    0.164 * r * Math.cos(a),
    0.164 * y,
    0.164 * r * Math.sin(a),
    0.117,
    0.117,
    0.117,
    navy,
    bush,
  );
}
const fielders = [];
for (let x of [-1, 1])
  for (let z of [-17, -6, 5]) {
    const field = athlete(pitch, red);
    field.position.set(x * (z === 5 ? 15 : 11), 0, z);
    fielders.push({ field, x: field.position.x, z });
  }
let dog = group(pitch);
egg(dog, 0, 0.45, 0, 1, 0.5, 0.45, 0xad5826);
egg(dog, 0.48, 0.76, 0, 0.47, 0.51, 0.45, 0xdf9448);
for (let i of [-1, 1])
  for (let j of [-1, 1])
    shape(dog, i * 0.31, 0.21, j * 0.14, 0.1, 0.43, 0.11, 0x89401a);
soccer.traverse((m) => {
  if (m.isMesh) {
    m.renderOrder = 9;
    m.material = m.material.clone();
    m.material.depthTest = false;
  }
});
const trackScene = group(),
  runner = athlete(trackScene, kit),
  crowd = [],
  gold = [];
let finishLine = group(trackScene);
for (let i = 0; i < 18; i++)
  for (let j = 0; j < 2; j++)
    shape(
      finishLine,
      35.25 + i * 0.5,
      0.052,
      j * 0.49,
      0.5,
      0.019,
      0.49,
      (j + i) % 2 ? navy : ivory,
    );
for (let i of [34.6, 44.45])
  shape(finishLine, i, 2.45, 0, 0.18, 4.9, 0.18, navy);
batch(finishLine);
panel(finishLine, 39.5, 4.7, 0, 10, 1.26, sign);

function place(m, a, r) {
  m.position.set(r * Math.cos(a), 0.06, -r * 1.32 * Math.sin(a));
  m.rotation.y = Math.atan2(-Math.sin(a), -1.32 * Math.cos(a));
}
function trackView(a, t) {
  if (!crowd.length) {
    for (let i = 0; i < 20; i++)
      crowd.push(
        athlete(trackScene, [red, 0xf2ad28, 0x4a279b, 0x30ba9d][i % 4]),
      );
    for (let i = 0; i < 72; i++) {
      let q = group(trackScene);
      shape(q, 0, 0, 0, 0.77, 0.115, 0.77, 0xffaf09, tube).rotation.x = pi / 2;
      shape(q, 0, 0, 0, 0.58, 0.134, 0.58, 0xffe44f, tube).rotation.x = pi / 2;
      shape(q, 0, 0, 0, 0.135, 0.36, 0.15, 0xb56902);
      batch(q);
      gold.push(q);
    }
  }
  place(runner, a.a, a.r);
  runner.rotation.y -= a.side * 0.39;
  runner.pose(Math.sin(a.step) * 0.79, 0.14);
  for (let [i, q] of a.tokens.entries()) {
    let m = gold[i];
    m.visible = !q.taken && q.a - a.a < 1.5 && q.a > a.a - 0.12;
    if (m.visible) {
      place(m, q.a, q.r);
      m.position.y = 1 + 0.11 * Math.sin(t * 5 + i);
      m.rotation.y += t * 3.9 + i;
    }
  }
  for (let [i, q] of a.students.entries()) {
    let m = crowd[i];
    m.visible = q.a - a.a < 1.4 && q.a > a.a - 0.21;
    if (m.visible) {
      place(m, q.a, q.r);
      m.pose(Math.sin(t * 10 + i) * 0.64, 0.15);
    }
  }
  const p = runner.position,
    v = new T.Vector3(-Math.sin(a.a), 0, -1.32 * Math.cos(a.a)).normalize();
  cam.position.copy(p).addScaledVector(v, -5.05 - a.v * 0.083);
  cam.position.y = 3.2 + Math.sin(a.step * 2) * 0.035;
  cam.lookAt(p.x + v.x * 5, 1.05, p.z + v.z * 5);
  sun.position.set(p.x - 17, 23, p.z - 10);
  sun.target.position.copy(p);
}
scene.add(sun.target);

const marker = new T.Mesh(
  new T.RingGeometry(0.22, 0.31, 32),
  new T.MeshBasicMaterial({ color: 0xe9ff55, side: T.DoubleSide }),
);
marker.rotation.x = -pi / 2;
pitch.add(marker);
const trail = Array.from({ length: 7 }, (_, i) =>
  egg(
    pitch,
    0,
    0,
    0,
    0.15 - i * 0.016,
    0.15 - i * 0.016,
    0.15 - i * 0.016,
    i < 3 ? 0xff7a41 : 0xffdf86,
  ),
);
function flight(m, f, b) {
  const u = Math.max(0, (f - b.bounce) / (1 - b.bounce));
  const x =
    b.line *
    (b.spin
      ? -0.42 * Math.min(1, f / b.bounce) + 0.91 * u
      : b.kind === "SWING"
        ? 0.52 * f * f * f
        : 0.39 * f);
  m.position.set(
    x,
    0.11 +
      (f < b.bounce
        ? 2.13 * (1 - (f / b.bounce) ** 2)
        : b.height * (1.25 * u - 0.25 * u * u)),
    -9.25 + 18.4 * f,
  );
}
export function render({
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
}) {
  let menu = mode === "menu",
    cr = sport === "cricket",
    replay = mode === "replay",
    live = mode === "live";
  trackScene.visible = !menu && sport === "running";
  if (trackScene.visible) {
    pitch.visible = goal.visible = false;
    trackView(race, t);
    R.render(scene, cam);
    return;
  }
  sun.position.set(-17, 23, -10);
  sun.target.position.set(0, 0, 0);
  marker.visible = false;
  for (const dot of trail) dot.visible = false;
  pitch.visible = menu || cr;
  goal.visible = !cr && !menu;
  let f = live
    ? Math.min(1.15, Math.max(0, (age - (cr ? runup : 0.65)) / speed))
    : 0;
  if (menu) {
    cam.position.set(9 + 7 * Math.sin(t * 0.23), 29, 47);
    cam.lookAt(-10, 1, -4);
    cherry.visible = dog.visible = invader.visible = false;
    poseBat(null, 0, 0, false, false, 0, 0, t);
    bowler.position.set(0.2, 0, -10);
  } else if (cr) {
    cam.position.set(0.65, 2.88, 13.84);
    cam.lookAt(
      replay && hit ? aim * Math.max(0, age - 0.12) * 3 : 0,
      0.66 +
        (replay && hit === 6
          ? Math.sin(Math.max(0, age - 0.13) * 8.7) * 0.48
          : 0),
      5.4,
    );
    cam.position.z -= replay ? 0.14 - age * 0.62 : f * 0.14;
    const contact = poseBat(
      live || replay ? ballInfo : null,
      f,
      age,
      live,
      replay,
      aim,
      hit,
      t,
    );
    for (let { field, x, z } of fielders) {
      let chase =
        replay && hit && aim === Math.sign(x) ? Math.sin(age * 4.36) : 0;
      field.position.x = x + Math.sin(t * 1.8 + z) * 0.86 - 2 * chase * aim;
      field.rotation.y = -Math.sign(x) * (0.52 + chase);
      field.pose(Math.sin(t * 11 + z) * (0.23 + chase * 0.5), 0.25 + chase);
    }
    bowler.position.set(0.39, 0, -9.4 - Math.max(0, runup - age) * 4);
    bowler.pose(live && age < runup ? Math.sin(age * 15) * 0.61 : 0, 0.11);
    bowler.rotation.z = live
      ? -0.23 * Math.sin(Math.min(1, age / runup) * pi)
      : 0;
    bowler.arms[1].rotation.x = live ? -1.3 * Math.max(0, 1 - f * 4) : 0;
    bowler.arms[0].rotation.x = live
      ? 3.14 * Math.min(1, age / runup) + 3.14 * Math.min(1, f * 3)
      : 0;
    cherry.visible = live || replay;

    if (live) {
      flight(cherry, Math.min(0.96, f), ballInfo);
      if (age < runup) {
        cherry.position.set(
          0.1,
          1.44 - 0.72 * Math.cos((pi * age) / runup),
          bowler.position.z - 0.72 * Math.sin((pi * age) / runup),
        );
      }
      marker.visible = f < ballInfo.bounce;
      flight(marker, ballInfo.bounce, ballInfo);
      marker.position.y = 0.055;
      trail.forEach((dot, i) => {
        const u = Math.min(0.96, f) - 0.013 * (i + 1);
        dot.visible = u > 0;
        if (dot.visible) flight(dot, u, ballInfo);
      });
    }
    if (replay) {
      const k = Math.max(0, (age - 0.095) / 0.395);
      if (age < 0.095) flight(cherry, 0.96 + (0.04 * age) / 0.095, ballInfo);
      else
        cherry.position.set(
          contact.x + aim * k * (ballInfo.height > 1 ? 28 : 16),
          Math.max(
            0.11,
            contact.y * (1 - k) +
              (hit === 6 ? 9 : hit === 4 ? 1.5 : 0.38) * Math.sin(pi * k),
          ),
          contact.z - k * (hit ? 30 : -7),
        );
    }
    dog.visible = stage === 1;
    invader.visible = stage === 2;
    for (let a of [dog, invader])
      a.position.set(blocked * (5 + 0.8 * Math.sin(3 * t)), 0, 2);
    invader.pose(Math.sin(t * 9) * 0.53, 0.25);
  } else {
    cam.position.set(0, 3.65, 16.6);
    cam.lookAt(0, 0.86, 6.5);
    let k = replay ? 1 : f,
      d = dive ?? 0,
      j = Math.min(1, k * 1.6);
    cam.position.x = dir * k * 0.65;
    cam.position.z -= k * 0.85;
    keeper.position.set(
      d * j * 1.92 + (1 - j) * 0.24 * Math.sin(t * 7),
      (d ? (high ? 1.48 : 0.77) : 0) * j + 0.056 * Math.abs(Math.sin(t * 9)),
      9.59,
    );
    keeper.rotation.z = d * j * 1.16;
    keeper.pose(0, 0.75 + (dive !== null ? j * 1.71 : 0));
    striker.position.set(
      -0.33,
      0,
      -1.36 - (live ? Math.max(0, 0.65 - age) * 3 : 0),
    );
    striker.pose(live && age < 0.65 ? Math.sin(age * 15) * 0.58 : 0, 0.35);
    if (k > 0) striker.legs[1].rotation.x = -1.28 * Math.max(0, 1 - k * 2);
    soccer.position.set(
      dir * 2.98 * k,
      0.205 + (high ? 1.92 : 0.55) * k + 0.57 * Math.sin(pi * k),
      -1 + 10.63 * k,
    );
    if (replay)
      soccer.position.z += hit
        ? -Math.min(age * 7, 5)
        : Math.min(age * 5, 1.23);
    soccer.rotation.x = t * 7;
  }
  R.render(scene, cam);
}
