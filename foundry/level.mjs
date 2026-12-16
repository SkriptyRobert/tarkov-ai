// Axes in metres. Major surfaces drive both the offline solver and rasterizer.
export const sun = [-0.81, 0.49, -0.32],
  boxes = [],
  faces = [],
  props = [],
  signs = [];
let seed = 2053;
export function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
export const palette = [
  "a49b88",
  "546665",
  "654034",
  "434547",
  "837051",
  "514c46",
  "c38835",
  "777055",
  "393b38",
  "97402b",
  "bac5bf",
  "696351",
];
export function box(x, y, z, w, h, d, m = 0, collide = true) {
  let lo = [x - w / 2, y - h / 2, z - d / 2],
    hi = [x + w / 2, y + h / 2, z + d / 2];
  boxes.push({ lo, hi, m, collide });
  for (let a = 0; a < 3; a++)
    for (let s of [-1, 1]) {
      let u = (a + 1) % 3,
        v = (a + 2) % 3,
        o = lo.slice();
      if (s > 0) o[a] = hi[a];
      let W = hi[u] - lo[u],
        H = hi[v] - lo[v];
      faces.push({
        o,
        a,
        s,
        u,
        v,
        W,
        H,
        m,
        nx: Math.max(2, Math.ceil(W * 4) + 1),
        ny: Math.max(2, Math.ceil(H * 4) + 1),
      });
    }
}
export function detail(
  x,
  y,
  z,
  w,
  h,
  d,
  m = 3,
  shape = "box",
  rx = 0,
  ry = 0,
  rz = 0,
) {
  props.push({ x, y, z, w, h, d, m, shape, rx, ry, rz });
}
const p = detail;
function label(x, y, z, w, h, text, color = "#e8dcc2", angle = 0) {
  signs.push({ x, y, z, w, h, text, color, angle });
}
box(0, -0.17, 0, 24, 0.34, 36, 0);
box(0, -0.18, 26, 24, 0.36, 16, 5);
// North machine hall, connected through the original gable.
for (let s of [-1, 1]) {
  box(s * 7.75, 2.4, -18, 8.5, 4.8, 0.4);
  box(s * 12, 4, -27, 0.4, 8, 18);
  box(s * 7.8, 4, -36, 8.4, 8, 0.35);
  box(s * 7, 8, -27, 10, 0.21, 18, 2);
  box(s * 8, 2.5, 34, 8, 5, 0.36);
  for (let z of [-20, -26, -32]) {
    box(s * 5, 4, z, 0.48, 8, 0.48);
    p(s * 5, 1.12, z, 0.52, 0.52, 0.52, 6);
    p(0, 7.44, z, 24, 0.34, 0.23, 2);
    p(s * 9, 6.1, z, 0.46, 6, 0.46, 9, "cyl", Math.PI / 2);
  }
}
box(0, 7.4, -18, 24, 5.2, 0.4);
box(0, 6.44, -36, 7.2, 3.12, 0.35, 2);
box(0, 4.6, 34, 8, 0.8, 0.36, 2);
// Sliding freight gates. The inset steel leaves share the portal's collision
// plane. Rails, rollers and folded seams are visual details on both faces.
function freightGate(z, half, h, side, gap, paint, number) {
  const span = 2 * half - gap;
  const x = (side * gap) / 2;
  const edge = side * (gap - half);
  box(x, h / 2 + 0.011, z, span, h - 0.022, 0.152, paint);
  const bays = 4,
    pitch = span / bays;
  for (const face of [-1, 1]) {
    const at = (u, y, depth, w, height, d, m, tilt = 0) =>
      p(u, y, z + face * depth, w, height, d, m, "box", 0, 0, tilt);
    // Box-section lintel and suspended wheel carriages.
    at(0, h + 0.075, 0.26, half * 2 + 0.45, 0.21, 0.23, 3);
    at(0, h + 0.145, 0.389, half * 2 + 0.5, 0.045, 0.055, 2);
    for (const j of [-1, 1]) {
      at(j * (half + 0.07), h / 2, 0.207, 0.15, h, 0.095, 3);
      const a = x + j * (span * 0.5 - 0.38);
      at(a, h - 0.094, 0.161, 0.145, 0.43, 0.09, 8);
      p(
        a,
        h - 0.022,
        z + face * 0.252,
        0.215,
        0.11,
        0.215,
        8,
        "cyl",
        Math.PI / 2,
      );
      p(
        a,
        h - 0.022,
        z + face * 0.316,
        0.088,
        0.035,
        0.088,
        6,
        "cyl",
        Math.PI / 2,
      );
    }
    for (let i = 0; i < bays; i++) {
      const a = x + (i - 1.5) * pitch;
      for (let k = -2; k <= 2; k++)
        at(a + (k * pitch) / 5, h / 2, 0.084, 0.043, h - 0.16, 0.031, paint);
      for (const y of [0.51, h - 0.42]) {
        const rise = 0.57,
          run = pitch - 0.11;
        at(
          a,
          y,
          0.113,
          Math.hypot(run, rise),
          0.067,
          0.046,
          3,
          (i % 2 ? 1 : -1) * Math.atan2(rise, run),
        );
      }
    }
    for (let i = 0; i <= bays; i++) {
      const a = x + (i - 2) * pitch;
      at(a, h / 2, 0.126, 0.085, h - 0.03, 0.082, 3);
      for (const y of [0.18, 1.02, h - 0.83, h - 0.16])
        at(a, y, 0.179, 0.037, 0.037, 0.034, 1);
    }
    for (const y of [0.13, 0.95, h - 0.81, h - 0.085])
      at(x, y, 0.118, span, y < 0.2 ? 0.19 : 0.099, 0.068, 3);
    // Numbered inset plate, rubber leading edge and recessed pull.
    const badge = x + side * pitch * 0.5;
    at(badge, h * 0.57, 0.135, pitch * 0.84, 0.84, 0.065, 8);
    label(
      badge,
      h * 0.57,
      z + face * 0.174,
      pitch * 0.68,
      0.55,
      number,
      "#efdfb9",
      face < 0 ? Math.PI : 0,
    );
    at(edge, h / 2, 0.139, 0.129, h - 0.055, 0.085, 8);
    for (let i = 0; i < 8; i++)
      at(edge, 0.52 + i * 0.25, 0.186, 0.121, 0.133, 0.019, 6, 0.22 * side);
    const grip = edge + 0.21 * side;
    for (const y of [1.09, 1.59]) at(grip, y, 0.171, 0.089, 0.073, 0.15, 3);
    at(grip, 1.34, 0.249, 0.058, 0.551, 0.056, 6);
  }
}
freightGate(34, 4, 4.2, 1, 3.05, 2, "01");
freightGate(18, 4, 5.5, -1, 3.16, 1, "02");
freightGate(-18, 3.5, 4.8, 1, 2.77, 2, "03");
box(3, -0.17, -27, 18, 0.34, 18);
box(-11, -0.17, -27, 2, 0.34, 18);
box(-8, -0.17, -19, 4, 0.34, 2);
for (let z of [-35, -29, -23]) box(0, 8, z, 4, 0.22, 2.6, 3);
for (let z of [-23, -29])
  for (let x of [3, 8]) {
    crate(x, 0, z);
    crate(x + 1.6, 0, z);
    crate(x + 0.75, 1.29, z);
  }
