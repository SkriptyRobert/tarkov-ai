import { createServer } from "vite";
import { chromium } from "playwright";
import { mkdir, writeFile, readdir } from "node:fs/promises";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5376, hmr: false },
});
server.middlewares.use("/thumbs.html", (_, res) => {
  res.setHeader("Content-Type", "text/html");
  res.end("<!doctype html><title>Asset previews</title>");
});
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const dir = "public/assets/icons";
  await mkdir(dir, { recursive: true });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(e));
  page.on("console", (m) => console.log(m.text().slice(0, 120)));
  await page.route("**/thumbs.html", (r) =>
    r.fulfill({ contentType: "text/html", body: "<title>Icons</title>" }),
  );
  await page.goto(server.resolvedUrls.local[0] + "thumbs.html");
  const files = [];
  for (const folder of ["weapons", "loot", "props", "attachments", "gear"])
    for (const name of await readdir("public/assets/models/" + folder))
      if (name.endsWith(".glb")) files.push(folder + "/" + name);
  const data = await page.evaluate(async (list) => {
    const T = await import("/node_modules/three/build/three.module.js");
    const { GLTFLoader } =
      await import("/node_modules/three/examples/jsm/loaders/GLTFLoader.js");
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.62;
    const scene = new T.Scene(),
      loader = new GLTFLoader(),
      cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 40);
    scene.add(new T.HemisphereLight(0xfffaff, 0x8997b4, 2));
    for (const [x, y, z, n] of [
      [-2, 4, 3, 3.8],
      [3, 1, -2, 7],
      [-2, 1, -2, 4],
    ]) {
      const l = new T.DirectionalLight(0xfff3d9, n);
      l.position.set(x, y, z);
      scene.add(l);
    }
    let out = {};
    for (const file of list) {
      console.log(file);
      const { scene: obj } = await loader.loadAsync("/assets/models/" + file);
      const gun = file.startsWith("weapons/");
      for (const k of ["gloves", "hands"])
        obj.getObjectByName(k)?.removeFromParent();
      obj.rotation.set(gun ? 0.17 : 0.51, gun ? -0.24 : -0.51, gun ? 0.065 : 0);
      if (/watch|gpu|key_ring/.test(file)) obj.rotation.x = 1.06;
      const box = new T.Box3().setFromObject(obj, true),
        size = box.getSize(new T.Vector3());
      obj.position.sub(box.getCenter(new T.Vector3()));
      const ratio = gun ? 2.45 : 1.26,
        h = Math.max(size.y, size.x / ratio) * 0.54;
      cam.position.z = 12;
      cam.left = -h * ratio;
      cam.right = h * ratio;
      cam.top = h;
      cam.bottom = -h;
      cam.updateProjectionMatrix();
      renderer.setSize(Math.round(164 * ratio), 164);
      scene.add(obj);
      renderer.render(scene, cam);
      out[file.split("/")[1].replace(".glb", ".png")] = renderer.domElement
        .toDataURL()
        .split(",")[1];
      scene.remove(obj);
    }
    return out;
  }, files);
  for (const [name, bytes] of Object.entries(data))
    await writeFile(dir + "/" + name, Buffer.from(bytes, "base64"));
  console.log("Icons", Object.keys(data).length);
} finally {
  await browser.close();
  await server.close();
}
