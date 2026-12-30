import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const pi = Math.PI,
  canvas = document.querySelector("canvas"),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(36, 1.1, 0.1, 70);
cam.position.set(0, 12.8, 14);
cam.lookAt(0, 0, 0);
cam.updateMatrixWorld();
const R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
R.setSize(880, 800);
R.setPixelRatio(1);
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFSoftShadowMap;
const sun = new T.DirectionalLight(0xffefcf, 2.65);
sun.position.set(-4, 9, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, {
  left: -8,
  right: 8,
  top: 8,
  bottom: -8,
  far: 30,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias = 0.025;
const rim = new T.DirectionalLight(0xad8aff, 2);
rim.position.set(4, 3, -4);
scene.add(sun, rim, new T.HemisphereLight(0xfffaff, 0x9770bc, 0.86));
function group(parent, x = 0, y = 0, z = 0) {
  let a = new T.Group();
  parent.add(a);
  a.position.set(x, y, z);
  return a;
}
const mat = new Map(),
  sphere = new T.SphereGeometry(1, 24, 16);
function mesh(p, geo, c, x, y, z, lit = true) {
  const k = c + lit;
  if (!mat.has(k))
    mat.set(
      k,
      lit
        ? new T.MeshStandardMaterial({ color: c, roughness: 0.42 })
        : new T.MeshBasicMaterial({ color: c }),
    );
  const m = new T.Mesh(geo, mat.get(k));
  m.receiveShadow = lit;
  m.castShadow = lit && p !== scene;
  p.add(m);
  m.position.set(x, y, z);
  return m;
}
function orb(p, c, x, y, z, w, h = w, d = w, lit = true) {
  const m = mesh(p, sphere, c, x, y, z, lit);
  m.scale.set(w, h, d);
  return m;
}
function box(p, c, x, y, z, w, h, d, r = 0.09, lit = true) {
  return mesh(p, new RoundedBoxGeometry(w, h, d, 2, r), c, x, y, z, lit);
}
function ring(p, c, y, r, b, lit = true) {
  const m = mesh(p, new T.TorusGeometry(r, b, 10, 56), c, 0, y, 0, lit);
  m.rotation.x = pi / 2;
  return m;
}
function label(p, str, x, y, z, w, h, bg, fg) {
  const a = document.createElement("canvas");
  a.width = 512;
  a.height = 160;
  const g = a.getContext("2d");
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(0, 0, 512, 160, 60);
  g.fill();
  g.font = str.length === 1 ? "1000 135px Arial" : "1000 112px Arial";
  g.textAlign = "center";
  g.fillStyle = fg;
  if (str.length === 1) {
    g.translate(256, 0);
    g.scale(2.25, 1);
    g.fillText(str, 0, 129);
  } else g.fillText(str, 256, 119, 460);
  const map = new T.CanvasTexture(a);
  map.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    }),
  );
  p.add(s);
  s.position.set(x, y, z);
  s.scale.set(w, h, 1);
  s.renderOrder = 10;
  return s;
}
const ink = "#130d28",
  cream = "#fff3d3",
  gold = "#ffbe29";