label(0, 6, -35.8, 5, 1.08, "ВЫХОД  ↑");
label(-8, 2.32, -35.78, 4.9, 1.25, "↓  БУНКЕР", "#f3ab43");
// Stairs descend toward the north wall then turn east into a gallery
for (let j = 0; j < 28; j++)
  box(-8, -0.07 - (j + 1) * 0.17857, -20.25 - j * 0.5, 4, 0.14, 0.5, 3, false);
for (let x of [-10, -6]) box(x, -2.36, -26.91, 0.16, 5.87, 13.8);
box(-10, -2.5, -34.85, 0.22, 5, 2.22);
box(0.89, -2.5, -36, 22, 5, 0.2);
box(1, -5.14, -28, 22, 0.28, 16);
box(3, -2.5, -20, 18, 5, 0.21);
box(11.9, -2.5, -28, 0.22, 5, 16);
for (let x of [-3, 4]) {
  box(x, -2.5, -27, 0.46, 5, 7);
  for (let z of [-23, -31])
    p(x, -0.64, z, 0.19, 7, 0.19, 9, "cyl", Math.PI / 2);
}
for (let x of [-4.5, 0.5, 8])
  for (let z of [-33, -23]) p(x, -0.4, z, 1.74, 0.12, 0.32, 10);
