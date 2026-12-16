import * as T from "three";
import {
  faces,
  width,
  height,
  palette,
  props,
  sun,
  random,
  signs,
} from "./level.mjs";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export function field() {
  const n = 1024,
    rand = Float32Array.from({ length: n * n }, random),
    data = new Uint8Array(n * n * 4);
  function noise(x, y, k) {
    let i = Math.floor(x),
      j = Math.floor(y),
      a = x - i,
      b = y - j;
    a = a * a * (3 - 2 * a);
    b = b * b * (3 - 2 * b);
    let p = i & k,
      q = j & k,
      r = (i + 1) & k,
      s = (j + 1) & k;
    return (
      (rand[p + n * q] * (1 - a) + rand[r + n * q] * a) * (1 - b) +
      (rand[p + n * s] * (1 - a) + rand[r + n * s] * a) * b
    );
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let i = y * n + x,
        v = 0,
        w = 0;
      for (let d = 256; d >= 1; d /= 2) {
        v += (noise(x / d, y / d, n / d - 1) - 0.5) * Math.pow(d / 256, 0.29);
        w +=
          (noise((x * 8) / d, y / d, n / d - 1) - 0.5) *
          Math.pow(d / 256, 0.36);
      }
      let u = x / 128 + 0.23 * v,
        h = y / 128 + 0.16 * w,
        A = 9,
        B = 9;
      for (let a = Math.floor(u) - 1; a <= Math.floor(u) + 1; a++)
        for (let b = Math.floor(h) - 1; b <= Math.floor(h) + 1; b++) {
          let k = (a & 7) + (b & 7) * 8,
            t = (u - a - rand[k]) ** 2 + (h - b - rand[k + 71]) ** 2;
          if (t < A) {
            B = A;
            A = t;
          } else B = Math.min(t, B);
        }
      data.set(
        [
          Math.min(255, Math.max(0, 128 + 104 * v)),
          Math.max(0, Math.min(255, 128 + 99 * w)),
          rand[i] * 255,
          Math.min(255, (B - A) * 920),
        ],
        i * 4,
      );
    }
  let map = new T.DataTexture(data, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}
export const common = `uniform sampler2D shadows;
uniform mat4 sunMatrix;
uniform vec3 sun,eye,aim;
uniform float torch,flash,night,reflecting;
float visibility(vec3 p){
vec3 st=(sunMatrix*vec4(p,1.)).xyz*.5+.5;
return step(st.z-.00036,texture2D(shadows,st.xy).r);}
float spot(vec3 dir){float c=dot(dir,aim);return torch*(.21*smoothstep(.84,.992,c)+.79*smoothstep(.978,.999,c));}
`;
export async function level(scene, U, renderer) {
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const raw = await fetch("./foundry/light.bin").then((r) => r.arrayBuffer());
  if (raw.byteLength !== width * height * 4) throw Error("Rebake the level");
  const lm = new T.DataTexture(new Uint8Array(raw), width, height);
  lm.minFilter = lm.magFilter = T.LinearFilter;
  lm.needsUpdate = true;
  Object.assign(U, {
    noiseMap: { value: field() },
    lm: { value: lm },
    paint: { value: palette.map((c) => new T.Color("#" + c)) },
  });
  U.noiseMap.value.anisotropy = aniso;
  const vertexShader = `
attribute vec3 surface;
varying vec3 P,N,L,local;
void main(){
vec4 p=vec4(position,1.);N=normal;local=position;
#ifdef USE_INSTANCING
p=instanceMatrix*p;
N=normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));
#endif
P=p.xyz;L=surface;gl_Position=projectionMatrix*viewMatrix*p;}`;
  const fragmentShader =
    common +
    `
uniform sampler2D noiseMap,lm,mirrorTex;
uniform mat4 reflected;
uniform vec3 paint[12];
uniform float gi;
varying vec3 P,N,L,local;
vec3 fres(float c,vec3 f){return f+(1.-f)*pow(1.-clamp(c,0.,1.),5.);}
vec3 gloss(vec3 n,vec3 l,vec3 v,float r,vec3 f){
vec3 h=normalize(v+l);float nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,v),.001),k=(r+1.)*(r+1.)*.125,a=r*r*r*r;
float e=nh*nh*(a-1.)+1.;
return fres(dot(v,h),f)*a/(4.*e*e*(nl*(1.-k)+k)*(nv*(1.-k)+k));}
void main(){
if(reflecting>.5 && P.y<.001)discard;int id=int(L.z+.5);vec3 n=normalize(N),v=normalize(cameraPosition-P);
vec2 uv=abs(n.y)>.65?P.xz:(abs(n.x)>.65?P.zy:P.xy);
vec4 a=texture2D(noiseMap,uv*.148),b=texture2D(noiseMap,uv*.65),c=texture2D(noiseMap,uv*2.7);
float fine=b.b-.5,grit=c.r-.5;
vec3 col=paint[id]*(.55+.61*a.r+.32*b.r+fine*.38+grit*.44);
float rough=.76,metal=0.,water=0.,relief=grit*.004+fine*.002;
bool ground=abs(P.y)<.015&&n.y>.95;
if(id==0||id==5){
vec2 line=abs(fract(uv/vec2(3.,1.5)+.002*grit)-.5);
float seam=smoothstep(.495,.5,max(line.x,line.y));
float crack=(1.-smoothstep(.004,.072,a.a))*smoothstep(.35,.68,b.r);
if(id==5)seam=0.;
vec2 scar=fract(uv*1.17)-.5;
float hole=length(scar+vec2(a.r-.5,b.r-.5)*.084);
if(!ground&&P.y<3.6&&a.r>.49&&hole<.065){col*=hole<.021?.039:1.55;relief-=.022*(1.-smoothstep(.0,.065,hole));}
float stain=clamp(.65+a.g*.63+fine*.22,0.,1.);
col*=stain*(1.-.52*seam-.64*crack);
relief+=.007*(a.r-crack-seam);
if(!ground&&abs(n.y)<.2){
float peel=smoothstep(.37,.45,a.g*.47+b.r*.33+c.r*.2);
float stripe=1.-smoothstep(2.16,2.18,P.y+.045*fine);
col=mix(col,col*vec3(.18,.54,.56),stripe*peel);
if(abs(P.y-2.27)<.039)col*=vec3(.59,.26,.12);
col*=.57+.43*smoothstep(0.,1.5,P.y+a.g-.48);}
if(ground){
float wetness=texture2D(noiseMap,P.xz*.087).r*.74+a.r*.22+grit*.013;
water=smoothstep(.39,.55,wetness);
col*=mix(.88,.49,water);
rough=mix(.64,.26,water);
relief*=1.-.94*water;
if(id==0&&abs(abs(P.x)-4.)<.058&&b.r>.31)col=vec3(.42,.215,.041);
if(id==5&&abs(fract(P.z/3.)-.5)<.31&&abs(P.x)<.077&&b.r>.3)col=vec3(.45,.39,.29);
}}
else if(id==4){float grain=texture2D(noiseMap,uv.yx*vec2(.8,.19)).g;col*=.49+grain*.93;relief+=grain*.003;if(fract(uv.y*5.)<.02)col*=.36;}
else if(id==7){float seam=abs(local.y+.036*sin(local.x*8.));
float yarn=sin(uv.x*310.)*sin(uv.y*345.)*(1.-smoothstep(.003,.014,length(fwidth(uv))));
col*= (.49+.37*b.g+.27*grit+.094*yarn)*(.53+.47*smoothstep(.004,.04,seam));
rough=.94;relief+=.0008*yarn-.002*exp(-seam*66.);}
else if(id==10){gl_FragColor=vec4(3.4,2.61,1.43,1.);return;}
else{
float rust=smoothstep(.53,.71,a.r*.42+a.g*.27+b.r*.24+grit*.27);
col=mix(col,vec3(.19,.049,.015)*(.34+b.g),rust);
metal=.61*(1.-rust);rough=.43+.32*rust;
if(id==2){float ridge=sin(uv.x*29.)*(1.-smoothstep(.05,.14,fwidth(uv.x)));col*=.83+.14*ridge;relief+=.012*ridge;}}
vec3 dp=dFdx(P),dq=dFdy(P),r1=cross(dq,n),r2=cross(n,dp);
float det=dot(dp,r1);
n=normalize(n-sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2)/max(abs(det),.0000005));
vec4 light=texture2D(lm,L.xy);light*=light;
vec3 ambient=vec3(.63,.8,1.05)*light.a+gi*light.rgb*3.;
#ifdef USE_INSTANCING
ambient=(abs(P.z)<18.?vec3(.084,.099,.12)+gi*vec3(.092,.055,.032):vec3(.52,.61,.73))*(.48+.42*n.y);
#endif
float shadow=0.;
for(int i=0;i<12;i++){float theta=float(i)*2.4;vec2 off=vec2(cos(theta),sin(theta))*sqrt(float(i)+.5);shadow+=visibility(P+N*.022+vec3(off.x,off.y,off.x)*.015)/12.;}
vec3 f=mix(vec3(.037),col,metal);
vec3 color=col*(ambient+.009)*(1.-metal*.65);
vec3 direct=vec3(10.,6.6,3.8)*shadow*max(0.,dot(n,sun))*(col*(1.-metal)+gloss(n,sun,v,rough,f));
if(ground)direct/=1.+.67*max(max(direct.r,direct.g),direct.b);
color+=direct;
color*=mix(vec3(1.),vec3(.041,.077,.14),night);
if(P.y<-.01&&P.z< -18.){
vec2 q=vec2(7.*round(P.x/7.),P.z< -28.?-33.:-23.);
vec3 bulb=vec3(q.x,-.55,q.y)-P;
color=col*(.028+vec3(1.,.61,.3)*max(0.,dot(n,normalize(bulb)))*6./(1.+dot(bulb,bulb)));}
if(P.z< -12.15 && P.x< -4.25 && P.y>3.85 && P.y<6.94 && P.z> -18.)color+=col*vec3(1.,.71,.41)*.38;
vec3 ray=P-eye;float d=length(ray);vec3 l=-normalize(ray);
color+=(vec3(1.,.94,.83)*spot(-l)*15.+vec3(1.,.39,.11)*flash*44.)/(1.+d*d)*max(0.,dot(l,n))*(col+gloss(n,l,v,max(.22,rough),f));
#ifndef MIRROR
if(water>.01&&reflecting<.5){vec4 mp=reflected*vec4(P,1.);vec2 st=mp.xy/mp.w*.5+.5;
vec2 ripple=n.xz*.038+(b.rg-.5)*.004+(a.rg-.5)*.007;
vec3 refl=textureLod(mirrorTex,clamp(st+ripple,.001,.999),1.25+1.6*(1.-water)+.7*b.r).rgb;
refl*=vec3(.73,.65,.56);refl/=1.+.21*refl;
float F=.021+.979*pow(1.-clamp(dot(n,v),0.,1.),5.);
color=mix(color,refl,water*F*.86);}
#endif
gl_FragColor=vec4(color,1.);}`;
  let mat = new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms: U });
  let pos = [],
    normal = [],
    surface = [];
  for (let f of faces) {
    if (f.m === 7) continue;
    for (let i of f.s > 0 ? [0, 1, 3, 0, 3, 2] : [0, 3, 1, 0, 2, 3]) {
      let x = i % 2,
        y = i >> 1,
        q = f.o.slice(),
        n = [0, 0, 0];
      q[f.u] += x * f.W;
      q[f.v] += y * f.H;
      n[f.a] = f.s;
      pos.push(...q);
      normal.push(...n);
      surface.push(
        (f.x + 0.5 + x * (f.nx - 1)) / width,
        (f.y + 0.5 + y * (f.ny - 1)) / height,
        f.m,
      );
    }
  }
  let geo = new T.BufferGeometry();
  for (let [k, d] of Object.entries({ position: pos, normal, surface }))
    geo.setAttribute(k, new T.Float32BufferAttribute(d, 3));
  scene.add(new T.Mesh(geo, mat));
  // Electrical cabinets, office stationery, monitor face, generator room plumbing
  const p = (x, y, z, w, h, d, m, shape = "box", rx = 0, ry = 0, rz = 0) =>
    props.push({ x, y, z, w, h, d, m, shape, rx, ry, rz });
  for (let j of [-1, 1]) {
    p(-6 + j * 1.04, 4.4, -14.79, 0.44, 0.77, 0.1, 3);
    for (let i = 0; i < 3; i++) {
      p(-6 + j * 1.04, 4.12 + i * 0.26, -14.72, 0.39, 0.2, 0.08, 4);
      p(-6 + j * 1.04, 4.14 + i * 0.26, -14.65, 0.18, 0.04, 0.05, 8);
    }
  }
  p(-6, 4.37, -14.81, 1.58, 0.85, 0.063, 8);
  p(-6, 4.83, -15.4, 2.77, 0.077, 1.28, 4);
  p(-8.51, 5.42, -17.74, 2.37, 1.33, 0.059, 3);
  for (let i = 0; i < 6; i++)
    p(
      -9.37 + (i % 3) * 0.65,
      5.31 + Math.floor(i / 3) * 0.52,
      -17.686,
      0.37,
      0.45,
      0.055,
      0,
      "box",
      0,
      0,
      ((i % 3) - 1) * 0.142,
    );
  p(-6, 5.25, -15.253, 0.71, 0.58, 0.04, 1);
  p(-6, 4.87, -15.03, 0.86, 0.06, 0.27, 3);
  for (let i = 0; i < 5; i++)
    p(
      -6.87,
      4.86 + 0.012 * i,
      -15.42,
      0.51,
      0.012,
      0.39,
      0,
      "box",
      0,
      i * 0.16,
    );
  for (let x of [-7.88, -9.14]) {
    p(x, 4.82, -17.32, 1.15, 1.88, 0.8, 1);
    for (let i = 0; i < 5; i++) {
      p(x, 4.12 + i * 0.36, -16.89, 1.07, 0.31, 0.09, 3);
      p(x, 4.16 + i * 0.36, -16.79, 0.32, 0.052, 0.09, 6);
    }
  }
  for (let i = 0; i < 6; i++)
    p(
      -10.68 + 0.29 * Math.sin(i * 1.047),
      4.6 + 0.29 * Math.cos(i * 1.047),
      -15.803,
      0.049,
      0.049,
      0.094,
      0,
    );
  for (let x of [-5.62, 3.55, 11.31]) {
    for (let j = 0; j < 3; j++) {
      p(x, -1 - j * 0.29, -28, 0.17, 14.4, 0.17, j ? 3 : 9, "cyl", 1.57);
      for (let z = -34; z < -21; z += 2)
        p(x, -1 - j * 0.29, z, 0.22, 0.11, 0.22, 6, "cyl", 1.57);
    }
  }
  for (let x of [-5.7, 4.4, 11.45])
    for (let z of [-32, -25]) p(x, -2.62, z, 0.33, 4.72, 0.33, 3, "cyl");
  for (let z of [-33, -22]) {
    p(0, -0.46, z, 2, 0.09, 0.48, 8);
    p(0, -0.54, z, 1.72, 0.09, 0.25, 10);
  }
  for (let shape of ["box", "rock", "cyl", "shade"]) {
    let g =
      shape === "box"
        ? new T.BoxGeometry()
        : shape === "rock"
          ? new T.DodecahedronGeometry(0.5)
          : shape === "bag"
            ? new RoundedBoxGeometry(1, 1, 1, 6, 0.32)
            : new T.CylinderGeometry(
                shape === "shade" ? 0.15 : 0.5,
                0.5,
                1,
                16,
              );
    if (shape === "bag") {
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i),
          y = pos.getY(i),
          z = pos.getZ(i);
        let crease =
          0.044 * Math.sin(x * 24 + y * 4) * Math.abs(x) +
          0.024 * Math.sin(13 * z + 7 * x);
        pos.setXYZ(
          i,
          x * (1 + 0.09 * Math.sin(z * 6)),
          y * (1 - 0.91 * x * x + crease) -
            0.11 * Math.cos(5 * x) +
            0.021 * Math.sin(z * 11),
          z * (1 + crease - 0.56 * x * x + 0.06 * Math.exp(-42 * Math.abs(y))),
        );
      }
      g.computeVertexNormals();
    }
    let group = props.filter(
        (a) => a.shape === shape && !(a.x <= -9.6 && a.z === -14 && a.y === 4),
      ),
      mesh = new T.InstancedMesh(g, mat, group.length),
      attr = [],
      dummy = new T.Object3D();
    group.forEach(({ x, y, z, w, h, d, m, rx, ry, rz }, i) => {
      if (shape === "bag") {
        rx += 0.16 * (random() - 0.5);
        ry += 0.29 * (random() - 0.5);
        rz += 0.18 * (random() - 0.5);
        w *= 0.94 + 0.16 * random();
        h *= 0.9 + 0.2 * random();
        d *= 0.77 + 0.2 * random();
      }
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.set(rx, ry, rz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      attr.push(0, 0, m);
    });
    g.setAttribute(
      "surface",
      new T.InstancedBufferAttribute(new Float32Array(attr), 3),
    );
    scene.add(mesh);
  }
  for (let { x, y, z, w, h, text, color, angle } of signs) {
    let canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 160;
    let a = canvas.getContext("2d");
    a.fillStyle = color;
    a.textAlign = "center";
    a.font = "900 145px Arial";
    a.fillText(text, 256, 132, 500);
    a.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 2700; i++)
      a.fillRect(random() * 512, random() * 160, random() * 4, random() * 6);
    let t = new T.CanvasTexture(canvas);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = aniso;
    t.minFilter = T.LinearMipmapLinearFilter;
    let m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: t, alphaTest: 0.48, color: 0xaaaaaa }),
    );
    m.position.set(x, y, z);
    m.rotation.y = angle;
    scene.add(m);
  }
}
