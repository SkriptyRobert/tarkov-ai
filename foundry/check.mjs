import { createServer } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir("qa/foundry", { recursive: true });
const server = await createServer({
  server: { host: "127.0.0.1", port: 5257, hmr: false },
});
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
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
  await snap("main");
  assert.equal(models.size, 56);
  await page.click("#options");
  await page.click("#back");
  await page.click("#controls");
  await page.click("#back");
  await page.click("#enter");
  await snap("stash");
  await page.click("#start");
  console.log(
    "targets",
    await page.evaluate(
      async () => (await import("/src/world/Interactables.ts")).targets.length,
    ),
  );
  await frame(-1.6, 0, 31.9, 0.127, 4, -0.14);
  await snap("customs");
  await frame(-68, 0, 59, 0.083);
  await snap("power");
  await frame(-68, 0, 49, 0.015);
  await snap("workshop");
  await frame(4.62, 0, 27.44, -0.13, 4, -0.76);
  await snap("wreck");
  await frame(1.52, 0, 21.64, -0.565);
  await snap("close");
  await frame(-2, 0, 13, 0.09);
  await snap("interior");
  await page.evaluate(async () => {
    let { mobs } = await import("/src/gameplay/EnemyAI.ts");
    mobs[5].g.position.set(-2, 0, 9);
    mobs[5].g.rotation.y = 1.19;
  });
  await page.mouse.move(960, 540);
  await page.mouse.down();
  await frame(-2, 0, 13, 0, 18);
  await page.mouse.up();
  console.log(
    "hp",
    await page.evaluate(
      async () => (await import("/src/gameplay/EnemyAI.ts")).mobs[5].hp,
    ),
  );
  await frame(-1.25, 0, 10.45, -0.72, 100, 0.22);
  await snap("corpse");
  console.log(await page.locator(".note").textContent());
  await page.keyboard.down("f");
  await frame(-1.25, 0, 10.45, -0.72, 78, 0.22);
  await page.keyboard.up("f");
  await snap("split");
  assert.match(await page.locator(".split h2").textContent(), /Scava/);
  await page
    .locator('[data-grid="2"] .item[title^="Roubly"]')
    .click({ modifiers: ["Control"] });
  await page.locator('[data-grid="2"] .item[title^="Zlaté"]').dblclick();
  assert.equal(
    await page.locator('[data-grid="1"] .item[title^="Zlaté"]').count(),
    1,
  );
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await snap("pack");
  assert.equal(
    await page.locator('[data-grid="1"] .item[title^="Roubly"]').count(),
    1,
  );
  await page.keyboard.press("Tab");
  assert.ok(await page.evaluate(() => window.verifyExit()));
  assert.equal(
    await page.locator('[data-grid="0"] .item[title^="Roubly"]').count(),
    1,
  );
  await snap("evac");
  await page.click('[data-tab="1"]');
  await page.click('[data-buy="9×18 PM"]');
  await page.click('[data-grid="0"] .item[title^="9×18 PM"]');
  await page.click("#transfer");
  await page.click("#start");
  await page.keyboard.press("Tab");
  await page.click('[data-grid="1"] .item[title^="9×18 PM"]');
  await page.click("#removeItem");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await page.click("#leave");
  assert.ok(
    await page.evaluate(() => {
      const save = JSON.parse(localStorage.sever17);
      return !save.bag.length && save.stash.some((a) => a.name === "Roubly");
    }),
  );
  console.log("GLB", models.size, "errors", errors.length);
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
  await server.close();
}