for (let x of [0, 7]) {
  crate(x, -5, -28);
  crate(x + 1.6, -5, -28);
}
// Foreman's office on west mezzanine, door supplied by gameplay.
box(-4.26, 5.35, -14.86, 0.19, 3, 5.44, 1);
box(-8, 6.93, -14.86, 7.68, 0.22, 5.44, 3);
for (let x of [-10.54, -5.5]) box(x, 5.36, -12.24, 2.63, 3, 0.18, 1);
box(-8, 6.64, -12.24, 2.44, 0.45, 0.18, 3);
label(-8, 6.68, -12.12, 2.37, 0.39, "OFFICE  /  04");
p(-7, 6.68, -15, 1.44, 0.12, 0.32, 10);
for (let s of [-1, 1]) {
  box(s * 12, 2.1, 0, 0.4, 4.2, 36);
  box(s * 12, 9.1, 0, 0.4, 1.8, 36, 2);
  box(s * 12, 2.5, 26, 0.42, 5, 16);
  box(s * 8, 5, 18, 8, 10, 0.36);
  box(s * 8, 3.74, -14.86, 7.56, 0.29, 5.37, 3);
  for (let z of [-17.2, -14.8, -12.4])
    p(s * 4.24, 4.4, z, 0.065, 1.15, 0.065, 6);
  for (let h of [4.42, 4.96]) p(s * 4.24, h, -14.81, 0.06, 0.059, 5.4, 6);
  for (let x of [4.24, 7.81, 11.67]) {
    box(s * x, 5.02, 18.29, 0.35, 10.05, 0.34, 2);
    for (let i = 0; i < 5; i++)
      p(s * x, 1.54 + i * 0.32, 18.48, 0.3, 0.19, 0.04, i % 2 ? 6 : 8);
  }
  for (let x of [6.07, 9.76]) {
    box(s * x, 6.51, 18.24, 3.29, 2.74, 0.17, 3);
    for (let i = -1; i <= 1; i++)
      for (let j of [-1, 1])
        p(
          s * x + i * 1.04,
          6.51 + j * 0.637,
          18.343,
          0.962,
          1.188,
          0.04,
          i + j === 2 ? 8 : 1,
        );
    p(s * x, 4.98, 18.44, 3.49, 0.18, 0.59, 2);
  }
  for (let i = 0; i < 3; i++)
    p(
      s * (10.44 + i * 0.24),
      2.61,
      18.53,
      0.152,
      5.22,
      0.152,
      i ? 2 : 9,
      "cyl",
    );
  p(s * 8, 9.89, 18.28, 8.35, 0.2, 0.79, 3);
  p(s * 7.9, 4.03, 18.69, 2.21, 0.18, 1.3, 3);
  p(s * 7.9, 3.93, 19.1, 1.59, 0.07, 0.27, 10);
  label(s * 6.02, 3.34, 18.202, 2.47, 1.16, s < 0 ? "04" : "ЗОНА", "#382e28");
  for (let z of [6, 14]) {
    for (let i = 0; i < 24; i++) {
      let a = i / 24,
        b = (i + 1) / 24,
        y = 6.45 - 2.28 * Math.sin(Math.PI * a),
        dy = 2.28 * (Math.sin(Math.PI * a) - Math.sin(Math.PI * b));
      p(
        s * (i + 0.5) * 0.49,
        y + dy / 2,
        z,
        0.031,
        Math.hypot(0.49, dy) + 0.01,
        0.031,
        8,
        "cyl",
        0,
        0,
        -s * Math.atan2(0.49, dy),
      );
    }
  }
  for (let z = -18; z <= 18; z += 6) {
    box(s * 11.96, 6.17, z, 0.52, 4.1, 0.61);
    for (let j = 1; j < 6 && z < 18; j++)
      p(s * 11.89, 6.2, z + j, 0.11, 4, 0.077, 3);
    for (let y of [5.2, 6.2, 7.2])
      if (z < 18) p(s * 11.91, y, z + 3, 0.11, 0.08, 6, 3);
    if (z < 18)
      for (let k = 0; k < 6; k++)
        for (let h = 0; h < 4; h++)
          if (random() < 0.25)
            box(s * 11.95, 4.7 + h, z + k + 0.5, 0.052, 1, 1, 8);
  }
  for (let z of [-12, -4, 4, 12]) {
    box(s * 6, 5, z, 0.68, 10, 0.68);
    box(s * 6, 0.42, z, 0.97, 0.84, 0.97, 3);
    for (let y of [1, 1.9, 3.54, 8.35]) p(s * 6, y, z, 0.75, 0.084, 0.75, 2);
    for (let j = 0; j < 4; j++)
      p(s * 6, 1.13 + j * 0.19, z, 0.705, 0.102, 0.705, j % 2 ? 8 : 6);
    label(
      s * 6,
      2.66,
      z + 0.346,
      0.55,
      0.72,
      "0" + (4 - (z + 12) / 8),
      "#291e16",
    );
  }
  box(s * 7, 9.92, 0, 10, 0.22, 36, 2);
  box(s * 6, 8.84, 0, 0.26, 0.56, 36, 2);
  for (let x of [3, 9, 10, 11]) p(s * x, 9.63, 0, 0.11, 0.32, 36, 3);
  for (let x of [9.4, 9.78, 10.22]) {
    p(s * x, 7.93, 0, 0.27, 36, 0.27, x === 9.4 ? 9 : 3, "cyl", Math.PI / 2);
    for (let z = -16; z <= 16; z += 2)
      p(s * x, 7.93, z, 0.31, 0.06, 0.31, 3, "cyl", Math.PI / 2);
  }
  for (let z of [-16, -8, 0, 8, 16]) {
    p(s * 10, 7.68, z, 3.4, 0.12, 0.17);
    p(s * 8.59, 8.68, z, 0.065, 2, 0.065);
  }
}
box(0, 7.75, 18, 8, 4.5, 0.4, 2);

