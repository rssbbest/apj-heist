import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const boxGeo = new T.BoxGeometry().toNonIndexed(),
  roundGeo = new RoundedBoxGeometry(1, 1, 1, 1, 0.13),
  sphereGeo = new T.SphereGeometry(0.5, 14, 10).toNonIndexed(),
  cylGeo = new T.CylinderGeometry(0.5, 0.48, 1, 16).toNonIndexed();
const solid = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.78,
});
export function group(parent, x = 0, y = 0, z = 0) {
  const a = new T.Group();
  parent?.add(a);
  a.position.set(x, y, z);
  return a;
}
// Static shapes batch into one mesh per object. Animated joints remain separate.
export function box(a, x, y, z, w, h, d, col, geo = boxGeo) {
  let m = new T.Object3D();
  m.userData = { geo, col };
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  a.add(m);
  return m;
}
export const soft = (...v) => box(...v, roundGeo),
  oval = (...v) => box(...v, sphereGeo),
  cyl = (...v) => box(...v, cylGeo);
export function bake(a) {
  let parts = [];
  for (let m of [...a.children])
    if (m.userData.geo) {
      m.updateMatrix();
      let g = m.userData.geo.clone().applyMatrix4(m.matrix),
        col = new T.Color(m.userData.col),
        arr = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < arr.length; i += 3) col.toArray(arr, i);
      g.setAttribute("color", new T.BufferAttribute(arr, 3));
      parts.push(g);
      a.remove(m);
    }
  if (parts.length) {
    let mesh = new T.Mesh(mergeGeometries(parts), solid);
    a.add(mesh);
    mesh.castShadow = mesh.receiveShadow = true;
  }
  return a;
}
export function surface(a, x, y, z, w, h, mat, flat = false) {
  const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  if (flat) m.rotation.x = -Math.PI / 2;
  a.add(m);
  return m;
}
export function texture(w, h, paint) {
  let el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  paint(el.getContext("2d"), w, h);
  let tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
const mats = new Map();
export function label(
  a,
  x,
  y,
  z,
  w,
  h,
  txt,
  bg = "#133245",
  fg = "#fff9de",
  flat = false,
) {
  let key = [txt, bg, fg, w, h].join("_");
  if (!mats.has(key)) {
    let map = texture(
      768,
      Math.min(1024, Math.round((768 * h) / w)),
      (g, W, H) => {
        g.fillStyle = bg;
        g.fillRect(0, 0, W, H);
        g.fillStyle = fg;
        g.textAlign = "center";
        g.textBaseline = "middle";
        let lines = txt.split("|");
        g.font = "900 " + Math.floor((H * 0.68) / lines.length) + "px Arial";
        lines.forEach((s, i) =>
          g.fillText(s, W / 2, (H * (i + 0.535)) / lines.length, W * 0.91),
        );
      },
    );
    mats.set(key, new T.MeshBasicMaterial({ map }));
  }
  return surface(a, x, y, z, w, h, mats.get(key), flat);
}
let shade;
export function shadow(a, x, z, w, d) {
  shade ??= new T.MeshBasicMaterial({
    map: texture(128, 128, (g) => {
      let grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
      grad.addColorStop(0, "#190e08ae");
      grad.addColorStop(1, "#190e0800");
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
    }),
    transparent: true,
    depthWrite: false,
  });
  surface(a, x, 0.018, z, w, d, shade, true);
}
const hair = 0x241d21,
  navy = 0x233144,
  milk = 0xfff4df,
  skin = 0xc58961;
export function character(role, color) {
  const root = group(),
    body = group(root),
    legs = [],
    arms = [],
    guard = role === "Guard",
    hero = role === "player",
    student = role === "student";
  const cloth = color ?? (guard ? 0xb28b59 : 0xe4e7e8);
  const face = guard ? 0x9e5939 : skin;
  soft(body, 0, 1.02, 0, 0.59, 0.79, 0.38, cloth);
  oval(body, 0, 1.303, 0, 0.71, 0.24, 0.4, cloth);
  cyl(body, 0, 1.425, 0, 0.215, 0.23, 0.214, face);
  oval(body, 0, 1.69, 0.022, 0.486, 0.59, 0.478, face);
  oval(body, 0, 1.865, -0.025, 0.532, 0.342, 0.52, hair);
  oval(body, 0, 1.706, -0.104, 0.51, 0.48, 0.344, hair);
  oval(body, -0.112, 1.86, 0.14, 0.329, 0.181, 0.244, hair).rotation.z = 0.4;
  for (let i of [-1, 1]) {
    oval(body, i * 0.242, 1.666, 0.011, 0.075, 0.133, 0.11, face);
    oval(body, i * 0.094, 1.695, 0.246, 0.038, 0.049, 0.027, hair);
    let leg = group(root, i * 0.147, 0.807, 0),
      arm = group(body, i * 0.354, 1.28, 0);
    soft(leg, 0, -0.34, 0, 0.246, 0.718, 0.283, guard ? 0x624e38 : navy);
    soft(leg, 0, -0.715, 0.05, 0.264, 0.18, 0.43, hero ? milk : hair);
    soft(arm, 0, -0.201, 0.018, 0.181, 0.51, 0.288, cloth);
    oval(arm, 0, -0.542, 0.046, 0.159, 0.33, 0.184, face);
    legs.push(bake(leg));
    arms.push(bake(arm));
  }
  oval(body, 0, 1.573, 0.231, 0.089, 0.017, 0.02, hair);
  if (hero || student) {
    oval(body, 0, 1.36, -0.15, 0.637, 0.263, 0.41, cloth);
    if (hero) {
      soft(body, 0, 1.04, -0.278, 0.56, 0.669, 0.292, 0x153641);
      soft(body, 0, 0.942, -0.44, 0.454, 0.28, 0.112, 0x16615c);
      box(body, 0, 1.207, -0.434, 0.22, 0.074, 0.02, 0xffc452);
      for (let i of [-1, 1])
        soft(body, i * 0.215, 1.177, 0, 0.065, 0.404, 0.461, 0x1d3d40);
      box(body, 0, 1.13, 0.202, 0.127, 0.22, 0.027, milk);
      for (let i of [-1, 1])
        oval(body, i * 0.26, 1.67, 0, 0.123, 0.264, 0.246, navy);
    }
  } else if (guard) {
    cyl(body, 0, 1.948, 0, 0.589, 0.158, 0.563, navy);
    oval(body, 0, 1.912, 0.22, 0.55, 0.065, 0.421, navy);
    box(body, 0, 1.938, 0.286, 0.095, 0.105, 0.042, 0xffca68);
    soft(body, 0, 0.786, 0, 0.609, 0.114, 0.42, hair);
    oval(body, 0, 1.612, 0.238, 0.199, 0.055, 0.038, hair);
  } else {
    box(body, 0, 1.159, 0.21, 0.083, 0.515, 0.02, 0x82342d);
    soft(body, 0, 1.695, 0.242, 0.425, 0.087, 0.045, navy);
    soft(body, -0.42, 0.927, 0.104, 0.082, 0.478, 0.35, 0x6f3f21);
  }
  bake(body);
  shadow(root, 0, 0.01, 1.52, 1.04);
  root.pose = (phase, speed, sitting = 0) => {
    let swing = Math.sin(phase) * speed;
    body.position.y = Math.abs(swing) * 0.076 + 0.012 * Math.sin(phase * 0.5);
    body.rotation.z = swing * 0.047;
    body.rotation.x = 0.18 * sitting;
    for (let i = 0; i < 2; i++) {
      legs[i].rotation.x = -1.24 * sitting + swing * (i ? 1 : -1);
      arms[i].rotation.x = -1.1 * sitting + swing * (i ? -1 : 1) * 0.88;
    }
  };
  return root;
}
export function plant(a, x, z, scale = 1) {
  cyl(a, x, 0.346 * scale, z, 0.7 * scale, 0.69 * scale, 0.7 * scale, 0xb55833);
  cyl(
    a,
    x,
    0.66 * scale,
    z,
    0.794 * scale,
    0.15 * scale,
    0.794 * scale,
    0xd07549,
  );
  for (let k = 0; k < 9; k++) {
    let b = k * 2.4,
      leaf = oval(
        a,
        x + Math.sin(b) * 0.223 * scale,
        (1.13 + 0.154 * Math.sin(k)) * scale,
        z + Math.cos(b) * 0.232 * scale,
        0.227 * scale,
        1.05 * scale,
        0.145 * scale,
        [0x1b654a, 0x518649, 0x6d9f55][k % 3],
      );
    leaf.rotation.set(0.45, b, 0.35, "YXZ");
  }
}
