// Procedural paper foley for the Web Audio API.
// Every sound is synthesised per gesture from seeded noise — no samples, no oscillators:
// a motion-shaped noise bed is swept through state-variable band-passes (air / sheen / body),
// then layered with fibre crackle grains, a crease-release tick, a card-stock thump and a landing pat.
// All engines share one AudioContext and room bus; each engine keeps its own voice gate, pan and mute.

export type PaperPresetId = 'warm' | 'crisp' | 'soft';

interface PresetSpec {
  /** Active motion time (seconds) at size 0 and 1. */
  durMin: number;
  durMax: number;
  durCurve: number;
  downDur: number;
  /** Extra settle tail after the card stops (seconds). */
  tail: number;
  gain: number;
  downGain: number;
  sizeGainMin: number;
  brightSmall: number;
  brightLarge: number;
  downBright: number;
  /** Skewed motion bell exponents [rise, fall] — peak at rise / (rise + fall). */
  upExp: [number, number];
  downExp: [number, number];
  airHz: number;
  airQ: number;
  airGain: number;
  airExp: number;
  sheenHz: number;
  sheenQ: number;
  sheenGain: number;
  sheenExp: number;
  sheenSweep: number;
  bodyHz: number;
  bodyQ: number;
  bodyGain: number;
  bodyExp: number;
  flutterHz: number;
  flutterDepth: number;
  lumpDepth: number;
  grainMin: number;
  grainMax: number;
  grainGain: number;
  grainTau: number;
  grainHz: [number, number];
  grainQ: [number, number];
  /** [direct, low band-pass, high band-pass] mix for the filtered crackle layer. */
  grainMix: [number, number, number];
  grainLpHz: number;
  clusterShare: number;
  clusterSize: number;
  onsetAmp: number;
  onsetTau: number;
  stopAmp: number;
  stopGrains: number;
  settleMin: number;
  settleMax: number;
  settleGain: number;
  thumpHz: number;
  thumpQ: number;
  thumpGain: number;
  thumpTau: number;
  thumpDown: number;
  landHz: number;
  landGain: number;
  landTau: number;
  pitchSpread: number;
  pitchSizeSt: number;
}

