import { seatSlots } from "./attention.js";
import { flights, paths, height, doors, bus } from "./map.js";
import * as T from "three";
import { rooms, layouts } from "./logic.js";
import {
  group,
  box,
  soft,
  cyl,
  oval,
  bake,
  texture,
  label,
  shadow,
  plant,
  character,
} from "./models.js";
const cream = 0xf2e5ca,
  grey = 0x747e81,
  wood = 0x95512d,
  oak = 0xc78247,
  navy = 0x253547,
  green = 0x1b645f;
let floorMap;
function floor(a, w, d) {
  floorMap ??= texture(512, 512, (c, W, H) => {
    c.fillStyle = "#c7bcaa";
    c.fillRect(0, 0, W, H);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        c.fillStyle = ["#e4d8c1", "#e7ddc8", "#ded5c2", "#e6dac3"][
          (i * i + j * 3 + i * j) % 4
        ];
        c.fillRect(i * 128 + 1, j * 128 + 1, 126, 126);
      }
    for (let i = 0; i < 50000; i++) {
      c.fillStyle = i % 2 ? "#63391e0f" : "#fffcf632";
      c.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1.6);
    }
  });
  let map = floorMap.clone();
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(w / 5, d / 5);
  map.needsUpdate = true;
  let pad = new T.Mesh(
    new T.BoxGeometry(w, 0.33, d),
    new T.MeshStandardMaterial({ map, roughness: 0.37 }),
  );
  pad.position.y = -0.17;
  pad.receiveShadow = true;
  a.add(pad);
  box(a, 0, -0.29, d / 2, w, 0.23, 0.12, 0x523529);
  for (let i of [-1, 1]) {
    box(a, (i * w) / 2, 1.1, 0, 0.28, 2.2, d, cream);
    box(a, (i * w) / 2, 1.12, 0, 0.34, 0.067, d, grey);
    box(a, 0, 0.004, i * (d / 2 - 0.36), w, 0.012, 0.134, 0x887461);
  }
}
function door(a, d) {
  let x = d.x;
  box(a, x, 1.64, -4.85, 3.07, 3.28, 0.29, 0x54483c);
  for (let i of [-1, 1]) {
    box(a, x + i * 0.681, 1.53, -4.68, 1.338, 3.06, 0.133, 0xf6efdc);
    box(a, x + i * 0.77, 2.05, -4.598, 0.525, 0.714, 0.062, grey);
    box(a, x + i * 0.77, 2.05, -4.552, 0.445, 0.63, 0.054, 0x394d58);
    cyl(a, x + i * 0.192, 1.28, -4.502, 0.065, 0.529, 0.065, navy);
  }
  box(a, x, 3.73, -4.78, 3.21, 0.9, 0.31, navy);
  label(a, x, 3.73, -4.61, 3.12, 0.832, "APJ  " + d.id, "#095177");
  label(a, x, 2.72, -4.55, 1.55, 0.37, d.name.toUpperCase(), "#22453e");
  box(a, x, 0.009, -4.26, 3.15, 0.019, 1.292, 0x3c4b48);
}
function furniture(a, b, index) {
  const { x, z, w, d, type } = b;
  shadow(a, x, z, w + 1.6, d + 1.5);
  if (type === "locker") {
    box(a, x, 1.28, z, w, 2.56, d, 0x3b585a);
    for (let i of [-0.48, 0.48]) {
      box(a, x + i, 1.34, z + 0.66, 0.935, 2.36, 0.111, 0x628486);
      for (let j = 0; j < 4; j++)
        box(a, x + i, 2.25 - j * 0.074, z + 0.724, 0.57, 0.023, 0.032, navy);
      box(a, x + i + 0.26, 1.32, z + 0.76, 0.08, 0.31, 0.06, navy);
    }
  } else if (type === "plants") {
    box(a, x, 0.374, z, w, 0.75, d, 0x874932);
    for (let j = -1; j <= 1; j++) plant(a, x + j * 1.08, z, 0.95);
  } else if (type === "bench") {
    for (let j of [-1, 1]) box(a, x + j * 1.05, 0.36, z, 0.1, 0.71, 0.91, navy);
    for (let j = 0; j < 5; j++)
      box(a, x, 0.78, z - 0.409 + j * 0.21, w, 0.13, 0.182, oak);
    box(a, x, 1.142, z - 0.47, w, 0.689, 0.13, wood);
  } else if (type === "podium") {
    box(a, x, 0.702, z, w, 1.42, d, wood);
    box(a, x, 1.47, z, w + 0.14, 0.12, d + 0.1, oak);
    label(a, x, 0.85, z + 0.592, 1.89, 0.5, "NSUT   /   APJ");
  } else {
    const pc = type === "pc";
    box(a, x, 0.595, z - 0.35, w, 1.19, 0.23, wood);
    box(a, x, 1.184, z - 0.338, w, 0.12, 0.651, oak);
    for (let j = 0; j < 4; j++) {
      const slot = seatSlots(b, index)[j],
        u = slot.x;
      soft(a, u, 0.83, z + 0.387, w * 0.21, 1.18, 0.212, navy);
      soft(a, u, 0.54, z + 0.056, 1.1, 0.152, 0.71, navy);
      if (pc) {
        box(a, u, 1.623, z - 0.43, 1.04, 0.674, 0.116, navy);
        box(a, u, 1.63, z - 0.359, 0.91, 0.572, 0.03, 0x358092);
      } else {
        box(a, u, 1.262, z - 0.304, 0.701, 0.031, 0.461, cream).rotation.y =
          0.187;
        box(a, u + 0.12, 1.288, z - 0.34, 0.394, 0.028, 0.033, green);
      }
      if (slot.occupied) {
        let pupil = character(
          "student",
          [0x315473, 0x705773, 0x477362, 0x943d39][(j + index) % 4],
        );
        a.add(pupil);
        pupil.position.set(u, -0.33, z + 0.045);
        pupil.rotation.y = Math.PI + 0.12 * Math.sin(j + index);
      }
    }
  }
}
export function campus(i) {
  let a = group(),
    hall = i === -1;
  if (hall) return corridor(a);
  const wide = i === 3,
    extra = wide ? 3 : 0;
  floor(a, wide ? 28 : 20, wide ? 20 : 14);
  const d = rooms[i];
  const base = a;
  a = group(base, 0, 0, -extra);
  if (wide) {
    for (let j of [-1, 1]) box(a, 11.96 * j, 2.8, -7.24, 4, 5.6, 0.41, wood);
  }
  box(a, 0, 2.9, -7.24, 20, 5.8, 0.43, cream);
  for (let j = -20; j <= 20; j++)
    box(a, j * 0.493, 1.38, -6.974, 0.48, 2.76, 0.1, j % 2 ? wood : oak);
  box(a, 0, 3.49, -6.859, 11.44, 3.58, 0.24, 0x563829);
  box(a, 0, 3.47, -6.71, 11.124, 3.28, 0.11, d.color);
  label(
    a,
    0,
    4.07,
    -6.641,
    9.6,
    0.95,
    "APJ " + d.id + "   /   " + d.name.toUpperCase(),
    "#162d38",
  );
  label(a, 0, 2.869, -6.632, 9.6, 0.635, d.board, "#162d38", "#ffd876");
  for (let j of [-1, 1]) {
    box(a, j * 8.08, 3.63, -6.87, 2.78, 3.29, 0.249, 0x4e4335);
    for (let k = -1; k <= 1; k++)
      box(a, j * 8.08 + k * 0.892, 3.61, -6.695, 0.807, 3.12, 0.133, 0xfaedc6);
    plant(a, j * 9.29, -6.072, 1.27);
  }
  bake(a);
  a = base;
  label(
    a,
    0,
    0.023,
    6.227 + extra,
    3.1,
    0.96,
    "↓   CORRIDOR",
    "#0b6958",
    "#fff7dc",
    true,
  );
  layouts[i + 1].forEach((b, n) => furniture(a, b, n));
  return bake(a);
}

