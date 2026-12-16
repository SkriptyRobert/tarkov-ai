import * as T from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { SSAOPass } from "three/examples/jsm/postprocessing/SSAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { renderer, scene, camera, eye, view, resize } from "./Renderer";
import { time } from "./VolumetricLights";
const fx = new EffectComposer(renderer),
  ao = new SSAOPass(scene, camera, innerWidth, innerHeight, 8),
  gun = new RenderPass(view, eye);
ao.kernelRadius = 0.55;
ao.minDistance = 0.001;
ao.maxDistance = 0.045;
gun.clear = false;
gun.clearDepth = true;
export const u = {
  tDiffuse: { value: null },
  time,
  wet: { value: 0 },
  nv: { value: 0 },
  hurt: { value: 0 },
  blur: { value: 0 },
};
const finish = new ShaderPass({
  uniforms: u,
  vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `
varying vec2 v;uniform sampler2D tDiffuse;uniform float time,wet,nv,hurt,blur;
float hash(vec2 p){return fract(sin(dot(p,vec2(71.1,95.3)))*1452.36);}
void main(){
vec2 d=v-.5;float l=length(d);vec2 p=v*vec2(31.,16.);p.y+=time*(.21+hash(vec2(floor(p.x),0.))*.54);
vec2 id=floor(p);vec2 a=fract(p)-.5;a.y*=.67;float b=length(a);
float drop=wet*step(.74,hash(id))*(1.-smoothstep(.064,.094,b));
vec2 q=v+a*drop*.17;vec3 c=texture2D(tDiffuse,q).rgb;
if(blur>.01){vec2 o=vec2(.003,.005)*blur*smoothstep(.12,.58,l);c=(c+texture2D(tDiffuse,q+o).rgb+texture2D(tDiffuse,q-o).rgb+texture2D(tDiffuse,q+vec2(-o.x,o.y)).rgb+texture2D(tDiffuse,q+vec2(o.x,-o.y)).rgb)*.2;}
c.r+=hurt*(texture2D(tDiffuse,q+d*.014).r-c.r+l*l*.7);c+=a.y*drop*1.6;
float noise=hash(gl_FragCoord.xy+time)-.5;
if(nv>.5){float y=dot(c,vec3(.3,.6,.1));c=vec3(.32,1.,.51)*(1.-exp(-y*7.)+.08+noise*.11+.022*sin(gl_FragCoord.y*2.7))*(1.-smoothstep(.39,.61,length(d*vec2(1.05,.87))));}
gl_FragColor=vec4(c*(1.-.85*l*l)+noise*.013,1.);}`,
});
finish.uniforms = u;
finish.material.uniforms = u;
for (let pass of [
  new RenderPass(scene, camera),
  ao,
  gun,
  new UnrealBloomPass(new T.Vector2(800, 500), 0.23, 0.35, 1.55),
  finish,
  new OutputPass(),
])
  fx.addPass(pass);
export function quality(high: boolean) {
  ao.enabled = high;
  resize();
  let s = Math.min(1, (high ? 1600 : 1120) / innerWidth);
  fx.setSize(Math.floor(innerWidth * s), Math.floor(innerHeight * s));
}
export function render() {
  fx.render();
}