const PRESETS: Record<PaperPresetId, PresetSpec> = {
  warm: {
    durMin: 0.145, durMax: 0.34, durCurve: 0.92, downDur: 1.06, tail: 0.11,
    gain: 0.56, downGain: 0.76, sizeGainMin: 0.68,
    brightSmall: 1.05, brightLarge: 0.85, downBright: 0.94,
    upExp: [0.62, 1.35], downExp: [1.25, 0.62],
    airHz: 560, airQ: 0.78, airGain: 1.0, airExp: 0.9,
    sheenHz: 1350, sheenQ: 0.95, sheenGain: 0.14, sheenExp: 1.5, sheenSweep: 0.5,
    bodyHz: 345, bodyQ: 0.7, bodyGain: 0.66, bodyExp: 0.8,
    flutterHz: 21, flutterDepth: 0.3, lumpDepth: 0.16,
    grainMin: 10, grainMax: 32, grainGain: 0.2, grainTau: 0.00042,
    grainHz: [850, 1750], grainQ: [0.9, 1.2], grainMix: [0.1, 0.7, 0.3], grainLpHz: 3400,
    clusterShare: 0.22, clusterSize: 2.6,
    onsetAmp: 0.2, onsetTau: 0.0022, stopAmp: 0.22, stopGrains: 2,
    settleMin: 2, settleMax: 4, settleGain: 0.18,
    thumpHz: 220, thumpQ: 1.6, thumpGain: 0.26, thumpTau: 0.014, thumpDown: 0.55,
    landHz: 360, landGain: 0.34, landTau: 0.022,
    pitchSpread: 1.2, pitchSizeSt: 1.5,
  },
  crisp: {
    durMin: 0.085, durMax: 0.215, durCurve: 0.9, downDur: 1.05, tail: 0.075,
    gain: 0.5, downGain: 0.72, sizeGainMin: 0.62,
    brightSmall: 1.18, brightLarge: 0.86, downBright: 0.92,
    upExp: [0.5, 1.25], downExp: [1.15, 0.5],
    airHz: 1300, airQ: 0.88, airGain: 0.82, airExp: 0.95,
    sheenHz: 2900, sheenQ: 1.3, sheenGain: 0.32, sheenExp: 1.45, sheenSweep: 0.65,
    bodyHz: 520, bodyQ: 0.85, bodyGain: 0.2, bodyExp: 0.85,
    flutterHz: 28, flutterDepth: 0.22, lumpDepth: 0.14,
    grainMin: 18, grainMax: 58, grainGain: 0.3, grainTau: 0.00032,
    grainHz: [2200, 4200], grainQ: [1.1, 1.4], grainMix: [0.12, 0.8, 0.35], grainLpHz: 8000,
    clusterShare: 0.28, clusterSize: 3.2,
    onsetAmp: 0.42, onsetTau: 0.0011, stopAmp: 0.46, stopGrains: 4,
    settleMin: 2, settleMax: 5, settleGain: 0.2,
    thumpHz: 380, thumpQ: 1.8, thumpGain: 0.1, thumpTau: 0.006, thumpDown: 0.5,
    landHz: 620, landGain: 0.16, landTau: 0.013,
    pitchSpread: 1.6, pitchSizeSt: 1.9,
  },
  soft: {
    durMin: 0.2, durMax: 0.44, durCurve: 0.95, downDur: 1.08, tail: 0.14,
    gain: 0.4, downGain: 0.8, sizeGainMin: 0.7,
    brightSmall: 1.0, brightLarge: 0.85, downBright: 0.95,
    upExp: [0.8, 1.2], downExp: [1.1, 0.7],
    airHz: 470, airQ: 0.72, airGain: 1.05, airExp: 0.85,
    sheenHz: 1000, sheenQ: 0.9, sheenGain: 0.055, sheenExp: 1.6, sheenSweep: 0.45,
    bodyHz: 330, bodyQ: 0.7, bodyGain: 0.4, bodyExp: 0.95,
    flutterHz: 17, flutterDepth: 0.5, lumpDepth: 0.22,
    grainMin: 6, grainMax: 22, grainGain: 0.1, grainTau: 0.00035,
    grainHz: [800, 1500], grainQ: [0.95, 1.1], grainMix: [0.08, 0.55, 0.18], grainLpHz: 3600,
    clusterShare: 0.1, clusterSize: 2.2,
    onsetAmp: 0.07, onsetTau: 0.003, stopAmp: 0.06, stopGrains: 1,
    settleMin: 4, settleMax: 9, settleGain: 0.22,
    thumpHz: 170, thumpQ: 1.4, thumpGain: 0.06, thumpTau: 0.02, thumpDown: 0.4,
    landHz: 300, landGain: 0.1, landTau: 0.03,
    pitchSpread: 1.0, pitchSizeSt: 1.4,
  },
};

const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};

export function hashSeed(...parts: Array<string | number>): number {
  let h = 0x811c9dc5;
  for (const p of parts) {
    const s = String(p);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function noiseGen(seed: number) {
  let s = (seed | 0) || 0x2545f491;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s | 0) / 2147483648;
  };
}

class Biquad {
  private b0: number;
  private b1: number;
  private b2: number;
  private a1: number;
  private a2: number;
  private x1 = 0;
  private x2 = 0;
  private y1 = 0;
  private y2 = 0;

