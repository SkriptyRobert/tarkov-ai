import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
// Reusable first-person art. The translucent layer stays in the foreground pass.
const graphite = new T.MeshStandardMaterial({
    color: 0x282e33,
    metalness: 0.58,
    roughness: 0.48,
  }),
  rim = new T.MeshStandardMaterial({
    color: 0x555d5e,
    metalness: 0.72,
    roughness: 0.36,
  }),
  grip = new T.MeshStandardMaterial({
    color: 0x181b1c,
    metalness: 0.13,
    roughness: 0.72,
  }),
  ivory = new T.MeshBasicMaterial({ color: 0xe9e2bf });
const lensGeo = new T.CircleGeometry(1, 80);
const glass = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader: `varying vec2 q;
 void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 q;
 void main(){
 float r=length(q);
 float glint=smoothstep(.35,1.2,q.y-q.x*.53);
 float edge=smoothstep(.67,1.,r);
 vec3 tint=mix(vec3(.029,.086,.091),vec3(.31,.52,.56),glint);
 gl_FragColor=vec4(tint,.042+glint*.13+edge*.21);
 }`,
});
const light = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader: glass.vertexShader,
  fragmentShader: `varying vec2 q;
 void main(){float r=length(q);float w=max(.014,fwidth(r)*.59);
 float core=1.-smoothstep(.19-w,.19+w,r);
 float halo=exp(-r*r*5.)*.46;
 gl_FragColor=vec4(vec3(5.2,.045,.009),min(1.,core+halo));}`,
});
export function pane(parent: T.Object3D, y: number, z: number, r: number) {
  const pane = new T.Mesh(lensGeo, glass);
  pane.position.set(0, y, z);
  pane.scale.setScalar(r);
  pane.renderOrder = 2;
  const dot = new T.Mesh(lensGeo, light);
  dot.position.set(0, y, z + 0.001);
  dot.scale.setScalar(0.0055);
  dot.renderOrder = 3;
  parent.add(pane, dot);
  return dot;
}
function accent(
  g: T.Group,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  m: T.Material = graphite,
) {
  const a = new T.Mesh(
    new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.22),
    m,
  );
  a.position.set(x, y, z);
  g.add(a);
  return a;
}
function buildGlass(long: boolean) {
  const g = new T.Group();
  const profile = long
    ? [
        [0.044, 0],
        [0.045, 0.007],
        [0.052, 0.007],
        [0.056, 0.002],
        [0.056, -0.016],
        [0.053, -0.02],
        [0.052, -0.066],
        [0.045, -0.1],
        [0.044, 0],
      ]
    : [
        [0.044, 0],
        [0.045, 0.003],
        [0.049, 0.003],
        [0.052, 0],
        [0.052, -0.017],
        [0.049, -0.023],
        [0.045, -0.023],
        [0.044, -0.02],
        [0.044, 0],
      ];
  const shell = new T.Mesh(
    new T.LatheGeometry(
      profile.map(([r, d]) => new T.Vector2(r, d)),
      96,
    ),
    graphite,
  );
  shell.rotation.x = Math.PI / 2;
  g.add(shell);
  for (const depth of [0, -0.018]) {
    const edge = new T.Mesh(
      new T.TorusGeometry(long ? 0.054 : 0.05, 0.00085, 8, 96),
      rim,
    );
    edge.position.z = depth;
    g.add(edge);
  }
  accent(g, 0, -0.056, -0.022, 0.074, 0.032, 0.093, grip);
  for (const s of [-1, 1]) {
    accent(g, s * 0.035, -0.035, -0.021, 0.014, 0.046, 0.048).rotation.z =
      -s * 0.51;
    const knob = new T.Mesh(
      new T.CylinderGeometry(0.013, 0.013, 0.016, 40),
      grip,
    );
    knob.rotation.z = Math.PI / 2;
    knob.position.set(s * 0.055, 0, -0.014);
    g.add(knob);
    accent(g, s * 0.055, 0.002, -0.0005, 0.006, 0.0016, 0.001, ivory);
  }
  const dot = pane(g, 0, -0.011, 0.044);
  g.position.z = -0.298;
  return { g, dot };
}
function buildOpen(short: boolean) {
  const g = new T.Group();
  const contour = new T.Shape();
  const pts = [
    [-0.034, -0.051],
    [-0.034, -0.019],
    [-0.027, -0.004],
    [-0.019, 0.002],
    [-0.013, 0.002],
    [-0.011, -0.01],
    [-0.008, -0.014],
    [0.008, -0.014],
    [0.011, -0.01],
    [0.013, 0.002],
    [0.019, 0.002],
    [0.027, -0.004],
    [0.034, -0.019],
    [0.034, -0.051],
  ];
  pts.forEach(([x, y], i) => (i ? contour.lineTo(x, y) : contour.moveTo(x, y)));
  contour.closePath();
  const shape = new T.ExtrudeGeometry(contour, {
    depth: 0.021,
    bevelSegments: 3,
    bevelSize: 0.0012,
    bevelThickness: 0.001,
    steps: 1,
  });
  const rear = new T.Mesh(shape, graphite);
  rear.position.z = short ? -0.49 : -0.323;
  g.add(rear);
  for (const s of [-1, 1]) {
    const marker = new T.Mesh(new T.CircleGeometry(0.0019, 20), ivory);
    marker.position.set(s * 0.018, -0.003, rear.position.z + 0.0224);
    g.add(marker);
  }
  accent(g, 0, -0.044, rear.position.z, 0.078, 0.024, 0.062, grip);
  for (let j = 0; j < 4; j++)
    accent(
      g,
      0,
      -0.022 - j * 0.004,
      rear.position.z + 0.022,
      0.049,
      0.0015,
      0.0016,
      grip,
    );
  const front = short ? -0.637 : -0.605;
  accent(g, 0, -0.05, front, 0.04, 0.039, 0.037);
  accent(g, 0, -0.021, front, 0.009, 0.041, 0.019, grip);
  accent(
    g,
    0,
    -0.003,
    front + 0.01,
    0.0045,
    0.005,
    0.0015,
    new T.MeshBasicMaterial({ color: new T.Color(2, 0.22, 0.025) }),
  );
  return g;
}
const optics = buildGlass(false),
  scope = buildGlass(true),
  open = buildOpen(false),
  compact = buildOpen(true);
export function overlayArt(id: number, optic: boolean) {
  optics.g.position.z = id === 0 ? -0.491 : -0.298;
  return optic ? (id === 5 ? scope : optics).g : id === 0 ? compact : open;
}
export function updateArt(ads: number) {
  optics.dot.visible = ads > 0.72;
  scope.dot.visible = false;
}