for (let z = -16; z <= 16; z += 4) {
  box(0, 9.9, z, 4, 0.2, 2.45, 3);
  box(0, 8.28, z, 23.9, 0.18, 0.18, 2);
  for (let y of [8.14, 8.42, 9.61]) p(0, y, z, 24, 0.054, 0.4, 3);
  for (let i = -11; i < 12; i += 2)
    p(
      i,
      9,
      z,
      0.106,
      2.33,
      0.115,
      2,
      "box",
      0,
      0,
      (i % 4 === 1 || i % 4 === -3 ? 1 : -1) * 0.988,
    );
  for (let x of [-5, 5]) {
    p(x, 7.42, z, 0.032, 1.54, 0.032);
    p(x, 6.63, z, 0.86, 0.46, 0.86, 3, "shade");
    p(x, 6.395, z, 0.69, 0.041, 0.69, 10, "cyl");
  }
}
for (let i = -2; i <= 2; i++) p(i, 9.96, 0, 0.07, 0.07, 36);
box(0, 3.74, -11, 23.55, 0.29, 2.32, 3);
for (let z of [-12.12, -9.88]) {
  for (let i = -11; i < 12; i++)
    if (z < -11 ? Math.abs(i) < 5 : i < 8 || i > 10)
      p(i, 4.42, z, 0.046, 1.12, 0.046, 6);
  for (let y of [4.42, 4.98]) {
    if (z < -11) p(0, y, z, 8.4, 0.06, 0.06, 6);
    else p(-2, y, z, 19.5, 0.06, 0.06, 6);
  }
  p(0, 3.58, z, 23.58, 0.27, 0.12, 2);
}
for (let i = 0; i < 20; i++) {
  let y = (3.88 * (20 - i)) / 20,
    z = -9.62 + i * 0.32;
  box(9, y - 0.068, z, 2.46, 0.136, 0.325, 3, false);
  for (let x of [7.77, 10.23]) {
    if (i % 3 === 0) p(x, y + 0.51, z, 0.06, 1.04, 0.06, 6);
  }
}
for (let x of [7.77, 10.23]) {
  p(x, 2.95, -6.55, 0.073, 0.08, 7.46, 6, "box", 0.545);
  p(x, 1.79, -6.55, 0.13, 0.23, 7.46, 2, "box", 0.545);
}
// Keep the cabinets under the office and the central passage clear.
for (let x of [-9, -5]) {
  box(x, 1.82, -16.1, 3.44, 3.64, 2.3, 1);
  for (let j = 0; j < 10; j++)
    p(x, 1.8 + j * 0.14, -14.92, 2.7, 0.065, 0.09, 8);
}
label(0, 6.43, -17.78, 7.4, 2.7, "ЦЕХ  04", "#cbc3a9");
label(-5, 3.96, -9.77, 3.5, 0.54, "ОПАСНО  •  380 В", "#ffc367");
label(0, 6.7, 18.23, 7, 1.7, "ПОГРУЗКА", "#f1e2bb");
label(0, 4.6, 33.78, 5.2, 0.64, "КАРСК   17", "#e8dcc2", Math.PI);
function crate(x, y, z) {
  box(x, y + 0.639, z, 1.54, 1.25, 1.34, 4);
  for (let i of [-1, 1]) {
    p(x, y + 0.64 + i * 0.528, z, 1.62, 0.128, 1.41, 4);
    p(x + i * 0.681, y + 0.64, z, 0.126, 1.26, 1.45, 4);
    p(x + i * 0.48, y + 0.636, z, 0.054, 1.28, 1.44, 8);
    p(x, y + 0.64, z + i * 0.692, 1.43, 0.107, 0.04, 4, "box", 0, 0, i * 0.61);
    for (let j of [-1, 1])
      p(x + i * 0.68, y + 0.64 + j * 0.51, z + 0.73, 0.037, 0.037, 0.02, 3);
  }
  label(x, y + 0.85, z + 0.68, 0.63, 0.17, "Б–174  ↑↑", "#201910");
}
for (let [x, z, n] of [
  [-4, 2, 2],
  [-2.37, 2, 1],
  [4, -5, 2],
  [2.36, -5, 1],
  [-7, 10, 2],
  [-5.34, 10, 1],
  [7, 7, 1],
  [8.65, 7, 2],
  [-3, -14, 2],
  [-7.3, 20, 1],
])
  for (let i = 0; i < n; i++) crate(x, i * 1.282, z);