  constructor(type: 'lp' | 'hp' | 'bp', f: number, q: number, sr: number) {
    const w0 = (TAU * clamp(f, 20, sr * 0.45)) / sr;
    const cs = Math.cos(w0);
    const al = Math.sin(w0) / (2 * q);
    const a0 = 1 + al;
    let b0: number;
    let b1: number;
    let b2: number;
    if (type === 'lp') {
      b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0;
    } else if (type === 'hp') {
      b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0;
    } else {
      b0 = al; b1 = 0; b2 = -al;
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0;
    this.a1 = (-2 * cs) / a0; this.a2 = (1 - al) / a0;
  }

  run(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

/** One fibre grain: enveloped noise burst with a two-sample fade-in and exponential decay. */
function addGrain(buf: Float32Array, sr: number, noise: () => number, t: number, amp: number, tau: number) {
  const n = buf.length;
  const i0 = Math.floor(t * sr);
  if (i0 < 0 || i0 + 4 >= n) return;
  const tauS = Math.max(0.00004, tau) * sr;
  const d = Math.exp(-1 / tauS);
  const end = Math.min(n, i0 + Math.ceil(tauS * 5.5) + 4);
  let e = amp;
  for (let i = i0, j = 0; i < end; i++, j++) {
    buf[i] += noise() * e * (j === 0 ? 0.15 : j === 1 ? 0.55 : 1);
    e *= d;
  }
}

/** Skewed bell normalised to peak 1; peak sits at a / (a + b). */
function bell(x: number, a: number, b: number): number {
  if (x <= 0 || x >= 1) return 0;
  const peak = a / (a + b);
  const norm = Math.pow(peak, a) * Math.pow(1 - peak, b);
  return (Math.pow(x, a) * Math.pow(1 - x, b)) / norm;
}

export interface FlapSynthOptions {
  preset?: PaperPresetId;
  size?: number;
  up?: boolean;
  seed?: number;
  /** Linear pitch multiplier (1 = nominal). */
  pitch?: number;
  sr?: number;
}

/**
 * Render one paper flap (mono, peak-normalised to 0.9). Pure and deterministic:
 * the same options always yield the same buffer, live and offline.
 */
export function renderPaperFlap(opts: FlapSynthOptions = {}): Float32Array {
  const preset = opts.preset && opts.preset in PRESETS ? opts.preset : 'warm';
  const V = PRESETS[preset];
  const sr = opts.sr ?? 48000;
  const s = clamp(opts.size ?? 0.5, 0.02, 1);
  const up = opts.up ?? true;
  const pitch = clamp(opts.pitch ?? 1, 0.7, 1.45);
  const rng = mulberry32((opts.seed ?? 1) ^ 0x51ed);
  const noise = noiseGen((rng() * 4294967296) | 0);
  const grainNoise = noiseGen((rng() * 4294967296) | 0);

  const dur = lerp(V.durMin, V.durMax, Math.pow(s, V.durCurve)) * Math.pow(pitch, -0.24) * (up ? 1 : V.downDur);
  const tail = V.tail * (0.78 + 0.44 * rng());
  const total = dur + tail;
  const n = Math.ceil(total * sr);
  const out = new Float32Array(n);

  const bright = V.brightSmall * Math.pow(V.brightLarge / V.brightSmall, smooth(s)) * (up ? 1 : V.downBright);
  const [ea, eb] = up ? V.upExp : V.downExp;

  // slow modulators: paper judder (flutter) + irregular fibre clumps
  const w1 = (TAU * V.flutterHz * (0.8 + 0.4 * rng())) / sr;
  const w2 = w1 * (1.58 + 0.32 * rng());
  const w3 = w1 * (0.37 + 0.14 * rng());
  const p1 = rng() * TAU, p2 = rng() * TAU, p3 = rng() * TAU;

  const qA = 1 / V.airQ, qB = 1 / V.sheenQ, qC = 1 / V.bodyQ;
  const fMax = sr * 0.145;
  const bodyBase = clamp(V.bodyHz * (0.78 + 0.34 * s) * Math.pow(pitch, 0.55), 85, 1300);
  let lowA = 0, bandA = 0, lowB = 0, bandB = 0, lowC = 0, bandC = 0;

  for (let i = 0; i < n; i++) {
    const t = i / sr;
    if (t >= dur) break;
    const x = t / dur;
    const fl = 0.55 * Math.sin(w1 * i + p1) + 0.3 * Math.sin(w2 * i + p2) + 0.15 * Math.sin(w3 * i + p3);
    const lump = 1 - V.lumpDepth * (0.5 + 0.5 * Math.sin(w3 * 2.17 * i + p2));
    const m = bell(x, ea, eb) * lump;
    const fmod = clamp(1 + V.flutterDepth * fl, 0.35, 1.65);

    const fcA = clamp(V.airHz * bright * pitch * (0.72 + 0.56 * m), 140, fMax);
    const fA = 2 * Math.sin((Math.PI * fcA) / sr);
    lowA += fA * bandA;
    bandA += fA * (noise() - lowA - qA * bandA);

    const fcB = clamp(V.sheenHz * bright * pitch * (0.72 + V.sheenSweep * m), 380, fMax);
    const fB = 2 * Math.sin((Math.PI * fcB) / sr);
    lowB += fB * bandB;
    bandB += fB * (noise() - lowB - qB * bandB);

    const fC = 2 * Math.sin((Math.PI * bodyBase * (0.86 + 0.28 * m)) / sr);
    lowC += fC * bandC;
    bandC += fC * (noise() - lowC - qC * bandC);

    const envAir = Math.pow(m, V.airExp) * (0.78 + 0.22 * fmod);
    const envSheen = Math.pow(m, V.sheenExp) * (0.5 + 0.5 * fmod);
    const envBody = Math.pow(m, V.bodyExp) * (0.82 + 0.18 * fmod);

    out[i] = V.airGain * bandA * envAir + V.sheenGain * bandB * envSheen + V.bodyGain * bandC * envBody;
  }

  // ---- fibre crackle layer (filtered together so grains share a papery resonance) --------------------------
  const grain = new Float32Array(n);
  const gTau = V.grainTau / Math.sqrt(pitch);

  // crease release at the very start
  const nOn = up ? 2 : 1;
  for (let k = 0; k < nOn; k++) {
    addGrain(grain, sr, grainNoise, 0.0008 + rng() * 0.0018, V.onsetAmp * (k === 0 ? 1 : 0.5 + 0.4 * rng()) * (up ? 1 : 0.7), Math.max(V.onsetTau, gTau) * (0.7 + 0.6 * rng()));
  }

  // body crackle drawn towards where the card moves fastest, plus a pinch around the stop
  const count = Math.round(lerp(V.grainMin, V.grainMax, Math.pow(s, 0.82)));
  const sampleX = () => {
    for (let tries = 0; tries < 16; tries++) {
      const c = rng();
      if (rng() < bell(c, ea, eb) * 0.78 + 0.16) return c;
    }
    return rng();
  };
  for (let k = 0; k < count; k++) {
    const nearStop = rng() < V.clusterShare;
    const x = sampleX();
    const t = nearStop ? dur + (rng() - 0.45) * 0.006 : 0.003 + x * (dur - 0.012);
    const amp = V.grainGain * (0.24 + 0.76 * rng() * rng()) * (0.45 + 0.55 * bell(clamp(x, 0.01, 0.99), ea, eb));
    addGrain(grain, sr, grainNoise, t, amp, gTau * (0.45 + 1.15 * rng()));
    if (rng() < V.clusterShare) {
      const extra = Math.floor(rng() * V.clusterSize) + 1;
      for (let j = 0; j < extra; j++) {
        addGrain(grain, sr, grainNoise, t + 0.00018 + rng() * 0.0018, amp * (0.25 + 0.5 * rng()), gTau * (0.35 + 0.8 * rng()));
      }
    }
  }

  // crisp stop snap (rising) — a short burst of fibre ticks where the card meets its stop
  const snaps = Math.max(1, Math.round(V.stopGrains * (up ? 1 : 0.55) + rng()));
  for (let k = 0; k < snaps; k++) {
    addGrain(grain, sr, grainNoise, dur + (rng() - 0.3) * 0.003, V.stopAmp * (up ? 1 : 0.62) * (0.55 + 0.45 * rng()), gTau * (0.35 + 0.65 * rng()));
  }

  // settle: tiny quiver ticks after the card has stopped
  const nSet = Math.round(lerp(V.settleMin, V.settleMax, s));
  for (let k = 0; k < nSet; k++) {
    const dt = 0.006 + rng() * tail * 0.72;
    const decay = Math.exp(-dt / (tail * 0.42));
    addGrain(grain, sr, grainNoise, dur + dt, V.grainGain * V.settleGain * (0.35 + 0.65 * rng()) * decay, gTau * (0.5 + 0.9 * rng()));
  }

  const bp1 = new Biquad('bp', V.grainHz[0] * Math.sqrt(pitch), V.grainQ[0], sr);
  const bp2 = new Biquad('bp', V.grainHz[1] * Math.sqrt(pitch), V.grainQ[1], sr);
  const hpG = new Biquad('hp', Math.max(260, V.grainHz[0] * 0.42), 0.7, sr);
  const lpG = new Biquad('lp', V.grainLpHz * Math.sqrt(pitch), 0.7, sr);
  const [gDry, gBp1, gBp2] = V.grainMix;
  for (let i = 0; i < n; i++) {
    const g = grain[i];
    const y = gDry * g + gBp1 * bp1.run(g) + gBp2 * bp2.run(g);
    out[i] += lpG.run(hpG.run(y));
  }

  // ---- card-stock body thump (onset, and a smaller one on closing) ----------------------------------------
  const thump = new Float32Array(n);
  const big = smooth((s - 0.2) / 0.8);
  if (big > 0.001) {
    const tA = 0.0018 + rng() * 0.003;
    addGrain(thump, sr, noise, tA, 1, V.thumpTau * 0.32);
    if (!up) addGrain(thump, sr, noise, dur + (rng() - 0.5) * 0.003, V.thumpDown, V.thumpTau * 0.36);
    const bpT = new Biquad('bp', clamp(V.thumpHz * (0.78 + 0.44 * s) * Math.pow(pitch, 0.5), 85, 900), V.thumpQ, sr);
    const tGain = V.thumpGain * (0.3 + 0.7 * big);
    for (let i = 0; i < n; i++) out[i] += bpT.run(thump[i]) * tGain;
  }

  // ---- landing pat when closing (soft paper slapping the page) --------------------------------------------
  if (!up) {
    const land = new Float32Array(n);
    const i0 = Math.floor(dur * sr);
    const len = Math.min(n - i0, Math.ceil(0.075 * sr));
    const attTau = 0.0028;
    for (let j = 0; j < len; j++) {
      const tt = j / sr;
      const env = (1 - Math.exp(-tt / attTau)) * Math.exp(-tt / V.landTau);
      land[i0 + j] = noise() * env;
    }
    const bpL = new Biquad('bp', clamp(V.landHz * (0.85 + 0.3 * s) * pitch, 150, 1600), 0.85, sr);
    const lGain = V.landGain * (0.45 + 0.55 * s);
    for (let i = 0; i < n; i++) out[i] += bpL.run(land[i]) * lGain;
  }

  // ---- fades + peak normalise -----------------------------------------------------------------------------
  const fadeIn = Math.max(1, Math.floor(0.0006 * sr));
  const fadeOut = Math.max(1, Math.floor(0.008 * sr));
  let peak = 1e-9;
  for (let i = 0; i < n; i++) {
    let v = out[i];
    if (i < fadeIn) v *= i / fadeIn;
    const fromEnd = n - 1 - i;
    if (fromEnd < fadeOut) v *= smooth(fromEnd / fadeOut);
    out[i] = v;
    const a = Math.abs(v);
    if (a > peak) peak = a;
  }
  const scale = 0.9 / peak;
  for (let i = 0; i < n; i++) out[i] *= scale;
  return out;
}

// ---- shared Web Audio graph --------------------------------------------------------------------------------

interface Hub {
  ctx: AudioContext;
  input: GainNode;
  dry: GainNode;
  wet: GainNode;
  comp: DynamicsCompressorNode;
  master: GainNode;
  convolver: ConvolverNode;
}

let hub: Hub | null = null;
let hubFailed = false;

function makeRoomIR(ctx: BaseAudioContext, seconds = 0.26, seed = 11): AudioBuffer {
  const sr = ctx.sampleRate;
  const n = Math.ceil(seconds * sr);
  const ir = ctx.createBuffer(2, n, sr);
  const r = mulberry32(seed);
  // a small wooden table / paper room: a handful of early reflections and a very short diffuse tail
  const taps: Array<[number, number, number]> = [
    [0.0041, 0.34, 0.3], [0.0073, 0.25, -0.5], [0.0127, 0.18, 0.6],
    [0.0191, 0.12, -0.35], [0.0277, 0.08, 0.45], [0.0389, 0.05, -0.25],
  ];
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    const a = 1 - Math.exp((-TAU * 3800) / sr);
    for (let i = Math.floor(0.009 * sr); i < n; i++) {
      const t = i / sr - 0.009;
      lp += a * (r() * 2 - 1 - lp);
      const env = Math.min(1, t / 0.003) * Math.exp(-t / 0.055);
      d[i] += lp * 0.055 * env;
    }
    for (const [t, g, pan] of taps) {
      const idx = Math.round(t * sr);
      const gg = g * (ch === 0 ? 1 - pan * 0.45 : 1 + pan * 0.45);
      if (idx >= 1 && idx + 1 < n) {
        d[idx - 1] += gg * 0.25; d[idx] += gg * 0.5; d[idx + 1] += gg * 0.25;
      }
    }
    for (let i = n - Math.round(0.006 * sr); i < n; i++) d[i] *= (n - i) / (0.006 * sr);
  }
  return ir;
}

function getHub(): Hub | null {
  if (hub) return hub;
  if (hubFailed || typeof window === 'undefined') return null;
  try {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) throw new Error('AudioContext unavailable');
    let ctx: AudioContext;
    try {
      ctx = new AC({ sampleRate: 48000, latencyHint: 'interactive' });
    } catch {
      ctx = new AC();
    }
    const input = ctx.createGain();
    const dry = ctx.createGain();
    dry.gain.value = 0.92;
    const convolver = ctx.createConvolver();
    convolver.normalize = false;
    convolver.buffer = makeRoomIR(ctx);
    const wet = ctx.createGain();
    wet.gain.value = 0.13;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -15;
    comp.knee.value = 14;
    comp.ratio.value = 2.6;
    comp.attack.value = 0.003;
    comp.release.value = 0.18;
    const master = ctx.createGain();
    master.gain.value = 0.9;
    input.connect(dry);
    dry.connect(comp);
    input.connect(convolver);
    convolver.connect(wet);
    wet.connect(comp);
    comp.connect(master);
    master.connect(ctx.destination);
    hub = { ctx, input, dry, wet, comp, master, convolver };
    return hub;
  } catch {
    hubFailed = true;
    return null;
  }
}

export interface PaperFlapRequest {
  preset?: PaperPresetId;
  size?: number;
  up?: boolean;
  pan?: number;
  distance?: number;
  seed?: number;
  /** Seconds from now; lets a riffle schedule five turns on the audio clock instead of setTimeout. */
  delay?: number;
  /** Optional per-call spacing override (seconds). */
  spacing?: number;
}

export interface PaperAudioEngineOptions {
  volume?: number;
  spacing?: number;
  spacingJitter?: number;
  maxVoices?: number;
  falloff?: number;
  preset?: PaperPresetId;
}

/**
 * One voice source (the stage, the soundboard, …). Engines share one AudioContext + room bus;
 * each keeps its own volume, mute, spacing gate and pitch memory.
 */
export class PaperAudioEngine {
  private volume: number;
  private spacing: number;
  private spacingJitter: number;
  private maxVoices: number;
  private falloff: number;
  private defaultPreset: PaperPresetId;
  private muted: boolean;
  private bus: GainNode | null = null;
  private nextAt = 0;
  private lastSt = 0;
  private count = 0;
  private voices: Array<{ end: number }> = [];