function corridor(scene) {
  // Landscaped courtyards sit below the walkways.
  box(scene, 6, -2.34, 20, 122, 0.35, 98, 0x436247);
  for (let x = -39; x < 52; x += 7)
    for (let z = -11; z < 57; z += 7) {
      let u = x + Math.sin(z) * 1.7,
        v = z + Math.cos(x) * 1.8;
      if (
        paths.some(
          ([l, r, n, b]) =>
            u > l - 2.1 && u < r + 2.1 && v > n - 2.3 && v < b + 2.3,
        )
      )
        continue;
      cyl(scene, u, -1.28, v, 0.45, 2.5, 0.45, 0x583b28);
      for (let j = 0; j < 3; j++)
        oval(
          scene,
          u + Math.sin(j * 2) * 0.76,
          0.15 + j * 0.48,
          v + Math.cos(j * 2) * 0.85,
          3.3,
          2.8,
          3.1,
          [0x244c3b, 0x326344, 0x4d7844][j],
        );
    }
  for (let z of [10.5, 31.5]) {
    box(scene, 0, -2.06, z, 23, 0.21, 3.5, 0xad8d6e);
    for (let j = -2; j <= 2; j++)
      box(scene, j * 2, -1.855, z, 1.84, 0.27, 2.31, 0xc6b79c);
  }

  for (let [lo, hi, n, s] of paths) {
    for (let [l, r] of [
      [lo, Math.min(hi, -6)],
      [Math.max(lo, 6), hi],
    ]) {
      if (l >= r) continue;
      let a = group(scene, (l + r) / 2, height(l), (n + s) / 2);
      let w = r - l,
        d = s - n;
      // Marble floor, expansion joints and a dark granite border
      // One slab forms both the walkway and its exposed fascia. No coplanar overlay.
      box(a, 0, -3, 0, w, 5.96, d, 0x92715c);
      for (let x = 0; x < w; x += 1.5)
        for (let z = 0; z < d; z += 1.5) {
          let dx = Math.min(1.5, w - x),
            dz = Math.min(1.5, d - z);
          box(
            a,
            x - w / 2 + dx / 2,
            -0.042,
            z - d / 2 + dz / 2,
            dx - 0.019,
            0.09,
            dz - 0.019,
            (x + z) % 3 ? 0xdfd7bf : 0xe4decc,
          );
        }
      if (w === 6) {
        for (let side of [-1, 1]) {
          box(a, side * 3.19, 1.08, 0, 0.37, 2.16, d, cream);
          box(a, side * 3.02, 1.15, 0, 0.12, 0.13, d, grey);
          box(a, side * 2.76, 0.019, 0, 0.12, 0.02, d, grey);
        }
        label(
          a,
          0,
          0.028,
          0,
          3.28,
          0.775,
          n === 5 ? "↓  APJ  3   /   8" : "↓  APJ  5   /   6",
          "#143a49",
          "#fff4cf",
          true,
        );
      } else {
        for (let x = l; x < r; x += 0.5) {
          let u = x + 0.25,
            local = u - a.position.x;
          let opening = Math.abs(Math.abs(u) - 12) < 3;
          if (n === -5 || !opening) {
            box(a, local, 2.49, -5.2, 0.5, 5, 0.4, cream);
            box(a, local, 0.68, -4.99, 0.5, 1.36, 0.11, grey);
            box(a, local, 4.86, -5, 0.5, 0.15, 0.49, 0x97704e);
          }
          if (n === 37 || !opening) {
            box(a, local, 0.27, 5.13, 0.5, 0.54, 0.245, 0x807b72);
          }
        }
        for (let x = l + 1.8; x < r - 1; x += 3.6) {
          if (
            doors.some((d) => Math.abs(d.x - x) < 3.24 && d.z === n + 0.5) ||
            (n !== -5 && Math.abs(Math.abs(x) - 12) < 4.48)
          )
            continue;
          let k = x - a.position.x;
          box(a, k, 2.845, -4.91, 2.84, 2.24, 0.173, navy);
          for (let j = -1; j <= 1; j++) {
            box(a, k + j * 0.91, 2.82, -4.79, 0.82, 2.07, 0.086, 0xfff4c5);
            box(
              a,
              k + j * 0.91,
              2.21,
              -4.73,
              0.813,
              0.84 + 0.31 * Math.cos(x + j),
              0.06,
              0x78a66b,
            );
          }
          box(a, k, 1.68, -4.73, 2.96, 0.1, 0.42, cream);
        }
      }
      bake(a);
    }
  }
  for (let [left, right, z, width] of flights) {
    for (let j = 0; j < 24; j++) {
      let x = -5.75 + j * 0.5,
        h = (j + 1) * 0.125;
      box(scene, x, h / 2 - 1.5, z, 0.5, h + 3, width, 0xc7baa4);
      box(scene, x - 0.188, h + 0.012, z, 0.1, 0.015, width - 0.04, 0xf9e2ad);
      for (let side of [-1, 1])
        if (j % 3 === 0)
          cyl(
            scene,
            x,
            h + 0.486,
            z + side * (width / 2 - 0.09),
            0.093,
            1,
            0.093,
            navy,
          );
    }
    for (let side of [-1, 1])
      box(
        scene,
        0,
        2.6,
        z + side * (width / 2 - 0.09),
        12.38,
        0.11,
        0.118,
        wood,
      ).rotation.z = Math.atan(0.25);
    label(
      scene,
      0,
      3.26,
      z - width / 2 + 0.09,
      5.9,
      0.89,
      "←  APJ " + left + "    /    APJ " + right + "  →",
      "#155a57",
    );
  }
  for (let d of doors) {
    let y = height(d.x);
    if (!d.south) {
      let a = group(scene, 0, y, d.z + 4.5);
      door(
        a,
        rooms.find((r) => r.id === d.id)
          ? { ...rooms.find((r) => r.id === d.id), x: d.x }
          : d,
      );
      plant(a, d.x - 2.21, -4.02, 0.91);
      bake(a);
    } else {
      box(scene, d.x, y + 0.49, d.z + 0.49, 3, 0.98, 0.24, 0x78583a);
      for (let j of [-1, 1])
        box(
          scene,
          d.x + j * 0.699,
          y + 0.48,
          d.z + 0.36,
          1.34,
          0.949,
          0.12,
          cream,
        );
      label(
        scene,
        d.x,
        y + 0.044,
        d.z - 1.06,
        3.43,
        1.52,
        "↓  APJ " + d.id,
        "#115070",
        "#fff3cb",
        true,
      );
    }
  }
  for (let z of [0, 21, 42]) {
    for (let x of [-27.18, z === 42 ? 42.18 : 27.18]) {
      const y = height(x);
      box(scene, x, y + 1.75, z, 0.36, 3.5, 10.32, cream);
      box(scene, x, y + 0.77, z, 0.45, 1.54, 10.38, grey);
      box(scene, x, y + 3.51, z, 0.48, 0.1, 10.45, wood);
      for (let j = -1; j <= 1; j++)
        box(scene, x, y + 2.48, z + 3 * j, 0.5, 1.47, 2.67, 0xb5d7dc);
    }
  }
  for (let [j, b] of layouts[0].entries()) {
    let a = group(scene, 0, height(b.x), 0);
    furniture(a, b, j);
    bake(a);
  }
  label(
    scene,
    bus.x,
    0.035,
    bus.z,
    4.58,
    2.2,
    "BUS  STOP",
    "#08634e",
    "#ffdf81",
    true,
  );
  box(scene, -26, 1.65, 44, 0.109, 3.3, 0.11, navy);
  label(scene, -24.65, 3.13, 44, 3.1, 0.81, "←  EXIT", "#00664c");
  return bake(scene);
}