for (let x of [-10, 10])
  for (let z of x < 0 ? [-6, 2, 10] : [3, 12]) {
    for (let a of [-1, 1])
      for (let b of [-1, 1])
        box(x + a, 2.74, z + b * 2.88, 0.115, 5.48, 0.13, 1);
    for (let y of [0.23, 2, 3.8, 5.4]) {
      box(x, y, z, 2, 0.14, 5.9, 2);
      for (let a of [-1, 1]) p(x + a, y, z, 0.1, 0.152, 5.92, 9);
      if (y < 5)
        for (let j = -1; j < 2; j++)
          if (random() < 0.72) crate(x, y + 0.071, z + j * 1.74);
    }
  }
for (let [x, z] of [
  [2.6, 6],
  [-3, -7],
  [2, 26],
  [-8, 23],
]) {
  box(x, 0.385, z, 3.36, 0.77, 0.91, 7);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++)
      p(
        x + i * 0.86 - 1.42 + (j % 2) * 0.29,
        0.17 + j * 0.297,
        z + random() * 0.103,
        0.99,
        0.42,
        1.28,
        7,
        "bag",
        random() * 0.21 - 0.105,
        random() * 0.38 - 0.19,
      );
}
for (let [x, z] of [
  [-8, 31],
  [9, 31.7],
]) {
  box(x, 1.33, z, 6, 2.66, 2.55, z === 29 ? 1 : 2);
  for (let i = -14; i <= 14; i++)
    p(x + i * 0.205, 1.33, z - 1.28, 0.092, 2.53, 0.1, z === 29 ? 1 : 2);
  for (let y of [0.07, 2.62]) p(x, y, z, 6.15, 0.146, 2.72, 3);
}
for (let x of [-9, 9]) {
  p(x, 8.3, 33, 0.29, 16.6, 0.29, 3, "cyl");
  for (let i = 0; i < 3; i++) p(x, 12 + i * 1.21, 33, 3, 0.12, 0.12, 3);
}
for (let i = 0; i < 4; i++) {
  p(-20 + i * 11, 7, 144, 10, 14 + random() * 11, 9, 2);
  p(-16 + i * 10, 15, 146, 2, 30 + random() * 12, 2, 2, "cyl");
}
for (let z of [-14, 3, 14])
  for (let i = 0; i < 3; i++)
    p(-10 + i * 0.18, 4, z, 0.114, 8, 0.114, 2, "cyl");
for (let i = 0; i < 680; i++) {
  let x = random() * 22 - 11,
    z = random() * 50 - 17,
    r = 0.018 + random() ** 3 * 0.139;
  if (Math.abs(x) < 4 && random() < 0.73) continue;
  p(
    x,
    r * 0.19,
    z,
    r,
    r * 0.49,
    r * 0.72,
    random() > 0.56 ? 0 : 8,
    "rock",
    random(),
    random() * 6,
  );
}
export const width = 2048;
let x = 1,
  y = 1,
  row = 0;
for (let f of faces) {
  if (x + f.nx + 2 >= width) {
    x = 1;
    y += row + 2;
    row = 0;
  }
  f.x = x;
  f.y = y;
  row = Math.max(row, f.ny);
  x += f.nx + 2;
}
export const height = y + row + 1;
