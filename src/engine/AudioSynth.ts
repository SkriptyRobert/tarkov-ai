import { arsenal } from "../gameplay/Arsenal";
import { prefs } from "../ui/Settings";
import { camera } from "./Renderer";
import type { Vector3 } from "three";

let ctx: AudioContext,
  master: GainNode,
  rain: GainNode,
  hum: GainNode,
  hiss: GainNode;
const cache = new Map<string, AudioBuffer>();
const playing = new Set<AudioBufferSourceNode>();
const lastCue = new Map<string, number>();
const gainTargets = new WeakMap<GainNode, number>();
const limit = 18;
function fade(node: GainNode, value: number, tau = 0.12) {
  if (Math.abs((gainTargets.get(node) ?? -1) - value) < 0.0008) return;
  gainTargets.set(node, value);
  node.gain.setTargetAtTime(value, ctx.currentTime, tau);
}
// Bake layers into one mono sample on first use. Negative frequency selects filtered noise.
type Layer = [
  frequency: number,
  amplitude: number,
  duration: number,
  delay?: number,
];
function sample(key: string, layers: Layer[], loop = false) {
  const old = cache.get(key);
  if (old) return old;
  const sr = ctx.sampleRate;
  const length = Math.ceil(
    sr * Math.max(...layers.map((l) => l[2] + (l[3] ?? 0))),
  );
  const buffer = ctx.createBuffer(1, length, sr),
    out = buffer.getChannelData(0);
  for (const [hz, amp, duration, delay = 0] of layers) {
    const count = Math.floor(duration * sr),
      start = Math.floor(delay * sr),
      alpha = 1 - Math.exp((-Math.abs(hz) * Math.PI * 2) / sr);
    let phase = 0,
      filtered = 0,
      env = 1;
    const decay = loop ? 1 : Math.exp(-7 / count);
    for (let i = 0; i < count; i++) {
      const shape = loop ? 1 : Math.min(1, i / (0.0014 * sr)) * env;
      if (hz < 0) filtered += alpha * (Math.random() * 2 - 1 - filtered);
      else
        phase += (2 * Math.PI * hz * (loop ? 1 : 1 - (0.56 * i) / count)) / sr;
      out[start + i] += amp * shape * (hz < 0 ? filtered : Math.sin(phase));
      env *= decay;
    }
  }
  cache.set(key, buffer);
  return buffer;
}
function bed(key: string, hz: number) {
  const gain = ctx.createGain(),
    source = ctx.createBufferSource();
  gain.gain.value = 0;
  gain.connect(master);
  source.buffer = sample(key, [[hz, 1, 3]], true);
  source.loop = true;
  source.connect(gain);
  source.start();
  return gain;
}
export function audio() {
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: "interactive" });
    master = ctx.createGain();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -12;
    compressor.knee.value = 9;
    compressor.ratio.value = 5;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.15;
    master.connect(compressor).connect(ctx.destination);
    rain = bed("rain", -2300);
    hum = bed("hum", 54);
    hiss = bed("hiss", -6200);
    window.addEventListener("sever-volume", () =>
      fade(master, prefs.volume / 100, 0.025),
    );
  }
  fade(master, prefs.volume / 100, 0.025);
  if (ctx.state !== "running") void ctx.resume();
}
export function ambience(
  inside: boolean,
  bunker: boolean,
  flare: boolean,
  machine = 0,
) {
  fade(rain, inside ? 0.013 : 0.065, 0.28);
  fade(hum, bunker ? 0.068 : machine * 0.094, 0.24);
  fade(hiss, flare ? 0.04 : 0);
}
export function mute() {
  if (!ctx) return;
  for (const source of playing) {
    source.stop();
    source.disconnect();
  }
  playing.clear();
  lastCue.clear();
  void ctx.suspend();
}
function play(
  key: string,
  layers: Layer[],
  position?: Vector3,
  level = 1,
  balance = 0,
) {
  if (!ctx || !prefs.volume) return;
  const distance = position?.distanceTo(camera.position) ?? 0;
  if (distance > 64 || (position && playing.size >= limit - 4)) return;
  if (playing.size >= limit) {
    const oldest = playing.values().next().value!;
    oldest.stop();
    playing.delete(oldest);
  }
  const source = ctx.createBufferSource();
  source.buffer = sample(key, layers);
  source.playbackRate.value = 0.965 + Math.random() * 0.07;
  if (position || balance) {
    const local = position
      ?.clone()
      .sub(camera.position)
      .applyQuaternion(camera.quaternion.clone().invert());
    const pan = ctx.createStereoPanner(),
      gain = ctx.createGain();
    gain.gain.value = position ? 0.78 / (1 + 0.075 * distance) : level;
    pan.pan.value = local ? local.x / Math.max(1, distance) : balance;
    // Distant effects lose top end without allocating extra source voices.
    const filter = distance > 9 ? ctx.createBiquadFilter() : null;
    if (filter) {
      filter.type = "lowpass";
      filter.frequency.value = 13000 / (1 + distance * 0.115);
      filter.Q.value = -3;
      source.connect(filter).connect(gain);
    } else source.connect(gain);
    gain.connect(pan).connect(master);
    source.onended = () => {
      playing.delete(source);
      source.disconnect();
      filter?.disconnect();
      gain.disconnect();
      pan.disconnect();
    };
  } else {
    source.connect(master);
    source.onended = () => {
      playing.delete(source);
      source.disconnect();
    };
  }
  playing.add(source);
  source.start();
}
export function shot(
  i: number,
  quiet: boolean,
  inside: boolean,
  position?: Vector3,
) {
  if (!ctx || !prefs.volume) return;
  const tone = arsenal[i].tone;
  const v = quiet ? 0.115 : 0.46;
  const variant = Math.floor(Math.random() * 3);
  const key =
    "report/" + i + "/" + Number(quiet) + "/" + Number(inside) + "/" + variant;
  if (cache.has(key)) return play(key, [], position);
  const layers: Layer[] = [
    [quiet ? -2200 : -9600, v * 1.14, 0.043],
    [-3100, v * 0.83, 0.147, 0.002],
    [-720, v * 1.56, 0.32, 0.006],
    [tone * 0.69, v * 0.44, 0.153, 0.004],
    [83 + tone * 0.09, v * 0.33, 0.235, 0.011],
    [-5600, 0.071, 0.044, 0.058 + variant * 0.006],
    [-2900, 0.06, 0.065, 0.092],
  ];
  if (inside)
    layers.push(
      [-4800, v * 0.44, 0.16, 0.026],
      [-2450, v * 0.5, 0.27, 0.055],
      [-1700, v * 0.42, 0.43, 0.089],
      [-670, v * 0.55, 0.72, 0.127],
    );
  else
    layers.push([-1250, v * 0.29, 0.34, 0.103], [-640, v * 0.36, 0.59, 0.169]);
  play(key, layers, position);
}
const textures = {
  step: [
    [-3200, 0.103, 0.08],
    [-1150, 0.085, 0.134, 0.061],
  ],
  metal: [
    [-4800, 0.14, 0.08],
    [431, 0.048, 0.22],
    [738, 0.026, 0.13, 0.013],
    [-2300, 0.085, 0.1, 0.07],
  ],
  dirt: [
    [-450, 0.22, 0.24],
    [-1750, 0.075, 0.15, 0.067],
  ],
  gravel: [
    [-1800, 0.13, 0.19],
    [-5200, 0.062, 0.109, 0.04],
  ],
  road: [
    [-2400, 0.109, 0.13],
    [-5900, 0.068, 0.117, 0.069],
    [-730, 0.14, 0.18, 0.045],
  ],
} satisfies Record<string, Layer[]>;
export function footstep(
  surface: keyof typeof textures,
  level: number,
  stride: number,
  inside: boolean,
) {
  if (!ctx || !prefs.volume) return;
  const variant = stride % 4;
  const key = "foot/" + surface + "/" + variant + "/" + Number(inside);
  const balance = stride % 2 ? 0.115 : -0.115;
  if (cache.has(key)) return play(key, [], undefined, level, balance);
  const layers: Layer[] = [
    [106 + variant * 6, 0.073, 0.15],
    [-670, 0.19, 0.137],
    [-990, 0.115, 0.12, 0.053 + variant * 0.005],
    [-3700, 0.035, 0.15, 0.113],
    ...textures[surface],
  ];
  if (inside) layers.push([-1370, 0.052, 0.29, 0.041]);
  if (surface === "gravel" || surface === "dirt" || surface === "road") {
    const n = surface === "gravel" ? 13 : 6;
    for (let j = 0; j < n; j++)
      layers.push([
        -1400 - Math.random() * 5400,
        0.036 + Math.random() * 0.038,
        0.016 + Math.random() * 0.028,
        0.012 + Math.random() * 0.122,
      ]);
  }
  play(key, layers, undefined, level, balance);
}
const cues: Record<string, Layer[]> = {
  blast: [
    [88, 0.6, 1.3],
    [-1630, 0.7, 1.6],
    [3100, 0.04, 3],
  ],
  breath: [[-580, 0.16, 0.84]],
  pulse: [[94, 0.19, 0.27]],
  radio: [
    [-1200, 0.12, 0.43],
    [485, 0.023, 0.1],
    [557, 0.023, 0.1, 0.1],
    [385, 0.023, 0.1, 0.2],
    [506, 0.023, 0.1, 0.3],
  ],
  click: [
    [-4200, 0.13, 0.09],
    [1170, 0.03, 0.054],
  ],
  hit: [
    [-1800, 0.14, 0.055],
    [145, 0.13, 0.06],
  ],
  kill: [
    [108, 0.22, 0.14],
    [-2600, 0.16, 0.075],
  ],
  alarm: [
    [440, 0.09, 0.24],
    [585, 0.08, 0.24, 0.24],
    [440, 0.08, 0.28, 0.48],
  ],
};
export function cue(n: string) {
  if (!ctx) return;
  const now = ctx.currentTime;
  if (
    now - (lastCue.get(n) ?? -1) <
    (n === "alarm" ? 1.0 : n === "radio" ? 0.55 : 0.04)
  )
    return;
  lastCue.set(n, now);
  play(n, cues[n] ?? cues.click);
}
export function audioStats() {
  return { voices: playing.size, samples: cache.size, limit };
}
