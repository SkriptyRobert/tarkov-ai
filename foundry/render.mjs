import * as T from "three";
import { level, common } from "./material.mjs";
import { sun } from "./level.mjs";
const V = T.Vector3,
  M = T.Matrix4;
import {
  renderer,
  camera,
  scene as legacy,
  view,
  eye,
} from "../src/engine/Renderer.ts";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { SMAAPass } from "three/examples/jsm/postprocessing/SMAAPass.js";
export { renderer, camera };
export const scene = new T.Scene(),
  hands = new T.Scene(),
  lens = new T.PerspectiveCamera(59, 1, 0.01, 4);
function target(w = 1, h = 1, depth = false, mips = false) {
  return new T.WebGLRenderTarget(w, h, {
    type: T.HalfFloatType,
    depthBuffer: depth,
    depthTexture: depth ? new T.DepthTexture(w, h) : null,
    generateMipmaps: mips,
    minFilter: mips ? T.LinearMipMapLinearFilter : T.LinearFilter,
  });
}
let shadow = new T.WebGLRenderTarget(3072, 3072, {
    depthTexture: new T.DepthTexture(3072, 3072),
  }),
  mirror = target(1, 1, true, true),
  hdr = target(1, 1, true, true),
  meter = target(),
  prev = target();
const light = new T.OrthographicCamera(-45, 45, 45, -45, 1, 144),
  reflect = new T.PerspectiveCamera(),
  sunDir = new V(...sun).normalize();
light.position
  .copy(sunDir)
  .multiplyScalar(74)
  .add(new V(0, 0, 0));
light.lookAt(0, 0, 0);
light.updateMatrixWorld();
/** @type {Record<string,{value:any}>} */
const U = {};
for (let [k, value] of Object.entries({
  sun: sunDir,
  sunMatrix: new M().multiplyMatrices(
    light.projectionMatrix,
    light.matrixWorldInverse,
  ),
  shadows: shadow.depthTexture,
  mirrorTex: null,
  reflected: new M(),
  eye: camera.position,
  aim: new V(),
  gi: 1,
  torch: 0,
  flash: 0,
  delta: 0,
  hdr: hdr.texture,
  depthMap: hdr.depthTexture,
  worldFromClip: new M(),
  old: null,
  exposure: null,
  night: 0,
  wet: 0,
  hurt: 0,
  nv: 0,
  reflecting: 0,
  clock: 0,
}))
  U[k] = { value };
export { U };
function pass(frag) {
  let m = new T.ShaderMaterial({
    uniforms: U,
    depthTest: false,
    depthWrite: false,
    vertexShader:
      "varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: "varying vec2 uv0;\n" + frag,
  });
  let quad = new T.Mesh(new T.PlaneGeometry(2, 2), m);
  quad.frustumCulled = false;
  return quad;
}
const fog = pass(
  common +
    `
uniform mat4 worldFromClip;uniform sampler2D hdr,depthMap;
vec3 world(vec2 uv){vec4 p=worldFromClip*vec4(uv*2.-1.,texture2D(depthMap,uv).r*2.-1.,1.);return p.xyz/p.w;}
void main(){
vec3 p=world(uv0),d=p-eye,dir=normalize(d),c=texture2D(hdr,uv0).rgb;
float len=min(length(d),56.),stepSize=len/18.;
vec3 nn=normalize(cross(dFdx(p),dFdy(p))+vec3(.000000001));
float occ=0.;
for(int i=0;i<10;i++){
float ang=float(i)*2.399;
vec2 off=vec2(cos(ang),sin(ang))*(.012+float(i)*.019)/max(len,.85);
vec3 q=world(uv0+off)-p;float r=length(q);
occ+=max(0.,dot(q,nn)/max(r,.0001)-.13)*(1.-smoothstep(.0,.85,r));}
c*=max(.34,1.-occ*.21);
float offset=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
float energy=0.;
for(int i=0;i<18;i++){vec3 q=eye+dir*(float(i)+offset)*stepSize;energy+=visibility(q);}
float phase=.14+pow(max(dot(dir,sun),0.),4.)*1.16;
c*=exp(-len*.012);
c+=vec3(.045,.065,.09)*(1.-exp(-len*.012));
c+=vec3(1.,.72,.44)*phase*energy*stepSize*.012*(1.-night)*smoothstep(-2.,0.,eye.y);
if(torch>.5 && dot(dir,aim)>.78){
vec3 center=world(vec2(.5));vec3 diff=center-p;
vec3 normal=nn;
float dist=length(center-eye);
vec3 power=min(vec3(2.),textureLod(hdr,vec2(.5),3.).rgb);
c+=power*max(.0,dot(normal,normalize(diff+vec3(.00001))))*.089/(1.+dot(diff,diff))*(1.-smoothstep(6.,13.,dist));
c+=spot(dir)*vec3(.032,.029,.026)*(1.-exp(-len*.53))*(.92+offset*.16);}
gl_FragColor=vec4(c,1.);}`,
);
const adapt = pass(`uniform sampler2D hdr,old;uniform float delta;
void main(){
float avg=0.;
for(int y=0;y<5;y++)for(int x=0;x<7;x++){
vec2 u=(vec2(x,y)+.5)/vec2(7.,5.);avg+=log(.018+dot(textureLod(hdr,u,5.).rgb,vec3(.2126,.7152,.0722)));}
float last=texture2D(old,vec2(.5)).r,goal=clamp(  .191/exp(avg/35.),.21,2.85);
gl_FragColor=vec4(last<.01?goal:mix(last,goal,1.-exp(-delta*(goal<last?5.8:1.15))),0.,0.,1.);}`);
// Both the scene resolve and the foreground are multisampled. The compositor
// receives linear HDR; the final SMAA search operates on display values.
hdr.samples = 4;
mirror.samples = 4;
const targetHDR = new T.WebGLRenderTarget(1, 1, {
  type: T.HalfFloatType,
  samples: 4,
});
const composer = new EffectComposer(renderer, targetHDR);
const body = new RenderPass(fog, camera),
  weaponPass = new RenderPass(hands, lens);
