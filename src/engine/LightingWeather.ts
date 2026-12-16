import * as T from "three";
import { scene, view, renderer, camera } from "./Renderer";
import { time } from "./VolumetricLights";
export const sky = new T.Mesh(
  new T.SphereGeometry(195, 40, 20),
  new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: { night: { value: 0 } },
    vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 p;uniform float night;void main(){vec3 d=normalize(p);float s=max(dot(d,normalize(vec3(-.6,.32,-1.))),0.);vec2 q=d.xz/(abs(d.y)+.08);float clouds=sin(q.x*4.+sin(q.y*3.))*sin(q.y*5.+sin(q.x*4.));vec3 c=mix(vec3(1.45,1.32,1.15),vec3(.18,.31,.44),smoothstep(.0,.65,d.y))+clouds*.072+vec3(1.,.68,.37)*(pow(s,14.)+pow(s,420.)*6.);gl_FragColor=vec4(mix(c,c*vec3(.023,.045,.085),night),1.);}`,
  }),
);
const hemi = new T.HemisphereLight(0xe4efff, 0xa88f79),
  sun = new T.DirectionalLight(),
  pm = new T.PMREMGenerator(renderer);
scene.add(sky, hemi, sun, sun.target);
sun.position.set(-81, 49, -32);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -42,
  right: 42,
  top: 42,
  bottom: -42,
  near: 1,
  far: 170,
});
sun.shadow.normalBias = 0.035;
sun.shadow.bias = -0.0003;
export function weather(n: boolean, high: boolean) {
  sky.material.uniforms.night.value = +n;
  sky.position.setScalar(0);
  if (!scene.environment || scene.environment.userData.night !== n) {
    scene.environment?.dispose();
    let env = new T.Scene();
    const dome = sky.clone();
    dome.visible = true;
    env.add(dome);
    scene.environment = view.environment = pm.fromScene(
      env,
      0,
      0.1,
      250,
    ).texture;
    scene.environment.userData.night = n;
  }
  scene.fog = new T.FogExp2(n ? 0x243650 : 0xb8b8b2, n ? 0.023 : 0.014);
  hemi.intensity = n ? 0.22 : 1.04;
  sun.color.set(n ? 0x8dbaff : 0xffdfaf);
  sun.intensity = n ? 0.42 : 2.4;
  if (sun.shadow.mapSize.x === (high ? 2048 : 1024)) return;
  sun.shadow.mapSize.setScalar(high ? 2048 : 1024);
  sun.shadow.map?.dispose();
  sun.shadow.map = null;
}
// Keep the lighting program fixed. The Foundry post pass already handles haze.
export const lamp = { visible: false };
const spot = new T.SpotLight(0xfff4db, 0, 32, 0.38, 0.94, 1.4);
camera.add(spot, spot.target);
spot.position.set(0.22, -0.15, -0.3);
spot.target.position.z = -8;
let pos = new Float32Array(4200);
for (let i = 0; i < pos.length; i += 6) {
  pos[i] = pos[i + 3] = Math.random() * 26 - 13;
  pos[i + 1] = Math.random() * 18;
  pos[i + 4] = pos[i + 1] - 0.32;
  pos[i + 2] = pos[i + 5] = Math.random() * 26 - 13;
}
let rain = new T.LineSegments(
  new T.BufferGeometry().setAttribute(
    "position",
    new T.BufferAttribute(pos, 3),
  ),
  new T.LineBasicMaterial({
    transparent: true,
    opacity: 0.32,
    color: 0xbad4e5,
  }),
);
scene.add(rain);
export function lighting(dt: number, inside: boolean) {
  time.value += dt;
  let dark = camera.position.y < -1;
  scene.environmentIntensity = dark ? 0.055 : inside ? 0.29 : 0.68;
  hemi.intensity =
    (sky.material.uniforms.night.value ? 0.22 : 1.04) *
    (dark ? 0.06 : inside ? 0.44 : 1);
  (scene.fog as T.FogExp2).color.set(
    dark ? 0x141820 : sky.material.uniforms.night.value ? 0x243650 : 0xb8b8b2,
  );
  sky.position.copy(camera.position);
  spot.intensity = lamp.visible ? 62 : 0;
  if (sun.target.position.distanceTo(camera.position) > 6) {
    sun.target.position.copy(camera.position);
    sun.position.copy(camera.position).add(new T.Vector3(-81, 49, -32));
  }
  rain.visible = !inside;
  if (inside) return;
  rain.position.copy(camera.position);
  rain.position.y -= 4;
  for (let i = 1; i < pos.length; i += 6) {
    pos[i] = (pos[i] + 18 - dt * 13) % 18;
    pos[i + 3] = pos[i] - 0.33;
  }
  rain.geometry.attributes.position.needsUpdate = true;
}