  constructor(opts: PaperAudioEngineOptions = {}) {
    this.volume = opts.volume ?? 1;
    this.spacing = opts.spacing ?? 0.08;
    this.spacingJitter = opts.spacingJitter ?? 0.02;
    this.maxVoices = opts.maxVoices ?? 12;
    this.falloff = opts.falloff ?? 12;
    this.defaultPreset = opts.preset ?? 'warm';
    this.muted = false;
  }

  /** Call from a pointerdown / keydown handler: creates or resumes the shared AudioContext. */
  unlock(): AudioContext | null {
    const h = getHub();
    if (!h) return null;
    if (!this.bus) {
      this.bus = h.ctx.createGain();
      this.bus.gain.value = this.muted ? 0 : this.volume;
      this.bus.connect(h.input);
    }
    if (h.ctx.state === 'suspended') {
      try { void h.ctx.resume(); } catch { /* unlock will be retried on the next gesture */ }
    }
    return h.ctx;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    const h = hub;
    if (this.bus && h) {
      const now = h.ctx.currentTime;
      const target = muted ? 0 : this.volume;
      try { this.bus.gain.setTargetAtTime(target, now, 0.012); } catch { this.bus.gain.value = target; }
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVolume(v: number) {
    this.volume = clamp(v, 0, 1.5);
    if (this.bus && hub && !this.muted) this.bus.gain.value = this.volume;
  }

  private choosePitch(preset: PaperPresetId, size: number, rr: () => number): number {
    const V = PRESETS[preset];
    let st = (rr() * 2 - 1) * V.pitchSpread + (0.52 - clamp(size, 0, 1)) * V.pitchSizeSt;
    if (Math.abs(st - this.lastSt) < 0.45) st += st >= this.lastSt ? 0.75 : -0.75;
    const lim = V.pitchSpread * 1.65;
    st = clamp(st, -lim, lim);
    this.lastSt = st;
    return Math.pow(2, st / 12);
  }

  /**
   * Play a paper flap. size 0..1, up = rising / closing, distance falls off at this.falloff,
   * preset selects the stock. Returns false when gated by spacing, mute or voice cap.
   */
  flap(req: PaperFlapRequest = {}): boolean {
    const h = getHub();
    if (!h) return false;
    const ctx = h.ctx;
    if (!this.bus) this.unlock();
    if (!this.bus || this.muted) return false;
    if (ctx.state === 'suspended') {
      try { void ctx.resume(); } catch { /* noop */ }
    }
    const now = ctx.currentTime;
    this.voices = this.voices.filter((v) => v.end > now);
    return this.place(req, now, false);
  }

  /**
   * Schedule a batch of flaps against one audio-clock anchor (e.g. a five-page riffle).
   * Each request's delay is measured from the same instant, so synthesis cost never drifts the rhythm.
   */
  flapSequence(reqs: PaperFlapRequest[]): number {
    const h = getHub();
    if (!h) return 0;
    const ctx = h.ctx;
    if (!this.bus) this.unlock();
    if (!this.bus || this.muted) return 0;
    if (ctx.state === 'suspended') {
      try { void ctx.resume(); } catch { /* noop */ }
    }
    const anchor = ctx.currentTime;
    this.voices = this.voices.filter((v) => v.end > anchor);
    let scheduled = 0;
    for (const req of reqs) {
      if (this.place(req, anchor, true)) scheduled++;
    }
    return scheduled;
  }

  private place(req: PaperFlapRequest, anchorNow: number, batch: boolean): boolean {
    const h = getHub();
    if (!h) return false;
    const ctx = h.ctx;
    const preset = req.preset && req.preset in PRESETS ? req.preset : this.defaultPreset;
    const V = PRESETS[preset];
    if (this.voices.length >= this.maxVoices) return false;

    const spacing = req.spacing ?? this.spacing;
    const delay = Math.max(0, req.delay ?? 0);
    if (!batch && delay <= 0 && anchorNow < this.nextAt - Math.min(0.08, spacing * 0.6)) return false;

    const distance = Math.max(0, req.distance ?? 0);
    const dist = 1 / (1 + Math.pow(distance / this.falloff, 4));
    if (dist < 0.03) return false;

    const size = clamp(req.size ?? 0.5, 0.02, 1);
    const up = req.up ?? true;
    const seed = req.seed ?? hashSeed('flap', preset, this.count++);
    const prng = mulberry32(seed ^ 0x9e3779b9);
    const pitch = this.choosePitch(preset, size, prng);

    const samples = renderPaperFlap({ preset, size, up, seed, pitch, sr: ctx.sampleRate });

    const requested = anchorNow + 0.004 + delay;
    const when = Math.max(requested, this.nextAt);
    this.nextAt = when + spacing + (prng() * 2 - 1) * this.spacingJitter;

    const level = V.gain * lerp(V.sizeGainMin, 1, size) * (up ? 1 : V.downGain) * dist;
    const ab = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    ab.getChannelData(0).set(samples);

    const src = ctx.createBufferSource();
    src.buffer = ab;
    const g = ctx.createGain();
    g.gain.value = level;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) pan.pan.value = clamp(req.pan ?? 0, -1, 1);
    src.connect(g);
    if (pan) {
      g.connect(pan);
      pan.connect(this.bus!);
    } else {
      g.connect(this.bus!);
    }
    src.start(when);
    this.voices.push({ end: when + ab.duration });
    return true;
  }

  dispose() {
    try { this.bus?.disconnect(); } catch { /* noop */ }
    this.bus = null;
    this.voices = [];
  }
}