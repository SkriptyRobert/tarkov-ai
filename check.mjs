import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5199 },
});
await server.listen();
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
let errors = [];
try {
  let page = await browser.newPage({ viewport: { width: 1200, height: 750 } });
  page.on("pageerror", (e) => {
    errors.push(e);
    console.log(String(e));
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.log(m.text().slice(0, 1200));
    }
  });
  await page.goto(server.resolvedUrls.local[0] + "?qa");
  page.setDefaultTimeout(120000);
  await page.click("#enter");
  async function snap(name, ...args) {
    if (args.length) {
      let gl = await page.evaluate((args) => {
        let e = window.preview(...args);
        window.frameImage = document.querySelector("canvas").toDataURL();
        return e;
      }, args);
      if (gl) errors.push(gl);
    }
    if (args.length) {
      const range = await page.evaluate(async () => {
        let img = new Image();
        img.src = window.frameImage;
        await img.decode();
        let a = document.createElement("canvas").getContext("2d");
        a.drawImage(img, 0, 0, 100, 60);
        let data = a.getImageData(0, 0, 100, 60).data;
        return (
          data.filter((_, i) => i % 4 === 1).reduce((x, y) => x + y, 0) / 6000
        );
      });
      console.log("average green", range);
      if (range < 23 || range > 247) throw Error("Exposure");
    }
    await page.screenshot({ path: "qa/" + name + ".jpg", quality: 92 });
    console.log(name);
  }
  await snap("hideout");
  await page.click("#config");
  await snap("settings");
  await page.click("dialog button");
  await page.click('[data-tab="2"]');
  await page.click('[data-buy="MP5"]');
  await page.locator('[data-grid="0"] .item').first().click();
  await snap("sell");
  await page.click("#removeItem");
  if (
    !(await page.evaluate(
      () => JSON.parse(localStorage.sever17).cash === 21220,
    ))
  )
    throw Error("trade");
  await page.click("#start");
  await snap("day", -3, 0, 71, 0.035);
  await page.keyboard.press("m");
  await snap("map");
  await page.keyboard.press("m");
  await snap("street", 26, 0, 78, 0.15);
  await snap("cache", -5, 0, 5, -0.51);
  await page.evaluate(async () => {
    const { hit, mobs } = await import("/src/gameplay/EnemyAI.ts");
    mobs[5].g.position.set(-2, 0, 9);
    hit(mobs[5], 500);
  });
  await snap("fallen", -2, 0, 10.7, -0.72, 60);
  await snap("warehouse", -2, 0, 13, 0.19);
  await page.keyboard.press("t");
  await snap("bunker", 34.6, -6, 14, 0);
  await page.keyboard.press("t");
  await page.mouse.down({ button: "right" });
  await snap("ads", 1, 0, 32, 0, 45);
  await page.mouse.up({ button: "right" });
  await page.keyboard.press("Tab");
  await snap("pack");
  await page.locator('.item[title^="Granát"]').click();
  await page.click("#removeItem");
  if (await page.locator('.item[title^="Granát"]').count())
    throw Error("discard");
  await page.keyboard.press("Tab");
  await page.keyboard.down("f");
  await page.evaluate(() => window.preview(1, 0, 32, 0, 80));
  await page.keyboard.up("f");
  await page.locator('[data-grid="2"] .item[title^="Granát"]').dblclick();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  if (!(await page.locator('.item[title^="Granát"]').count()))
    throw Error("pickup");
  await page.keyboard.press("Tab");
  if (!(await page.evaluate(() => window.verifyExit())))
    throw Error("Extraction failed");
  console.log("extraction ok");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.click("#enter");
  await page.click("#start");
  await page.keyboard.press("n");
  await snap("nvg", -2, 0, 64);
  await page.evaluate(() => localStorage.clear());
  await page.goto(server.resolvedUrls.local[0]);
  await page.click("#enter");
  await page.click("#q");
  await page.click("#start");
  await page.waitForSelector(".ammo");
  await page.keyboard.down("w");
  await page.mouse.down();
  await page.waitForFunction(
    () => document.querySelector(".ammo strong")?.textContent !== "30",
  );
  await page.mouse.up();
  await page.keyboard.up("w");
  await page.keyboard.press("Tab");
  await page.waitForSelector("#resume");
  await page.click("#resume");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#leave");
  await page.click("#leave");
  await page.waitForSelector("#start");
  if (
    !(await page.evaluate(
      () => JSON.parse(localStorage.sever17).bag.length === 0,
    ))
  )
    throw Error("KIA");
  console.log("live raid ok");
  if (errors.length) throw Error(errors.length + " errors");
} finally {
  await browser.close();
  await server.close();
}
