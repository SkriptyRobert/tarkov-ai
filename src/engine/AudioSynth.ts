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
function play(key: string, layers: Layer[], position?: Vector3) {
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
  if (position) {
    const local = position
      .clone()
      .sub(camera.position)
      .applyQuaternion(camera.quaternion.clone().invert());
    const pan = ctx.createStereoPanner(),
      gain = ctx.createGain();
    gain.gain.value = 0.78 / (1 + 0.075 * distance);
    pan.pan.value = local.x / Math.max(1, distance);
    source.connect(gain).connect(pan).connect(master);
    source.onended = () => {
      playing.delete(source);
      source.disconnect();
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
  const v = quiet ? 0.09 : 0.43;
  const layers: Layer[] = [
    [arsenal[i].tone, v, 0.27],
    [quiet ? -600 : -4100, v, 0.2],
    [3850, 0.025, 0.1, 0.29],
  ];
  if (inside)
    layers.push([-2400, v * 0.36, 0.36, 0.038], [-1350, v * 0.23, 0.43, 0.079]);
  else layers.push([-850, v * 0.4, 0.66, 0.115]);
  play("shot/" + i + "/" + quiet + "/" + inside, layers, position);
}
const cues: Record<string, Layer[]> = {
  blast: [
    [88, 0.6, 1.3],
    [-1630, 0.7, 1.6],
    [3100, 0.04, 3],
  ],
  step: [
    [-850, 0.12, 0.19],
    [116, 0.065, 0.13],
  ],
  metal: [
    [500, 0.045, 0.2],
    [-2700, 0.11, 0.14],
  ],
  dirt: [[-410, 0.21, 0.23]],
  road: [[-2100, 0.1, 0.17]],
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
};
export function cue(n: string) {
  if (!ctx) return;
  const now = ctx.currentTime;
  if (now - (lastCue.get(n) ?? -1) < (n === "radio" ? 0.55 : 0.04)) return;
  lastCue.set(n, now);
  play(n, cues[n] ?? cues.click);
}
export function audioStats() {
  return { voices: playing.size, samples: cache.size, limit };
}
