import { createServer } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5340, hmr: false },
});
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(server.resolvedUrls.local[0] + "?qa");
  await page.click("#enter");
  await page.click("#start");
  await page.evaluate(async () => {
    const { renderer } = await import("/src/engine/Renderer.ts");
    const { mobs } = await import("/src/gameplay/EnemyAI.ts");
    for (const m of mobs) m.g.visible = false;
    renderer.info.autoReset = false;
    window.measure = () => {
      const gl = renderer.getContext();
      renderer.info.reset();
      const t = performance.now();
      const sceneError = window.preview(-2, 0, 13, 0.1);
      if (sceneError) throw Error("scene " + sceneError);
      renderer.setRenderTarget(null);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return {
        ms: Math.round(performance.now() - t),
        calls: renderer.info.render.calls,
        tris: renderer.info.render.triangles,
        programs: renderer.info.programs.length,
        error: gl.getError(),
      };
    };
  });
  for (const k of ["warmup", "off", "on", "on steady", "off again"]) {
    if (k === "on" || k === "off again") await page.keyboard.press("t");
    const metrics = await page.evaluate(() => window.measure());
    console.log(k, metrics);
    assert.equal(metrics.error, 0);
  }
  const audio = await page.evaluate(async () => {
    const { shot, cue, audioStats } = await import("/src/engine/AudioSynth.ts");
    const { camera } = await import("/src/engine/Renderer.ts");
    const source = camera.position.clone();
    source.x += 2;
    for (let i = 0; i < 80; i++) {
      shot(1, false, true, source);
      cue("radio");
    }
    const peak = audioStats();
    await new Promise((resolve) => setTimeout(resolve, 950));
    return { peak, end: audioStats() };
  });
  console.log(audio);
  assert.ok(audio.peak.voices > 0 && audio.peak.voices <= audio.peak.limit);
  assert.equal(audio.end.voices, 0);
  console.log(errors);
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
  await server.close();
}