box(scene, "#261349", 0, -0.64, 0, 10.12, 1, 10.8, 0.45);
box(scene, "#9041de", 0, -0.28, 0, 10.2, 0.24, 10.8, 0.12);
box(scene, "#483288", 0, -0.15, 0, 10, 0.35, 10.63, 0.17);
box(scene, "#25194f", 0, 0.014, 0, 9.34, 0.14, 10, 0.07);
for (let s of [-1, 1]) {
  box(scene, "#5af8fb", s * 4.8, 0.054, 0, 0.065, 0.05, 9.73, 0.02, false);
  for (let i = 0; i < 21; i++)
    orb(
      scene,
      i % 2 ? gold : cream,
      (i - 10) * 0.443,
      0.113,
      s * 5.12,
      0.073,
      0.063,
      0.073,
      false,
    );
}
export const holes = Array.from("QWEASDZXC", (key, i) => {
  const x = ((i % 3) - 1) * 3.04,
    z = (Math.floor(i / 3) - 1) * 3.22 + 0.05;
  const h = group(scene, x, 0, z);
  box(h, "#392969", 0, 0.091, 0, 2.91, 0.1, 3.08, 0.05);
  ring(h, "#15112d", 0.16, 1.02, 0.17);
  ring(h, "#7853c4", 0.232, 1.012, 0.127);
  const light = ring(h, "#aea0e9", 0.343, 1.025, 0.029, false);
  orb(h, "#0b0719", 0, 0.238, 0, 0.963, 0.042, 0.963, false);
  const cap = box(h, "#564283", -1.065, 0.24, 1.04, 0.68, 0.21, 0.47, 0.09);
  label(h, key, -1.065, 0.38, 1.04, 0.64, 0.39, "#362753", cream);
  const body = group(h, 0, 0.27, 0),
    face = group(body, 0, 0.79, 0);
  face.rotation.x = -0.53;
  const neck = orb(body, "#824532", 0, 0.38, 0, 0.61, 0.59, 0.57);
  const eyes = [],
    paws = [];
  const fur = "#9c5037";
  orb(face, fur, 0, 0, 0, 0.775, 0.731, 0.68);
  for (let s of [-1, 1]) {
    orb(face, fur, 0.604 * s, 0.33, 0, 0.208);
    orb(face, "#ffac8e", 0.612 * s, 0.34, 0.113, 0.139);
    eyes.push(orb(face, ink, 0.252 * s, 0.059, 0.64, 0.072, 0.105, 0.053));
    eyes.push(orb(face, "white", 0.252 * s - 0.013, 0.093, 0.687, 0.023));
    orb(face, "#ff9183", 0.449 * s, -0.092, 0.526, 0.098, 0.054, 0.035);
    const paw = group(face, s * 0.615, -0.419, 0.39);
    paws.push(paw);
    orb(paw, "#ffbf8e", 0, 0, 0, 0.185, 0.151, 0.18);
    for (let j = -1; j < 2; j++)
      orb(paw, cream, j * 0.081, -0.055, 0.128, 0.038, 0.075, 0.039);
  }
  orb(face, "#ffcf9b", 0, -0.179, 0.611, 0.308, 0.201, 0.122);
  orb(face, "#372137", 0, -0.082, 0.738, 0.139, 0.084, 0.081);
  box(face, cream, 0, -0.371, 0.664, 0.141, 0.141, 0.054, 0.02);
  const hat = orb(face, cream, 0, 0.501, 0, 0.678, 0.341, 0.61);
  const peak = orb(face, cream, 0, 0.403, 0.46, 0.652, 0.066, 0.387);
  const badge = orb(face, cream, 0, 0.788, 0, 0.104);
  const glasses = group(face),
    phones = group(face),
    bow = group(face),
    visor = group(face);
  for (let s of [-1, 1]) {
    mesh(
      glasses,
      new T.TorusGeometry(0.177, 0.026, 8, 32),
      ink,
      0.252 * s,
      0.06,
      0.697,
    );
    orb(phones, ink, 0.733 * s, 0.054, 0, 0.176, 0.311, 0.238);
    orb(phones, gold, 0.795 * s, 0.054, 0.049, 0.134, 0.236, 0.19);
    orb(bow, "#ed485c", s * 0.136, -0.49, 0.531, 0.159, 0.106, 0.05);
  }
  box(glasses, ink, 0, 0.067, 0.694, 0.161, 0.04, 0.043);
  orb(bow, gold, 0, -0.49, 0.594, 0.067);
  box(visor, ink, 0, 0.071, 0.673, 0.931, 0.215, 0.051);
  for (let i = -2; i <= 2; i++)
    box(
      visor,
      "#77fadd",
      i * 0.147,
      0.072,
      0.705,
      0.065,
      0.103,
      0.017,
      0.006,
      false,
    );
  let sign, lastId;
  return {
    x,
    z,
    key,
    body,
    face,
    cap,
    eyes,
    paws,
    light,
    set(id, name, color) {
      if (lastId === id) return;
      lastId = id;
      glasses.visible = id === 0;
      phones.visible = id === 1;
      bow.visible = id === 3;
      visor.visible = id === 4;
      if (!mat.has(color))
        mat.set(color, new T.MeshStandardMaterial({ color, roughness: 0.43 }));
      hat.material = peak.material = badge.material = mat.get(color);
      light.material = mat.get(color);

      if (sign) {
        body.remove(sign);
        sign.material.map.dispose();
        sign.material.dispose();
      }
      sign = label(body, name, 0, 0.55, 0.966, 1.65, 0.401, color, ink);
    },
  };
});
const lamps = [];
for (const side of [-1, 1]) {
  box(scene, "#321954", side * 4.96, 0.15, 0, 0.26, 0.48, 10.46);
  box(scene, "#67e7ff", side * 4.96, 0.395, 0, 0.097, 0.045, 10, 0.02, false);
  for (let i = -5; i <= 5; i++)
    lamps.push(
      orb(scene, gold, i * 0.82, -0.54, 5.409, 0.095, 0.095, 0.055, false),
    );
}
box(scene, "#482477", 0, -0.57, 5.32, 9.72, 0.62, 0.16, 0.06);
box(scene, "#ec6492", 0, -0.98, 5.25, 9.67, 0.064, 0.12, 0.025, false);
const stars = Array.from({ length: 12 }, (_, i) =>
  box(scene, i % 2 ? gold : cream, 0, 0, 0, 0.115, 0.22, 0.051, 0.02, false),
);
let burstAt = -10,
  bx,
  bz;
