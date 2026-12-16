import { loadAssets, dress, cullDetails } from "../src/world/AssetManager.ts";
import * as T from "three";
import { scene as district, renderer } from "../src/engine/Renderer.ts";
import { weather, lighting, lamp, sky } from "../src/engine/LightingWeather.ts";
import { build, animateMap, exits } from "../src/world/MapBuilder.ts";
import {
  foundryOffice,
  unlock,
  animateOffice,
} from "../src/world/Interactables.ts";
import { useFoundry, solid, indoor } from "../src/world/CollisionSystem.ts";
import { boxes } from "./level.mjs";
import { camera, setup, U, draw, scene, resize, useHero } from "./render.mjs";
import { animate, shoot } from "./hero.mjs";
export async function initialize() {
  await loadAssets();
  camera.layers.enable(1);
  useFoundry();
  build(true);
  foundryOffice();
  dress();
  for (let { lo, hi, collide, m } of boxes) {
    if (!collide || m === 7) continue;
    let center = lo.map((a, i) => (a + hi[i]) / 2),
      extent = lo.map((a, i) => hi[i] - a);
    solid(...center, ...extent);
  }
  await setup();
  sky.visible = false;
  district.traverse((o) => {
    let m = o.material;
    if (!m) return;
    if (o.userData.surface === "road") {
      o.layers.set(1);
      const base = m.onBeforeCompile;
      m.onBeforeCompile = (s, r) => {
        base(s, r);
        s.uniforms.planar = U.mirrorTex;
        s.uniforms.mirrorVP = U.reflected;
        s.uniforms.rainNoise = U.noiseMap;
        s.vertexShader =
          "varying vec3 roadWorld;\n" +
          s.vertexShader.replace(
            "#include <project_vertex>",
            "#include <project_vertex>\nroadWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;",
          );
        s.fragmentShader =
          "varying vec3 roadWorld;uniform sampler2D planar,rainNoise;uniform mat4 mirrorVP;\n" +
          s.fragmentShader
            .replace(
              "#include <map_fragment>",
              `
#include <map_fragment>
vec2 roadCoord=roadWorld.xz;
vec3 patina=texture2D(rainNoise,roadCoord*.053).rgb;
float axis=abs(roadCoord.x);
float axial=1.-smoothstep(7.92,8.,axis);
float grind=texture2D(map,vMapUv*2.7).g;
float wear=smoothstep(.011,.09,grind+.092*(patina.g-.5));
float wheelPath=abs(abs(axis-3.42+.19*(patina.r-.5))-1.);
float rubber=(1.-smoothstep(.085,.42,wheelPath))*axial;
float center=(1.-smoothstep(.057,.104,axis))*step(3.,mod(roadCoord.y,6.));
float edge=(1.-smoothstep(.045,.095,abs(axis-7.03)))*step(11.,abs(roadCoord.y-49.));
float paint=(center+edge)*axial*wear;
diffuseColor.rgb*=.79+.44*patina.r-.31*rubber;
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.39,.34,.23),vec3(.49,.32,.078),center),paint*.72);
`,
            )
            .replace(
              "#include <opaque_fragment>",
              `
vec3 dir=normalize(cameraPosition-roadWorld);
vec4 st=mirrorVP*vec4(roadWorld,1.);
vec3 rip=texture2D(rainNoise,roadWorld.xz*.19).rgb;
float puddle=(1.-.78*paint)*smoothstep(.35,.64,texture2D(rainNoise,roadWorld.xz*.055).r+.13*(rip.r-.5));
vec3 reflectedRoad=textureLod(planar,clamp(st.xy/st.w*.5+.5+(rip.rg-.5)*.011,.002,.998),1.85).rgb;
float grazing=.021+.979*pow(1.-clamp(dir.y,0.,1.),5.);
outgoingLight=mix(outgoingLight,reflectedRoad*vec3(.69,.66,.59)/(1.+reflectedRoad*.25),grazing*puddle*.74);
#include <opaque_fragment>`,
            );
      };
    }

    for (let texture of [m.map, m.normalMap, m.metalnessMap, m.roughnessMap]) {
      if (!texture) continue;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      texture.generateMipmaps = true;
      texture.minFilter = T.LinearMipmapLinearFilter;
      texture.needsUpdate = true;
    }
  });
}
export function conditions(night, high) {
  weather(night, high);
  scene.environment = district.environment;
  U.night.value = +night;
  resize(high);
}
export function surroundings(dt, p) {
  animateOffice(dt);
  lamp.visible = !!U.torch.value;
  cullDetails(p);
  lighting(dt, indoor(p));
  scene.environmentIntensity = district.environmentIntensity;
}
export function raidFrame(dt, p, gun, player, state, activeLamp, healing) {
  const hero = gun.id === 3;
  useHero(hero, gun.id !== 5 || gun.ads < 0.86);
  U.torch.value = +activeLamp;
  for (let k of ["wet", "hurt", "nv"]) U[k].value = state[k].value;
  if (hero)
    animate(
      dt,
      gun.ads,
      player.bob,
      gun.sway,
      player.lean,
      healing ? 0.48 : gun.reload / 1.65,
      indoor(p),
    );
  else U.flash.value = gun.kick;
  surroundings(dt, p);
  draw(dt);
}
export { resize, shoot, U };
