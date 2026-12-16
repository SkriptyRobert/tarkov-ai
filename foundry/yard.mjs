import { createServer } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir("qa/foundry", { recursive: true });
const server = await createServer({
  server: { host: "127.0.0.1", port: 5264, hmr: false },
});
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 540 },
  });
  page.setDefaultTimeout(90000);
  const errors = [],
    models = new Set();
  const error = (x) => {
    console.error(String(x).slice(0, 600));
    errors.push(String(x));
  };
  page.on("pageerror", error);
  page.on("console", (m) => {
    if (m.type() === "error" || /GL_INVALID|WebGL: INVALID/.test(m.text()))
      error(m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) error(r.url());
    if (r.url().endsWith(".glb")) models.add(r.url());
  });
  const snap = async (n) => {
    await page.screenshot({ path: "qa/foundry/" + n + ".jpg", quality: 95 });
    console.log(n);
  };
  const frame = async (...args) =>
    assert.equal(await page.evaluate((a) => window.preview(...a), args), 0);
  await page.goto(server.resolvedUrls.local[0] + "?qa", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForFunction(() => window.preview !== undefined);
  await page.click("#enter");
  await page.click("#start");

  await page
    .evaluate(async () => {
      const { crossings, forest, onRoad, trackZ, elevation, heights } =
        await import("/src/world/Land.ts");
      const { floor } = await import("/src/world/CollisionSystem.ts");
      const { mobs } = await import("/src/gameplay/EnemyAI.ts");
      for (const m of mobs) m.g.visible = false;
      for (const [x, z] of forest())
        if (onRoad(x, z, 3) || Math.abs(z - trackZ) < 5.35) throw Error("tree");
      for (let x = -97; x <= 97; x++)
        for (let z = -97; z <= 97; z++) {
          if ((onRoad(x, z) || Math.abs(z - trackZ) < 2) && elevation(x, z))
            throw Error("road slope");
          if (elevation(x, z) > 0 && floor({ x, y: 0, z }) !== elevation(x, z))
            throw Error("ground " + [x, z]);
        }
      const { blocked } = await import("/src/world/CollisionSystem.ts");
      for (const [x] of crossings)
        for (let z = -77; z < -70.8; z += 0.1) {
          const v = { x, y: floor({ x, y: 0, z }), z };
          if (blocked(v)) throw Error("blocked crossing " + [x, z]);
        }
      return [forest().length, Math.max(...heights)];
    })
    .then(console.log);
  for (const [key, x, y, z, pitch, yaw] of [
    ["boxcar", -54, 0, -81, 0.045, -2.32],
    ["freight", -18, 0, -79, -0.063, 1.97],
    ["crossing", 29, 0, -80, -0.13, -2.05],
    ["asphalt", 2, 0, 81, -0.23, -0.025],
    ["hills", -62, 0, -12, -0.05, 1.4],
    ["station", -5, 8, -87, -0.36, 2.52],
  ]) {
    if(process.argv[2] && process.argv[2]!==key)continue;
    await frame(x, y, z, pitch, 2, yaw);
    await snap(key);
  }
  console.log(errors);
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
  await server.close();
}