weaponPass.clear = false;
weaponPass.clearDepth = true;
const bloom = new UnrealBloomPass(new T.Vector2(1, 1), 0.26, 0.78, 0.95);
const grade = new ShaderPass(
  new T.ShaderMaterial({
    uniforms: { ...U, tDiffuse: { value: null } },
    vertexShader: fog.material.vertexShader,
    fragmentShader: `
varying vec2 uv0;uniform sampler2D tDiffuse,exposure;uniform float clock,nv,hurt,wet;
float hash(vec2 p){return fract(sin(dot(p,vec2(71.1,95.3)))*1452.36);}
void main(){
vec2 d=uv0-.5;float l=dot(d,d);
vec2 p=uv0*vec2(32.,18.);p.y+=clock*(.21+hash(vec2(floor(p.x),0.))*.54);
vec3 c=texture2D(tDiffuse,uv0).rgb;
c*=texture2D(exposure,vec2(.5)).r*(1.-.73*l);c.r+=hurt*l*.53;
if(nv>.5){float y=dot(c,vec3(.3,.6,.1));c=vec3(.19,1.,.34)*(y*5.+.035+.012*hash(gl_FragCoord.xy+clock)+.005*sin(gl_FragCoord.y*2.7))*(1.-smoothstep(.38,.64,length(d)));}
c=c/(1.+c*.251);
gl_FragColor=vec4(c,1.);}`,
  }),
);
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
const smaa = new SMAAPass(1, 1);
for (let pass of [body, weaponPass, bloom, grade, new OutputPass(), smaa])
  composer.addPass(pass);
export function useHero(enabled, show = true) {
  weaponPass.enabled = show;
  weaponPass.scene = enabled ? hands : view;
  weaponPass.camera = enabled ? lens : eye;
}
export async function setup() {
  await level(scene, U, renderer);
  scene.overrideMaterial = new T.MeshBasicMaterial({ side: T.DoubleSide });
  renderer.setRenderTarget(shadow);
  // Include static GLB silhouettes in the same fixed-sun depth atlas as the hall.
  const cover = legacy.children.filter((o) => o.userData.staticCover);
  scene.add(...cover);
  renderer.render(scene, light);
  legacy.add(...cover);
  scene.overrideMaterial = null;
  U.shadows.value = shadow.depthTexture;
  let sky = new T.Mesh(
    new T.SphereGeometry(230, 24, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: U,
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}",
      fragmentShader: `varying vec3 v;uniform vec3 sun;uniform float night;void main(){vec3 d=normalize(v);float a=max(dot(d,sun),0.);vec3 c=mix(vec3(2.6,2.42,2.06),vec3(.44,.82,1.4),smoothstep(.0,.75,d.y));gl_FragColor=vec4((c+vec3(1.,.67,.31)*(pow(a,9.)*2.+pow(a,660.)*9.))*mix(vec3(1.),vec3(.009,.021,.046),night),1.);}`,
    }),
  );
  scene.add(sky);
  scene.add(legacy);
  resize();
}
const lastShadow = new V(1e5, 1e5, 1e5),
  lastMirror = lastShadow.clone(),
  lastFacing = new T.Quaternion();
