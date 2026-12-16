import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const server = await preview({ preview: { host: "127.0.0.1", port: 5283 } });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e);
    console.error(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.error(m.text());
    }
  });
  await page.goto(server.resolvedUrls.local[0] + "foundry/");
  await page.click("#enter");
  await page.click("#q");
  await page.click("#start");
  await page.waitForSelector(".ammo");
  console.log("Live HUD", await page.locator(".ammo").textContent());
  await page.keyboard.press("t");
  await page.keyboard.down("w");
  await page.waitForTimeout(1500);
  await page.keyboard.up("w");
  await page.keyboard.press("Tab");
  await page.waitForSelector("#resume");
  console.log("Backpack");
  await page.click("#resume");
  await page.keyboard.press("Escape");
  await page.click("#leave");
  await page.waitForSelector("#start");
  assert.equal(errors.length, 0);
  console.log("Live production raid passed");
} finally {
  await browser.close();
  server.httpServer.close();
}


