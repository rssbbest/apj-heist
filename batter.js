// All contact and grip positions are in pitch coordinates.
export function createBatter({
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
}) {
  const V = (...a) => new T.Vector3(...a),
    up = V(0, 1, 0),
    skin = 0xad623c,
    trim = 0x43c8ff;
  const root = group(pitch),
    torso = group(root),
    head = group(root),
    blade = group(root);
  function tapered(parent, y, top, bottom, h, color, depth = 1) {
    shape(
      parent,
      0,
      y,
      0,
      1,
      1,
      depth,
      color,
      new T.CylinderGeometry(top, bottom, h, 20),
    );
  }
  tapered(torso, 0.24, 0.244, 0.166, 0.49, kit, 0.7);
  tapered(torso, 0.48, 0.208, 0.243, 0.072, trim, 0.7);
  tapered(torso, 0.525, 0.104, 0.195, 0.065, kit, 0.7);
  tapered(torso, 0.577, 0.074, 0.084, 0.1, skin);
  tapered(torso, 0.025, 0.179, 0.18, 0.055, navy, 0.76);
  egg(torso, 0, -0.035, 0, 0.39, 0.205, 0.307, kit);
  batch(torso);
  const jersey = paint(256, 256, (g) => {
    g.fillStyle = "white";
    g.textAlign = "center";
    g.font = "bold 48px Arial";
    g.fillText("NSUT", 128, 49);
    g.font = "900 206px Arial";
    g.fillText("7", 128, 226);
  });
  const logo = panel(torso, 0, 0.305, 0.161, 0.267, 0.27, jersey);
  logo.rotation.x = 0.12;
  egg(head, 0, 0, 0, 0.267, 0.344, 0.3, skin);
  egg(head, 0, 0.065, 0.012, 0.327, 0.287, 0.364, navy);
  egg(head, 0, 0.063, -0.126, 0.331, 0.03, 0.32, kit);
  egg(head, 0, 0.105, 0.169, 0.09, 0.065, 0.017, trim);
  for (const side of [-1, 1]) {
    egg(head, side * 0.142, -0.021, 0.01, 0.055, 0.173, 0.144, navy);
    shape(head, side * 0.138, -0.074, -0.109, 0.014, 0.014, 0.225, 0x8194a3);
    shape(head, side * 0.101, -0.084, -0.205, 0.012, 0.145, 0.012, 0x8194a3);
  }
  for (let y of [-0.05, -0.102, -0.146])
    shape(head, 0, y, -0.215, 0.28, 0.01, 0.012, 0xa0afbc);
  batch(head);
  shape(blade, 0, -0.05, 0, 0.041, 0.34, 0.041, navy, tube);
  shape(blade, 0, -0.518, 0, 0.133, 0.61, 0.068, 0xffdc98);
  shape(blade, 0, -0.802, 0, 0.134, 0.026, 0.07, 0xc94224);
  for (let s of [-1, 1]) {
    shape(blade, 0, -0.324, s * 0.035, 0.102, 0.16, 0.004, kit);
    shape(blade, 0, -0.375, s * 0.038, 0.106, 0.029, 0.005, trim);
  }
  batch(blade);
  function segment(top, bottom, color) {
    const m = group(root);
    tapered(m, 0, top, bottom, 1, color);
    egg(m, 0, 0.49, 0, 2 * top, 0.27, 2 * top, color);
    egg(m, 0, -0.49, 0, 2 * bottom, 0.27, 2 * bottom, color);
    return m;
  }
  function connect(m, a, b) {
    const d = a.clone().sub(b);
    m.position.copy(a).lerp(b, 0.5);
    m.scale.y = d.length();
    m.quaternion.setFromUnitVectors(up, d.normalize());
  }
  function joint(a, b, bend, length) {
    const d = b.clone().sub(a),
      h = Math.sqrt(Math.max(0.001, length ** 2 - d.lengthSq() / 4));
    d.normalize();
    return a
      .clone()
      .lerp(b, 0.5)
      .addScaledVector(bend.addScaledVector(d, -bend.dot(d)).normalize(), h);
  }
  const limbs = [-1, 1].map((s) => {
    const thigh = segment(0.099, 0.078, kit),
      leg = segment(0.081, 0.057, kit),
      arm = segment(0.083, 0.064, kit),
      fore = segment(0.065, 0.044, skin),
      shoe = group(root),
      glove = group(root);
    shape(arm, 0, -0.35, 0, 0.141, 0.11, 0.141, trim, tube);
    egg(leg, 0, 0.065, -0.067, 0.191, 1.17, 0.112, ivory);
    for (let j = -2; j <= 2; j++)
      egg(leg, j * 0.033, -0.014, -0.112, 0.035, 0.88, 0.041, 0xe1e5e6);
    for (let j of [-0.28, 0.26])
      shape(leg, 0, j, 0, 0.167, 0.068, 0.175, ivory, tube);
    egg(shoe, 0, -0.028, -0.047, 0.151, 0.132, 0.293, ivory);
    egg(shoe, 0, -0.066, -0.047, 0.154, 0.055, 0.302, 0xf05d20);
    egg(glove, 0, 0, 0, 0.148, 0.142, 0.164, ivory);
    for (let j = -1; j <= 1; j++)
      shape(glove, 0, j * 0.033, 0.07, 0.089, 0.016, 0.02, kit);
    for (const m of [leg, arm, shoe, glove, thigh, fore]) batch(m);
    return { s, thigh, leg, arm, fore, shoe, glove };
  });
  const ease = (x) => {
    x = T.MathUtils.clamp(x, 0, 1);
    return x * x * (3 - 2 * x);
  };
  return function pose(b, f, age, playing, replay, aim, hit, t) {
    const pull = b?.kind === "BOUNCER",
      dig = b?.kind === "YORKER",
      cut = b?.spin && aim !== 0;
    const ready = playing ? ease(f * 1.38) : replay ? 1 : 0,
      strike = replay ? ease(age / 0.095) : 0,
      finish = replay ? ease((age - 0.095) / 0.31) : 0;
    const x =
      (b?.line || 0) * (b?.spin ? 0.49 : b?.kind === "SWING" ? 0.52 : 0.39);
    const y = 0.11 + (b?.height ?? 0.83);
    const shift = ready * (x * 0.95 - (pull ? 0.24 : cut ? 0.13 : 0.06)),
      stride = ready * (pull ? -0.06 : 0.24);
    const hip = V(
      -0.62 + shift,
      0.881 - 0.09 * ready + (dig ? -0.07 * ready : 0) + 0.09 * finish,
      9.46 - stride * 0.46,
    );
    const turn = 0.7 - 0.32 * ready - 0.98 * finish;
    torso.position.copy(hip);
    torso.rotation.set(
      -0.13 - 0.13 * ready + 0.33 * finish,
      turn,
      -0.19 - 0.12 * ready,
    );
    torso.updateMatrix();
    head.position.copy(V(0, 0.725, -0.062).applyMatrix4(torso.matrix));
    head.rotation.y = -0.23 - aim * finish * 0.51;
    const contact = V(x, y, 9.15);
    const grip = V(
      -0.22 + shift,
      1.02 + 0.19 * ready + 0.013 * Math.sin(t * 7),
      9.28 + 0.18 * ready,
    );
    const at = V(
      x - (pull ? 0.48 : cut ? 0.48 : dig ? 0.19 : 0.4),
      pull ? 1.42 : dig ? 0.91 : cut ? 1.18 : 1.33,
      9.15 + (pull ? 0.345 : dig ? 0.067 : 0.296),
    );
    grip
      .lerp(at, strike)
      .lerp(
        hip.clone().add(V(0.13 + aim * 0.22, hit === 6 ? 0.91 : 0.68, -0.29)),
        finish,
      );
    const dir = V(0.19, -1 + ready * 1.26, 0.14 + ready * 0.87).normalize();
    const impact = contact.clone().sub(at).normalize();
    if (replay && !hit) impact.lerp(V(-0.3, -0.5, 0.8), 0.62).normalize();
    const end = V(
      aim * 0.84 - 0.42,
      dig ? 0.37 : hit === 6 ? 1.32 : 0.72,
      -0.98,
    ).normalize();
    dir.lerp(impact, strike).normalize().lerp(end, finish).normalize();
    blade.position.copy(grip);
    blade.quaternion.setFromUnitVectors(V(0, -1, 0), dir);
    for (const { s, thigh, leg, arm, fore, shoe, glove } of limbs) {
      const ankle = V(
        -0.62 + shift * (s < 0 ? 1 : 0.69) + s * 0.125,
        0.105,
        9.46 + s * 0.231 - (s < 0 ? stride : 0),
      );
      const pelvis = V(s * 0.094, -0.039, 0).applyMatrix4(torso.matrix);
      ankle.y += Math.sin(ready * Math.PI) * (s < 0 ? 0.115 : 0.045);
      const knee = joint(pelvis, ankle, V(0.85, 0, -0.65), 0.409);
      connect(thigh, pelvis, knee);
      connect(leg, knee, ankle);
      shoe.position.copy(ankle);
      shoe.rotation.y = s < 0 ? -0.32 : -1.1 + 0.52 * finish;
      const shoulder = V(s * 0.216, 0.438, 0).applyMatrix4(torso.matrix);
      const hand = grip.clone().addScaledVector(dir, s * 0.071);
      const elbow = joint(shoulder, hand, V(-0.35, -1, s * 0.91), 0.332);
      connect(arm, shoulder, elbow);
      connect(fore, elbow, hand);
      glove.position.copy(hand);
      glove.quaternion.copy(blade.quaternion);
    }
    return contact;
  };
}

