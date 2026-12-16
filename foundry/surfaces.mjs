// Offline, periodic PBR tiles. No rendering work during gameplay.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
const dir = "public/assets/surfaces";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  for (const kind of ["road", "ballast", "earth", "oxide"]) {
    const files = await page.evaluate((kind) => {
      const N = 1024,
        n = N * N,
        c = document.createElement("canvas");
      c.width = c.height = N;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      let seed = 502;
      const r = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      function noise(size) {
        const grid = Float32Array.from(
          { length: size * size },
          () => r() - 0.5,
        );
        const a = new Float32Array(n);
        for (let i = 0; i < n; i++) {
          let x = ((i % N) * size) / N,
            y = ((i >> 10) * size) / N,
            u = x | 0,
            v = y | 0,
            f = x - u,
            g = y - v;
          f *= f * (3 - 2 * f);
          g *= g * (3 - 2 * g);
          const row = (j) =>
            grid[j * size + u] * (1 - f) +
            grid[j * size + ((u + 1) % size)] * f;
          a[i] = row(v) * (1 - g) + row((v + 1) % size) * g;
        }
        return a;
      }
      const [a, b, d, e, f, g, h] = [4, 12, 32, 68, 128, 300, 620].map(noise);
      const road = kind === "road",
        rock = kind === "ballast",
        rust = kind === "oxide";
      if (road) {
        function crack(x, y, t, k, w) {
          for (let i = 0; i < k; i++) {
            const X = x + Math.cos(t) * 6,
              Y = y + Math.sin(t) * 6;
            for (const dx of [-N, 0, N])
              for (const dy of [-N, 0, N]) {
                ctx.beginPath();
                ctx.moveTo(x + dx, y + dy);
                ctx.lineTo(X + dx, Y + dy);
                ctx.strokeStyle = "#fff";
                ctx.lineWidth = w * (0.4 + r());
                ctx.stroke();
              }
            if (w > 1.3 && r() < 0.064) crack(x, y, t + 1, 19, 0.9);
            x = X;
            y = Y;
            t += r() - 0.5;
          }
        }
        for (let j = 0; j < 12; j++) crack(r() * N, r() * N, r() * 6, 65, 2.4);
      } else if (rock) {
        for (let j = 0; j < 13000; j++) {
          let x = r() * N,
            y = r() * N,
            l = 3 + r() * 8,
            v = 75 + r() * 175;
          ctx.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
          const pts = Array.from({ length: 6 }, (_, k) => [
            Math.cos(k * 1.047) * l * (0.6 + r()),
            Math.sin(k * 1.047) * l * (0.5 + r()),
          ]);
          for (const dx of [0, x < 512 ? N : -N])
            for (const dy of [0, y < 512 ? N : -N]) {
              ctx.beginPath();
              for (const [u, v] of pts) ctx.lineTo(x + dx + u, y + dy + v);
              ctx.fill();
            }
        }
      }
      const mask = ctx.getImageData(0, 0, N, N).data,
        height = new Float32Array(n);
      const [col, nor, rough] = Array.from({ length: 3 }, () =>
        ctx.createImageData(N, N),
      );
      for (let i = 0; i < n; i++) {
        let j = i * 4,
          grain = r() - 0.5,
          fine = h[i] * 39 + grain * 35 + g[i] * 22,
          macro = a[i] * 36 + b[i] * 22 + d[i] * 12 + e[i] * 13 + f[i] * 10,
          cut = mask[j + 3] / 255;
        let t = rock
          ? mask[j] / 255
          : rust
            ? Math.min(
                1,
                Math.max(
                  0,
                  (a[i] + b[i] + d[i] + f[i] * 0.32 + grain * 0.32 - 0.48) * 6,
                ),
              )
            : cut;
        let v = road
          ? 68 + macro + fine - 39 * t
          : rock
            ? 36 + t * 90 + fine * 0.74 + macro
            : rust
              ? 196 + macro * 1.8 + fine * 0.52
              : 87 + macro * 1.6 + fine;
        col.data.set(
          [
            v + (road ? 0 : rock ? 6 : rust ? -44 * t : 4),
            v + (rust ? -115 * t : 0),
            v + (road ? 2 : rock ? -7 : rust ? -152 * t : -27),
            255,
          ],
          j,
        );
        height[i] = rock
          ? 42 * t + fine * 0.3
          : road
            ? fine * 0.28 - 27 * t + macro * 0.25
            : rust
              ? fine * 0.12 + 7 * t
              : macro + fine * 0.53;
        const q = road
          ? 163 + macro * 2 + fine + 45 * t
          : rust
            ? 152 + macro + 65 * t
            : 215 + fine;
        rough.data.set([q, q, q, 255], j);
      }
      for (let i = 0; i < n; i++) {
        const X = i & ~1023,
          l = height[X + ((i - 1) & 1023)] - height[X + ((i + 1) & 1023)],
          v = height[(i - N + n) % n] - height[(i + N) % n];
        nor.data.set([128 + l * 1.9, 128 - v * 1.9, 248, 255], 4 * i);
      }
      return [col, nor, rough].map((m) => {
        ctx.putImageData(m, 0, 0);
        return c.toDataURL("image/webp", 0.91).split(",")[1];
      });
    }, kind);
    for (let i = 0; i < 3; i++)
      await writeFile(
        dir + "/" + kind + i + ".webp",
        Buffer.from(files[i], "base64"),
      );
  }
} finally {
  await browser.close();
}