export function burst(h, t) {
  burstAt = t;
  bx = h.x;
  bz = h.z;
}
export function screen(h, y = 0.8, z = 0) {
  const v = new T.Vector3(h.x, y, h.z + z).project(cam);
  return [440 * (1 + v.x), 400 * (1 - v.y)];
}
export function pickSpot(px, py) {
  let best = Infinity,
    chosen;
  for (const h of holes) {
    for (const [y, z] of [
      [0.48, 0],
      [0.38, 1.04],
      ...(h.life > 0 ? [[1.26, 0]] : []),
    ]) {
      const [x1, y1] = screen(z ? { x: h.x - 1.065, z: h.z } : h, y, z),
        dist = Math.hypot(px - x1, py - y1);
      if (dist < best && dist < 91) {
        best = dist;
        chosen = h;
      }
    }
  }
  return chosen;
}
const hammer = group(scene, 0, 3, 0);
const head = group(hammer);
head.rotation.y = -0.42;
box(head, "#c07a39", 0.87, 0, 0, 2.08, 0.187, 0.195);
box(head, "#45274c", 1.55, 0, 0, 0.91, 0.253, 0.258);
for (let i = 0; i < 5; i++)
  box(head, gold, 1.23 + i * 0.151, 0, 0, 0.043, 0.263, 0.264);
for (let [y, c, h, r] of [
  [0, "#e63250", 0.84, 0.39],
  [0, gold, 0.27, 0.402],
  [0.42, ink, 0.139, 0.417],
  [-0.42, ink, 0.139, 0.417],
  [0.5, "#ff7970", 0.06, 0.38],
])
  mesh(head, new T.CylinderGeometry(r, r, h, 32), c, 0, y, 0);
export function draw(x, z, swing, t, demo) {
  const u = t - burstAt;
  cam.position.x +=
    ((demo ? Math.sin(t * 0.79) * 2.75 : x * 0.22) - cam.position.x) * 0.075;
  cam.position.y = 12.8 + (demo ? 0.6 * Math.cos(t * 0.79) : 0.1 * swing);
  cam.lookAt(0, 0.47, 0);
  cam.updateMatrixWorld();
  lamps.forEach(
    (l, i) => (l.scale.y = 0.052 + 0.062 * (0.5 + 0.5 * Math.cos(t * 7 + i))),
  );
  stars.forEach((m, i) => {
    m.visible = u < 0.43;
    if (m.visible) {
      const a = i * 2.4,
        r = 0.3 + u * 3.2;
      m.position.set(
        bx + r * Math.cos(a),
        1 + 5 * u - 11 * u * u,
        bz + r * Math.sin(a),
      );
      m.rotation.set(i, u * 11, a + u * 8);
      m.scale.setScalar(1 - u / 0.43);
    }
  });

  hammer.position.set(
    x + 0.46 * (1 - swing),
    2.35 - 1.32 * swing + 0.065 * Math.sin(t * 4),
    z + 1.17 - 0.9 * swing,
  );
  hammer.rotation.z = -0.83 + 0.92 * swing;
  R.render(scene, cam);
}