let shadowAge = 1,
  mirrorAge = 1,
  lastFov = 0,
  quality = true;
export function resize(high = true) {
  quality = high;
  shadowAge = mirrorAge = 1;
  const maxRatio = window.matchMedia("(pointer: coarse)").matches
    ? high
      ? 1.25
      : 1
    : 2;
  const ratio = Math.min(window.devicePixelRatio, maxRatio);
  renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight, true);
  composer.setPixelRatio(ratio);
  composer.setSize(innerWidth, innerHeight);
  let w = renderer.domElement.width,
    h = renderer.domElement.height;
  for (let c of [camera, lens, eye]) {
    c.aspect = w / h;
    c.updateProjectionMatrix();
  }
  hdr.setSize(
    Math.ceil(w * (high ? 1 : 0.78)),
    Math.ceil(h * (high ? 1 : 0.78)),
  );
  mirror.setSize(
    Math.ceil(w * (high ? 0.65 : 0.42)),
    Math.ceil(h * (high ? 0.65 : 0.42)),
  );
  bloom.enabled = high;
}
const waterPlane = new T.Plane(new V(0, 1, 0), -0.018);
export function draw(dt) {
  U.delta.value = dt;
  U.clock.value += dt;
  camera.updateMatrixWorld();
  camera.getWorldDirection(U.aim.value);
  U.worldFromClip.value.multiplyMatrices(
    camera.matrixWorld,
    camera.projectionMatrixInverse,
  );
  shadowAge += dt;
  mirrorAge += dt;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = false;
  const refreshMirror =
    camera.position.y > 0 &&
    (mirrorAge > 0.12 ||
      camera.position.distanceToSquared(lastMirror) > 0.0001 ||
      Math.abs(camera.quaternion.dot(lastFacing)) < 0.9999998 ||
      Math.abs(camera.fov - lastFov) > 0.05);
  if (refreshMirror) {
    lastMirror.copy(camera.position);
    lastFacing.copy(camera.quaternion);
    lastFov = camera.fov;
    mirrorAge = 0;
    reflect.copy(camera);
    reflect.position.y *= -1;
    let axis = new V(0, 1, 0);
    reflect.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(axis);
    reflect.lookAt(
      reflect.position.clone().add(U.aim.value.clone().reflect(axis)),
    );
    reflect.updateMatrixWorld();
    U.reflected.value.multiplyMatrices(
      reflect.projectionMatrix,
      reflect.matrixWorldInverse,
    );
  }
  function render(t, s, c = camera) {
    renderer.setRenderTarget(t);
    renderer.render(s, c);
  }
  U.mirrorTex.value = null;
  U.reflecting.value = 1;
  if (refreshMirror) {
    legacy.visible =
      Math.abs(camera.position.x) > 11.8 ||
      camera.position.z > 17.9 ||
      camera.position.z < -36;
    reflect.layers.set(0);
    renderer.clippingPlanes = [waterPlane];
    render(mirror, scene, reflect);
    renderer.clippingPlanes = [];
    legacy.visible = true;
  }
  U.reflecting.value = 0;
  U.mirrorTex.value = mirror.texture;
  if (
    shadowAge >= (quality ? 1 / 18 : 1 / 10) ||
    camera.position.distanceToSquared(lastShadow) > 1
  ) {
    shadowAge = 0;
    lastShadow.copy(camera.position);
    renderer.shadowMap.needsUpdate = true;
  }
  render(hdr, scene);
  U.old.value = prev.texture;
  render(meter, adapt);
  U.exposure.value = meter.texture;
  [prev, meter] = [meter, prev];
  renderer.setRenderTarget(null);
  composer.render(dt);
}
