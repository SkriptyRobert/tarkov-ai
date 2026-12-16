import { Worker, isMainThread, workerData } from "node:worker_threads";
import { writeFileSync, mkdirSync } from "node:fs";
import { availableParallelism } from "node:os";
import { faces, boxes, palette, sun, width, height } from "./level.mjs";
if (isMainThread) {
  console.time("GI");
  let bytes = new SharedArrayBuffer(width * height * 4),
    count = Math.min(12, availableParallelism());
  await Promise.all(
    Array.from(
      { length: count },
      (_, i) =>
        new Promise((resolve, reject) => {
          let worker = new Worker(new URL(import.meta.url), {
            workerData: { i, count, bytes },
          });
          worker.on("error", reject);
          worker.on("exit", (code) =>
            code ? reject(Error("worker " + code)) : resolve(),
          );
        }),
    ),
  );
  mkdirSync("public/foundry", { recursive: true });
  writeFileSync("public/foundry/light.bin", new Uint8Array(bytes));
  console.timeEnd("GI");
} else solve();
function solve() {
  let nodes = [];
  function build(list) {
    let ni = nodes.length,
      n = {
        l: [Infinity, Infinity, Infinity],
        h: [-Infinity, -Infinity, -Infinity],
        id: -1,
        next: 0,
      };
    nodes.push(n);
    for (let i of list)
      for (let k = 0; k < 3; k++) {
        n.l[k] = Math.min(n.l[k], boxes[i].lo[k]);
        n.h[k] = Math.max(n.h[k], boxes[i].hi[k]);
      }
    if (list.length === 1) n.id = list[0];
    else {
      let spans = n.l.map((a, i) => n.h[i] - a),
        k = spans.indexOf(Math.max(...spans)),
        mid = list.length >> 1;
      list.sort(
        (a, b) =>
          boxes[a].lo[k] + boxes[a].hi[k] - boxes[b].lo[k] - boxes[b].hi[k],
      );
      build(list.slice(0, mid));
      build(list.slice(mid));
    }
    n.next = nodes.length;
  }
  build(boxes.map((_, i) => i));
  let axis, dist;
  function ray(o, d, any = false) {
    let x = o[0],
      y = o[1],
      z = o[2],
      ax = 1 / d[0],
      ay = 1 / d[1],
      az = 1 / d[2],
      id = -1;
    dist = 100;
    for (let i = 0; i < nodes.length;) {
      let n = nodes[i],
        a = n.l,
        b = n.h;
      let x0 = (a[0] - x) * ax,
        x1 = (b[0] - x) * ax,
        y0 = (a[1] - y) * ay,
        y1 = (b[1] - y) * ay,
        z0 = (a[2] - z) * az,
        z1 = (b[2] - z) * az;
      let u = Math.min(x0, x1),
        v = Math.min(y0, y1),
        w = Math.min(z0, z1),
        near = Math.max(u, v, w),
        far = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1));
      if (far < Math.max(0, near) || near > dist) {
        i = n.next;
        continue;
      }
      if (n.id >= 0 && near > 0.00001) {
        if (any) return n.id;
        axis = near === u ? 0 : near === v ? 1 : 2;
        id = n.id;
        dist = near;
      }
      i++;
    }
    return id;
  }
  let albedo = palette.map((c) =>
    c.match(/../g).map((s) => (parseInt(s, 16) / 255) ** 2.1),
  );
  let { i, count, bytes } = workerData,
    out = new Uint8Array(bytes);
  let seed = 23211 + i,
    rand = () =>
      ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) + 0.5) /
      4294967296;
  let d = [0, 0, 0],
    o = [0, 0, 0],
    S = [10, 6.6, 3.8],
    sky = [0.63, 0.8, 1.05];
  for (let k = i; k < faces.length; k += count) {
    let f = faces[k],
      { nx, ny, a, s, u, v, W, H } = f,
      N = W * H > 1 ? 320 : 96,
      raw = new Float32Array(nx * ny * 4);
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++) {
        let q = (x + y * nx) * 4;
        for (let sample = 0; sample < N; sample++) {
          let normal = a,
            sign = s,
            through = [1, 1, 1];
          o[a] = f.o[a] + s * 0.005;
          o[u] =
            f.o[u] +
            W * Math.min(0.999, Math.max(0.001, (x + rand() - 0.5) / (nx - 1)));
          o[v] =
            f.o[v] +
            H * Math.min(0.999, Math.max(0.001, (y + rand() - 0.5) / (ny - 1)));
          for (let bounce = 0; bounce < 4; bounce++) {
            let t = rand() * 6.283185,
              r2 = bounce ? rand() : (sample + rand()) / N,
              r = Math.sqrt(r2);
            d[normal] = sign * Math.sqrt(1 - r2);
            d[(normal + 1) % 3] = Math.cos(t) * r;
            d[(normal + 2) % 3] = Math.sin(t) * r;
            let hit = ray(o, d);
            if (hit < 0) {
              let l = 0.28 + 0.72 * Math.max(0, d[1]);
              if (!bounce) raw[q + 3] += l;
              else
                for (let c = 0; c < 3; c++)
                  raw[q + c] += through[c] * sky[c] * l;
              break;
            }
            normal = axis;
            sign = d[normal] > 0 ? -1 : 1;
            for (let c = 0; c < 3; c++) {
              o[c] += d[c] * dist;
              through[c] *= albedo[boxes[hit].m][c];
            }
            o[normal] += sign * 0.002;
            let cos = sign * sun[normal];
            if (cos > 0 && ray(o, sun, true) < 0)
              for (let c = 0; c < 3; c++) raw[q + c] += through[c] * cos * S[c];
          }
        }
      }
    for (let y = -1; y <= ny; y++)
      for (let x = -1; x <= nx; x++) {
        let j = ((f.y + y) * width + f.x + x) * 4;
        for (let c = 0; c < 4; c++) {
          let sum = 0,
            wt = 0;
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              let a = Math.min(nx - 1, Math.max(0, x + dx)),
                b = Math.min(ny - 1, Math.max(0, y + dy)),
                w = (dx ? 1 : 2) * (dy ? 1 : 2);
              sum += raw[(a + b * nx) * 4 + c] * w;
              wt += w;
            }
          out[j + c] = Math.min(
            255,
            Math.round(255 * Math.sqrt(sum / (wt * N * (c === 3 ? 1 : 3)))),
          );
        }
      }
  }
}
