import * as T from "three";
export const time = { value: 0 };
export function beam(
  parent: T.Object3D,
  start: T.Vector3,
  end: T.Vector3,
  r: number,
  color: number,
  power = 0.18,
) {
  let d = end.clone().sub(start),
    g = new T.CylinderGeometry(0.08, r, d.length(), 24, 1, true);
  let a = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: {
        time,
        tint: { value: new T.Color(color) },
        power: { value: power },
      },
      vertexShader: `varying vec3 p,n;varying float v;void main(){p=(modelViewMatrix*vec4(position,1.)).xyz;n=normalMatrix*normal;v=uv.y;gl_Position=projectionMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float time,power;uniform vec3 tint;varying vec3 p,n;varying float v;void main(){float a=abs(dot(normalize(n),normalize(p)));float grain=fract(sin(dot(floor(gl_FragCoord.xy+time*11.),vec2(12.9,37.1)))*425.3);gl_FragColor=vec4(tint,power*a*v*(.85+.3*grain)*smoothstep(.1,.8,length(p)));}`,
    }),
  );
  a.position.lerpVectors(start, end, 0.5);
  a.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), d.normalize());
  parent.add(a);
  return a;
}
