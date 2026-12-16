import { createServer } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir("qa/foundry", { recursive: true });
const server = await createServer({
  server: { host: "127.0.0.1", port: 5262, hmr: false },
});
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1100, height: 685 },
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
  await page.click("#jobs");
  await snap("jobs");
  await page.click('[data-site="0"]');
  await page.click('[data-tab="2"]');
  await snap("shop17");
  await page.evaluate(async () => {
    const { put } = await import("/src/gameplay/GridInventory.ts");
    const { save } = await import("/src/gameplay/GameState.ts");
    put(save.stash, 10, "Konzerva");
    put(save.stash, 10, "Svíčka");
  });
  await page.click('[data-tab="5"]');
  await page.click('[data-exchange="0"]');
  assert.equal(
    await page.locator('[data-grid="0"] .item[title^="IFAK"]').count(),
    2,
  );
  await snap("exchange");
  await page.click("#start");
  const stats = await page.evaluate(async () => {
    const { resetAI, mobs, ai } = await import("/src/gameplay/EnemyAI.ts");
    const { blocked } = await import("/src/world/CollisionSystem.ts");
    const { camera } = await import("/src/engine/Renderer.ts");
    const { p } = await import("/src/gameplay/PlayerController.ts");
    p.set(-3, 0, 71);
    camera.position.copy(p);
    let starts = new Set(),
      moved = 0,
      total = 0;
    for (let test = 0; test < 12; test++) {
      resetAI();
      for (const a of mobs) {
        if (blocked(a.g.position)) throw Error("blocked spawn");
        starts.add(a.g.position.toArray().join(","));
      }
      for (let step = 0; step < 180; step++) ai(1 / 60, step / 60);
      for (const a of mobs) {
        if (a.g.position.distanceTo(a.home) > 1) moved++;
        total++;
      }
    }
    return {
      starts: starts.size,
      moved,
      total,
      count: mobs.length,
      groups: new Set(mobs.map((a) => a.route.squad)).size,
    };
  });
  console.log(stats);
  assert.ok(stats.starts > 100 && stats.moved > 0.9 * stats.total);
  async function use(x, z, yaw = 0) {
    await page.keyboard.down("f");
    await frame(x, 0, z, -0.48, 80, yaw);
    await page.keyboard.up("f");
  }
  await frame(-68, 0, 62, 0.09);
  await snap("power2");
  await frame(-68, 0, 49, 0.09);
  await snap("workshop2");
  await use(-63.7, 40.9);
  console.log(await page.locator(".note").textContent());
  await use(-72.5, 45.55);
  await use(-63.7, 40.9);
  await snap("contract");
  await page.locator('[data-grid="2"] .item[title^="Kurýrní"]').dblclick();
  await page.keyboard.press("Tab");
  const before = await page.evaluate(
    () => JSON.parse(localStorage.sever17).cash,
  );
  await page.evaluate(() => window.verifyExit());
  const after = await page.evaluate(() => JSON.parse(localStorage.sever17));
  assert.equal(after.jobs, 1);
  assert.equal(after.cash, before + 8500);
  console.log("reward ok");
  await page.click("#start");
  for (const n of ["Rys", "Struna", "Vulkán"]) {
    await page.evaluate(async (n) => {
      const { put } = await import("/src/gameplay/GridInventory.ts");
      const { save } = await import("/src/gameplay/GameState.ts");
      const { equip } = await import("/src/gameplay/WeaponSystem.ts");
      save.bag = [];
      put(save.bag, 6, n);
      save.selected = n;
      equip(true, true);
    }, n);
    await page.mouse.down();
    await frame(-2, 0, 13, 0.08, 4);
    await page.mouse.up();
    await frame(-2, 0, 13, 0.08, 28);
    await snap("series" + n[0]);
  }
  assert.equal(errors.length, 0);
  console.log("expansion passed");
} finally {
  await browser.close();
  await server.close();
}
