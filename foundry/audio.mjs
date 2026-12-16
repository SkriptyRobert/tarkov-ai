let ctx,
  noise,
  room,
  yard,
  inside = true;
export function audio() {
  if (ctx) return ctx.resume();
  ctx = new AudioContext();
  function buffer(n, d, falloff = 0) {
    let a = ctx.createBuffer(n, ctx.sampleRate * d, ctx.sampleRate);
    for (let c = 0; c < n; c++) {
      let data = a.getChannelData(c);
      for (let i = 0; i < data.length; i++)
        data[i] =
          (Math.random() * 2 - 1) * Math.exp((-i / data.length) * falloff);
    }
    return a;
  }
  noise = buffer(1, 2);
  function impulse(d) {
    let a = ctx.createConvolver();
    a.buffer = buffer(2, d, 6);
    a.connect(ctx.destination);
    return a;
  }
  room = impulse(2.28);
  yard = impulse(0.49);
  let src = ctx.createBufferSource(),
    l = ctx.createBiquadFilter(),
    v = ctx.createGain();
  src.buffer = noise;
  src.loop = true;
  l.frequency.value = 310;
  v.gain.value = 0.058;
  src.connect(l).connect(v).connect(ctx.destination);
  src.start();
  ctx.resume();
}
export function listener(c, indoor) {
  inside = indoor;
  if (!ctx) return;
  let a = ctx.listener,
    p = c.position,
    d = c.matrixWorld.elements;
  a.setPosition(p.x, p.y, p.z);
  a.setOrientation(-d[8], -d[9], -d[10], 0, 1, 0);
}
function layer(freq, v, d, delay = 0, pos) {
  if (!ctx) return;
  let a = ctx.createGain(),
    t = ctx.currentTime + delay,
    s;
  if (freq < 0) {
    s = ctx.createBufferSource();
    s.buffer = noise;
    let l = ctx.createBiquadFilter();
    l.frequency.value = -freq;
    s.connect(l).connect(a);
  } else {
    s = ctx.createOscillator();
    s.frequency.setValueAtTime(freq, t);
    s.frequency.exponentialRampToValueAtTime(freq * 0.22, t + d);
    s.connect(a);
  }
  let out = a;
  if (pos) {
    let p = ctx.createPanner();
    p.setPosition(pos.x, pos.y, pos.z);
    p.refDistance = 2;
    p.panningModel = "HRTF";
    out = a.connect(p);
  }
  out.connect(ctx.destination);
  let wet = ctx.createGain();
  wet.gain.value = inside ? 0.54 : 0.17;
  out.connect(wet).connect(inside ? room : yard);
  a.gain.setValueAtTime(v, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.start(t);
  s.stop(t + d);
}
export function report(hit) {
  layer(-7800, 0.54, 0.128);
  layer(167, 0.42, 0.26);
  layer(-830, 0.59, 0.56, 0.012);
  layer(-1800, 0.13, 0.32, 0.115);
  layer(4300, 0.031, 0.17, 0.37);
  if (hit) layer(-3300, 0.4, 0.18, 0.047, hit);
}
export function step(pos) {
  layer(inside ? -1350 : -2450, 0.17, 0.18, 0, pos);
  layer(111, 0.082, 0.14, 0, pos);
}
export function click() {
  layer(-5300, 0.14, 0.08);
}
