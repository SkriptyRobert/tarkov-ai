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
  for (const [id, optic, key] of [
    [5, true, "scope17"],
    [8, false, "iron17"],
    [1, true, "glass17"],
    [3, true, "hero17"],
    [0, false, "side17"],
    [6, true, "rys17"],
  ]) {
    await page.evaluate(
      async ([id, optic]) => {
        const { mobs } = await import("/src/gameplay/EnemyAI.ts");
        for (const m of mobs) m.g.visible = false;
        const { put, guns } = await import("/src/gameplay/GridInventory.ts");
        const { save } = await import("/src/gameplay/GameState.ts");
        save.bag = [];
        put(save.bag, 6, guns[id]);
        save.selected = guns[id];
        save.mods = optic ? [guns[id] + " Optic"] : [];
        const { equip, gun } = await import("/src/gameplay/WeaponSystem.ts");
        equip(true, true);
        gun.aim = true;
      },
      [id, optic],
    );
    await frame(-2, 0, 13, 0.04, 45);
    await snap(key);
  }
  await page.keyboard.press("t");
  await frame(-2, 0, 13, 0.04);
  await snap("lit17");
  console.log(errors);
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
  await server.close();
}
