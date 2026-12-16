import { createServer } from "vite";
import { chromium } from "playwright";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5257, hmr: false },
});
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  let errors = [];
  page.on("pageerror", (e) => {
    errors.push(e);
    console.log(String(e));
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.log(m.text().slice(0, 600));
    }
  });
  await page.goto(server.resolvedUrls.local[0] + "foundry/?qa");
  await page.click("#enter", { timeout: 90000 });
  await page.click("#start");
  console.log(
    await page.evaluate(async () => {
      let { p, move, keys, player } =
        await import("/src/gameplay/PlayerController.ts");
      let { targets } = await import("/src/world/Interactables.ts");
      let { loot } = await import("/src/gameplay/LootSystem.ts");
      let { save } = await import("/src/gameplay/GameState.ts");
      let { put } = await import("/src/gameplay/GridInventory.ts");
      function walk(k, n) {
        keys.add("Key" + k);
        for (let i = 0; i < n; i++) move(1 / 60, 0);
        keys.clear();
        return p.toArray().map((x) => x.toFixed(2));
      }
      let log = [];
      for (const [x, y, z, dir, axis, limit] of [
        [0, 3.885, -11, "S", 2, -10.18],
        [0, 3.885, -11, "W", 2, -11.82],
        [9, 1.95, -6.5, "A", 0, 8.07],
        [9, 1.95, -6.5, "D", 0, 9.93],
      ]) {
        p.set(x, y, z);
        player.vy = 0;
        walk(dir, 38);
        const v = p.getComponent(axis);
        if (["S", "D"].includes(dir) ? v > limit : v < limit)
          throw Error("Průchod zábradlím " + p.toArray());
      }
      p.set(0, 0, -10.84);
      player.vy = 0;
      if (+walk("S", 22)[2] < -9.7) throw Error("Blokovaný průchod pod lávkou");
      console.log("rails passed");
      p.set(9, 0, -2.5);
      log.push(walk("W", 123), walk("A", 246), walk("W", 22));
      put(save.bag, 6, "Office key");
      log.push(loot(targets[0]), walk("W", 40));
      p.set(-8, 0, -19.2);
      player.vy = 0;
      log.push(walk("W", 226), walk("D", 116), walk("A", 116), walk("S", 226));
      p.set(0, 0, 17);
      player.vy = 0;
      log.push(walk("S", 277));
      p.set(-1.25, 0, -10);
      log.push(walk("W", 144), walk("D", 18), walk("W", 270));
      if (
        log[0][1] !== "3.88" ||
        log[2][2] !== "-11.77" ||
        Number(log[4][2]) >= -13 ||
        log[5][1] !== "-5.00" ||
        log[8][1] !== "0.00" ||
        Number(log[9][2]) < 34 ||
        Number(log.at(-1)[2]) > -36
      )
        throw Error(JSON.stringify(log));
      return log;
    }),
  );
  for (let [n, ...args] of [
    ["outside", -3, 0, 71, 0.03],
    ["lane", -1.6, 0, 31.9, 0.127, 4, -0.14],
    ["sewer", 36, -6, 13, 0],
    ["officeRaid", -8, 3.885, -11.1, -0.07],
  ]) {
    let e = await page.evaluate((a) => window.preview(...a), args);
    if (e) throw Error("GL " + e);
    await page.screenshot({ path: "qa/foundry/" + n + ".jpg", quality: 92 });
  }
  if (!(await page.evaluate(() => window.verifyExit())))
    throw Error("extraction");
  if (errors.length) throw Error(errors.join("\n"));
  console.log("Extraction passed");
} finally {
  await browser.close();
  await server.close();
}
