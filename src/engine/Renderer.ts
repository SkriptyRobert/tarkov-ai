import * as T from "three";
export const renderer = new T.WebGLRenderer({
    preserveDrawingBuffer: location.search === "?qa",
    powerPreference: "high-performance",
  }),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(70, 1, 0.035, 280);
document.body.prepend(renderer.domElement);
scene.add(camera);
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
export const view = new T.Scene(),
  eye = new T.PerspectiveCamera(60, 1, 0.01, 8);
view.add(new T.HemisphereLight(0xfffaff, 0x897666, 2));
export function resize() {
  renderer.setSize(innerWidth, innerHeight);
  for (let a of [camera, eye]) {
    a.aspect = innerWidth / innerHeight;
    a.updateProjectionMatrix();
  }
}
resize();
