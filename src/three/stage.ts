import * as THREE from 'three';
import * as P2 from '../vendor/papercraft/paperkit-2d.js';
import {
  paperTextures,
  paperMaterial,
  makeCard,
  crossCard,
  hinge,
  paperLights,
  enableSoftShadows,
  PaperPost,
  PAPER_LIGHT,
  windSway,
} from '../vendor/papercraft/paperkit-3d.js';
import { createFlapCollector } from '../vendor/papercraft/paper-sound.js';
import { PaperAudioEngine } from '../audio/paper-audio';
import { createLife } from '../vendor/papercraft/paper-life.js';
import { buildWorld } from './world';
import type { MoodName, PopupOptions, NodePopupOptions, WorldContext } from './types';

export interface PaperStageOptions {
  onReady?: (info: { cards: number; buildMs: number; nodes: number }) => void;
  onError?: (error: Error) => void;
  onOpenChange?: (open: boolean) => void;
  onMoodChange?: (mood: MoodName) => void;
  initialMood?: MoodName;
}

export interface PaperStage {
  setOpen(open: boolean, immediate?: boolean): void;
  isOpen(): boolean;
  toggle(): void;
  setMood(mood: MoodName, instant?: boolean): void;
  currentMood(): MoodName;
  setOrbit(on: boolean): void;
  isOrbiting(): boolean;
  setMuted(muted: boolean): void;
  setSoundEnabled(on: boolean): void;
  playPaperSound(preset?: 'warm' | 'crisp' | 'soft', size?: number, up?: boolean): void;
  resetView(): void;
  restart(): void;
  dispose(): void;
  getInfo(): { cards: number; buildMs: number; nodes: number; ready: boolean };
  unlockAudio(): void;
  play(): void;
  pause(): void;
}

const BOUNDS = { x0: -42, x1: 42, z0: -34, z1: 26 };
const GROUND_COLOR = '#a8c0a9';
const STOCK_COLOR = '#f8f1e1';
const Z_NEAR = 14;
const LIFE_CENTER = new THREE.Vector3(0, 2.1, -3.6);
const DAY_VIEW = { pitch: 42.5 * (Math.PI / 180), dist: 62, target: new THREE.Vector3(0, 2.35, -4.3), fov: 26 };
const DEG = Math.PI / 180;

const MOODS: Record<string, any> = {
  dusk: {
    key: '#ffb37d', ki: 3.25, dir: [-0.86, 0.48, 0.5],
    fill: '#7c73b4', fi: 1.15,
    sky: '#f1b7a3', skyG: '#675c70', si: 0.82,
    leak: '#6d4a76', wrap: 0.34, glow: 1.15, lamp: 5.2,
    post: {
      exposure: 0.95, tint: [1.03, 0.96, 0.99], saturation: 0.99,
      haze: '#d69b99', hazeStart: 38, hazeEnd: 110, hazeAmount: 0.36,
      vignette: 0.09, vignetteColor: '#1d1730', shadowTint: '#22284c',
    },
  },
  night: {
    key: '#bfd3ff', ki: 1.55, dir: [-0.72, 0.82, 0.52],
    fill: '#6a80cc', fi: 0.9,
    sky: '#3655aa', skyG: '#1b2238', si: 0.86,
    leak: '#1e327f', wrap: 0.4, glow: 1.7, lamp: 6.8,
    post: {
      exposure: 0.95, tint: [0.97, 0.98, 1.05], saturation: 1.08,
      haze: '#0d1c42', hazeStart: 26, hazeEnd: 82, hazeAmount: 0.72,
      vignette: 0.12, vignetteColor: '#080d25', shadowTint: '#111b46', shadowLift: 0.04,
    },
  },
};

function makeGroundPrinter(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  paper: any,
  ground: string,
) {
  return function printGround(draw: (t: any) => void, { ppu = 17, seed = 21 } = {}) {
    const G = BOUNDS;
    const gw = G.x1 - G.x0;
    const gd = G.z1 - G.z0;
    const W = Math.round(gw * ppu);
    const H = Math.round(gd * ppu);
    const rnd = P2.rng(seed);
    const k = Math.min(1, 5600 / W);
    const c = document.createElement('canvas');
    c.width = Math.round(W * k);
    c.height = Math.round(H * k);
    const g = c.getContext('2d')!;
    g.setTransform(k, 0, 0, k, 0, 0);
    const X = (x: number) => (x - G.x0) * ppu;
    const Z = (z: number) => (z - G.z0) * ppu;
    g.fillStyle = ground;
    g.fillRect(0, 0, W, H);
    const dens = (gw * gd) / 4200;

    const washes = (
      cols: string[],
      { scales = [[52, 70, 210, 0.26], [170, 42, 130, 0.17], [520, 10, 30, 0.1]] } = {},
    ) => {
      for (const [n0, r0, r1, a] of scales as any[]) {
        for (let i = 0, n = Math.round(n0 * dens); i < n; i++) {
          const x = rnd() * W;
          const y = rnd() * H;
          const r = r0 + rnd() * (r1 - r0);
          const col = cols[Math.floor(rnd() * cols.length)];
          const gr = g.createRadialGradient(x, y, 0, x, y, r);
          gr.addColorStop(0, P2.rgba(col, a * 0.55));
          gr.addColorStop(0.78, P2.rgba(col, a));
          gr.addColorStop(0.9, P2.rgba(P2.shade(col, -0.15), a * 1.15));
          gr.addColorStop(1, P2.rgba(col, 0));
          g.fillStyle = gr;
          g.fillRect(x - r, y - r, 2 * r, 2 * r);
        }
      }
    };

    const torn = (pts: number[][], fill: string, fringe = 'rgba(255,248,228,0.72)') => {
      const out: number[][] = [];
      for (let i = 0; i < pts.length; i++) {
        const [x0, z0] = pts[i];
        const [x1, z1] = pts[(i + 1) % pts.length];
        const L = Math.hypot(x1 - x0, z1 - z0);
        const n = Math.max(1, Math.ceil(L / 0.18));
        for (let j = 0; j < n; j++) {
          const t = j / n;
          const jj = (rnd() - 0.5) * 0.12 + Math.sin((x0 + z0 + t * L) * 1.7) * 0.05;
          out.push([x0 + (x1 - x0) * t + jj, z0 + (z1 - z0) * t + jj]);
        }
      }
      g.beginPath();
      out.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
      g.closePath();
      g.fillStyle = fill;
      g.fill();
      g.strokeStyle = fringe;
      g.lineWidth = 0.16 * ppu;
      g.stroke();
    };

    const bandOf = (pts: number[][], half: number | ((t: number) => number)) => {
      const Lf: number[][] = [];
      const Rt: number[][] = [];
      pts.forEach(([x, z], i) => {
        const [ax, az] = pts[Math.max(0, i - 1)];
        const [bx, bz] = pts[Math.min(pts.length - 1, i + 1)];
        const tx = bx - ax;
        const tz = bz - az;
        const n = Math.hypot(tx, tz) || 1;
        const w = typeof half === 'function' ? half(i / Math.max(1, pts.length - 1)) : half;
        Lf.push([x - (tz / n) * w, z + (tx / n) * w]);
        Rt.push([x + (tz / n) * w, z - (tx / n) * w]);
      });
      return [...Lf, ...Rt.reverse()];
    };

    const line = (pts: number[][], w: number, col: string) => {
      g.strokeStyle = col;
      g.lineWidth = w * ppu;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
      g.stroke();
    };

    const water = (
      pts: number[][],
      {
        colors = ['#8fa7ad', '#6d8a92'],
        rim = '#e8e2d4',
        rimPts = null,
        deepPts = null,
        edge = 'torn',
        inset = 0.62,
        marks = 'ripples',
        markColor = 'rgba(250,244,228,0.8)',
        flow = 0,
        foam = null,
        density = 1,
      }: any = {},
    ) => {
      let cxw = 0;
      let czw = 0;
      for (const [x, z] of pts) {
        cxw += x / pts.length;
        czw += z / pts.length;
      }
      const about = (kk: number) => pts.map(([x, z]) => [cxw + (x - cxw) * kk, czw + (z - czw) * kk]);
      const inside = (x: number, z: number, poly = pts) => {
        let cc = false;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
          const [xi, zi] = poly[i];
          const [xj, zj] = poly[j];
          if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) cc = !cc;
        }
        return cc;
      };
      const fill = (poly: number[][], col: string) => {
        if (edge === 'torn') {
          torn(poly, col);
          return;
        }
        g.fillStyle = col;
        g.beginPath();
        poly.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(40,28,18,0.35)';
        g.lineWidth = 0.06 * ppu;
        g.stroke();
      };
      if (rim) fill(rimPts || about(1.07), rim);
      fill(pts, colors[0]);
      if (colors[1]) fill(deepPts || about(inset), P2.rgba(colors[1], 0.55));
      let bx0 = Infinity;
      let bx1 = -Infinity;
      let bz0 = Infinity;
      let bz1 = -Infinity;
      for (const [x, z] of pts) {
        bx0 = Math.min(bx0, x);
        bx1 = Math.max(bx1, x);
        bz0 = Math.min(bz0, z);
        bz1 = Math.max(bz1, z);
      }
      const area = (bx1 - bx0) * (bz1 - bz0);
      const N = Math.round(area * 0.36 * density);
      g.lineCap = 'round';
      for (let m = 0; m < N && marks !== 'none'; m++) {
        const x = bx0 + rnd() * (bx1 - bx0);
        const z = bz0 + rnd() * (bz1 - bz0);
        if (!inside(x, z)) continue;
        g.strokeStyle = markColor;
        g.lineWidth = 0.12 * ppu;
        g.beginPath();
        const a = flow + (rnd() - 0.5) * 0.5;
        const len = 0.55 + rnd() * 1.2;
        g.moveTo(X(x - (Math.cos(a) * len) / 2), Z(z - (Math.sin(a) * len) / 2));
        g.lineTo(X(x + (Math.cos(a) * len) / 2), Z(z + (Math.sin(a) * len) / 2));
        g.stroke();
      }
      if (foam) {
        g.strokeStyle = foam;
        g.lineWidth = 0.14 * ppu;
        g.setLineDash([0.95 * ppu, 0.65 * ppu]);
        g.beginPath();
        about(0.95).forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
        g.closePath();
        g.stroke();
        g.setLineDash([]);
      }
      return (x: number, z: number) => inside(x, z);
    };

    const drifts = (
      fn: (x: number, y: number) => void,
      { n = 7000, inside = 0.55, outside = 0.006, threshold = 0.66 } = {},
    ) => {
      const mask = P2.tileNoise(256, 9, rnd);
      const at = (x: number, y: number) =>
        mask[((Math.floor((y / H) * 256) & 255) * 256) + (Math.floor((x / W) * 256) & 255)];
      for (let m = 0, N = Math.round(n * dens); m < N; m++) {
        const x = rnd() * W;
        const y = rnd() * H;
        if (rnd() > (at(x, y) > threshold ? inside : outside)) continue;
        fn(x, y);
      }
    };

    draw({ g, W, H, ppu, X, Z, rnd, washes, torn, bandOf, line, drifts, water });
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = g.createPattern(paper.sheet, 'repeat') as CanvasPattern;
    g.fillRect(0, 0, W, H);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const mat = paperMaterial({ map: tex, normalMap: paper.normalMap.clone(), normalScale: 0.85 });
    mat.normalMap.repeat.set((G.x1 - G.x0) / 5, (G.z1 - G.z0) / 5);
    mat.normalMap.needsUpdate = true;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(G.x1 - G.x0, G.z1 - G.z0), mat);
    sheet.rotation.x = -Math.PI / 2;
    sheet.position.set((G.x0 + G.x1) / 2, 0, (G.z0 + G.z1) / 2);
    sheet.receiveShadow = true;
    sheet.name = 'printed-ground';
    scene.add(sheet);

    const farMap = paper.map.clone();
    farMap.repeat.set(160, 160);
    farMap.needsUpdate = true;
    const beyond = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), paperMaterial({ color: ground, map: farMap }));
    beyond.rotation.x = -Math.PI / 2;
    beyond.position.y = -0.025;
    beyond.receiveShadow = true;
    scene.add(beyond);
    return sheet;
  };
}

export function createPaperStage(container: HTMLElement, options: PaperStageOptions = {}): PaperStage {
  const T0 = performance.now();
  const initW = Math.max(320, container.clientWidth || 800);
  const initH = Math.max(280, container.clientHeight || 600);
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const highTier = initW >= 620 && !coarse;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', alpha: false });
  } catch (err) {
    const e = err instanceof Error ? err : new Error(String(err));
    options.onError?.(e);
    throw e;
  }
  renderer.setClearColor(new THREE.Color(GROUND_COLOR), 1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;
  renderer.domElement.className = 'paper-stage-canvas';
  renderer.domElement.setAttribute('aria-label', '纸上山海：实时 3D 纸艺立体书场景');
  renderer.domElement.setAttribute('role', 'img');
  container.appendChild(renderer.domElement);

  const getDpr = () => {
    const cap = highTier ? 1.75 : 1.3;
    return Math.min(window.devicePixelRatio || 1, cap);
  };
  renderer.setPixelRatio(getDpr());
  renderer.setSize(initW, initH, false);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(GROUND_COLOR);
  const camera = new THREE.PerspectiveCamera(DAY_VIEW.fov, initW / initH, 4, 320);
  const camTarget = DAY_VIEW.target.clone();
  camera.position.set(0, camTarget.y + DAY_VIEW.dist * Math.sin(DAY_VIEW.pitch), camTarget.z + DAY_VIEW.dist * Math.cos(DAY_VIEW.pitch));
  camera.lookAt(camTarget);

  const paper = paperTextures(renderer, { color: STOCK_COLOR, seed: 23, unitsPerTile: 6 });

  const lights = paperLights(scene, {
    target: new THREE.Vector3(0, 1.2, -4),
    key: '#ffd9aa',
    keyIntensity: 3.05,
    keyDir: [-0.8, 0.95, 0.55],
    fill: '#f3ddc0',
    fillIntensity: 0.86,
    fillDir: [0.45, 0.5, 1.0],
    sky: '#fff2d8',
    ground: '#7f927e',
    skyIntensity: 0.46,
    shadowExtent: 46,
    mapSize: highTier ? 2048 : 1024,
    distance: 100,
  });
  enableSoftShadows(lights.key, {
    softness: 0.26,
    maxPenumbra: 1.45,
    blockerSamples: highTier ? 16 : 8,
    filterSamples: highTier ? 24 : 10,
  });

  const post = new PaperPost(renderer, scene, camera, {
    haze: '#d6d5b6',
    hazeStart: 58,
    hazeEnd: 140,
    hazeAmount: 0.2,
    focusBand: 0.36,
    ramp: 0.32,
    maxBlur: 15,
    nearGain: 1.32,
    farGain: 0.8,
    depthWeight: 0.74,
    ao: 1.15,
    aoRadius: 1.55,
    aoBias: 0.08,
    aoTint: '#4d4a2a',
    edgeLine: 0.3,
    edgeLineColor: '#b7a88d',
    exposure: 0.89,
    tint: [1.02, 0.99, 0.955],
    saturation: 1.02,
    contrast: 1.14,
    greenDesat: 0.16,
    shadowTint: '#303b24',
    shadowLift: 0.035,
    vignette: 0.04,
    vignetteColor: '#243626',
    grain: 0.012,
    chroma: 0.5,
    sharpen: 0.28,
    taps: highTier ? 36 : 20,
  });
  const focusPoint = new THREE.Vector3(0, 1.3, -1.5);
  post.focus.copy(focusPoint);

  // ---- mood engine --------------------------------------------------------------------------------------------
  const DAY = {
    key: lights.key.color.getHexString(),
    ki: lights.key.intensity,
    dir: [-0.8, 0.95, 0.55],
    fill: lights.fill.color.getHexString(),
    fi: lights.fill.intensity,
    sky: lights.sky.color.getHexString(),
    skyG: lights.sky.groundColor.getHexString(),
    si: lights.sky.intensity,
    leak: '#7a5a2c',
    wrap: 0.3,
    glow: 0.35,
    lamp: 0,
    post: {},
  };
  const post0: any = { ...(post as any).o, tint: [...((post as any).o.tint || [1, 1, 1])] };
  const postTouched = new Set<string>();
  const lampDefs: Array<[number, number, number, number, number]> = [];
  const lampLights: any[] = [];
  const glowers: THREE.Object3D[] = [];
  let glowFns: Array<(v: number) => void> = [];
  let glowN = -1;
  let glowNow: number | null = null;
  const _ma = new THREE.Color();
  const _mb = new THREE.Color();
  const _mc = new THREE.Color();
  const _da = new THREE.Vector3();
  const _db = new THREE.Vector3();
  const cssHex = (s: string) => (s && s[0] === '#' ? s : `#${s}`);
  const mixCol = (out: THREE.Color, a: string, b: string, k: number) => out.copy(_ma.set(cssHex(a))).lerp(_mb.set(cssHex(b)), k);
  const moodOf = (m: string) => {
    const r: any = { ...DAY };
    const o = m === 'day' ? {} : MOODS[m];
    for (const key in o) if (o[key] != null) r[key] = o[key];
    return r;
  };
  const setNightLife = (mood: MoodName) => {
    life.setNight(mood === 'night' ? 1 : mood === 'dusk' ? 0.55 : 0);
  };
  function mixMood(a: string, b = a, k = 0) {
    const A = moodOf(a);
    const B = moodOf(b);
    const lerp = THREE.MathUtils.lerp;
    k = THREE.MathUtils.clamp(+k || 0, 0, 1);
    mixCol(lights.key.color, A.key, B.key, k);
    lights.key.intensity = lerp(A.ki, B.ki, k);
    mixCol(lights.fill.color, A.fill, B.fill, k);
    lights.fill.intensity = lerp(A.fi, B.fi, k);
    mixCol(lights.sky.color, A.sky, B.sky, k);
    mixCol(lights.sky.groundColor, A.skyG, B.skyG, k);
    lights.sky.intensity = lerp(A.si, B.si, k);
    _da.set(...(A.dir as [number, number, number])).normalize();
    _db.set(...(B.dir as [number, number, number])).normalize();
    _da.lerp(_db, k).normalize();
    lights.key.position.copy(lights.key.target.position).addScaledVector(_da, 100);
    mixCol(PAPER_LIGHT.leak.value, A.leak, B.leak, k);
    PAPER_LIGHT.wrap.value = lerp(A.wrap, B.wrap, k);
    const glow = lerp(A.glow, B.glow, k);
    const lamp = lerp(A.lamp, B.lamp, k);
    if (glow !== glowNow || glowN !== glowers.length) {
      if (glowN !== glowers.length) {
        glowFns = [];
        for (const gr of glowers) gr.traverse((o: any) => { if (o.userData.setGlow) glowFns.push(o.userData.setGlow); });
        glowN = glowers.length;
      }
      for (const fn of glowFns) fn(glow);
      glowNow = glow;
    }
    if (A.lamp > 0 || B.lamp > 0) {
      for (let i = lampLights.length; i < lampDefs.length; i++) {
        const [x, y, z, kk, d] = lampDefs[i];
        const p = new THREE.PointLight('#ffb15e', 0, d, 1.0);
        p.position.set(x, y, z);
        p.userData.k = kk;
        scene.add(p);
        lampLights.push(p);
      }
    }
    for (const p of lampLights) p.intensity = lamp * p.userData.k;
    const keys = new Set<string>([...Object.keys(A.post || {}), ...Object.keys(B.post || {}), ...postTouched]);
    for (const key of keys) {
      const va = A.post?.[key] ?? post0[key];
      const vb = B.post?.[key] ?? post0[key];
      (post as any).o[key] = typeof va === 'number' ? lerp(va, vb, k)
        : Array.isArray(va) ? va.map((v: number, i: number) => lerp(v, vb[i], k))
          : k <= 0 || va === vb ? va : k >= 1 ? vb : `#${mixCol(_mc, va, vb, k).getHexString()}`;
      postTouched.add(key);
    }
    post.apply();
  }

  // ---- audio -------------------------------------------------------------------------------------------------
  // The stage keeps its own sparse spacing gate, but shares the single AudioContext + room bus with the soundboard.
  const sfx = new PaperAudioEngine({ volume: 0.82, spacing: 0.38, spacingJitter: 0.14, maxVoices: 8, falloff: 19, preset: 'warm' });
  let muted = false;
  sfx.setMuted(false);
  const collector = createFlapCollector(sfx, { falloff: 19, groupWindow: 0.45 });
  const unlockAudio = () => {
    if (muted) return;
    try { sfx.unlock(); } catch { /* audio unavailable */ }
  };

  // ---- life --------------------------------------------------------------------------------------------------
  const life = createLife({
    scene,
    camera,
    heroHeight: 4,
    seed: 37,
    wind: [0.86, 0.36],
    box: { w: 11.5, d: 9.5, h: 3.5 },
  });
  life.reset(LIFE_CENTER);

  // ---- building blocks for the world -------------------------------------------------------------------------
  const hinges: any[] = [];
  const stepHooks: Array<(t: number, dt: number) => void> = [];
  let seedN = 1;
  const cardTemplates = new Map<string, THREE.Object3D>();
  const leanR = P2.rng(101);
  const turnR = P2.rng(102);
  const camBase = new THREE.Vector3(0, camTarget.y + DAY_VIEW.dist * Math.sin(DAY_VIEW.pitch), camTarget.z + DAY_VIEW.dist * Math.cos(DAY_VIEW.pitch));

  const autoYaw = (x: number, z: number, kind: string | null, angle = 90) => {
    const phi = Math.atan2(camBase.x - x, camBase.z - z);
    if (!kind) return phi + (turnR() - 0.5) * 2 * 12 * DEG;
    if (kind === 'quarter') return phi - (90 - angle / 2) * DEG + (turnR() - 0.5) * 2 * 9 * DEG;
    const base = kind === 'full' ? 30 : 24;
    return phi + (turnR() < 0.5 ? -1 : 1) * (base + (turnR() - 0.5) * 14) * DEG;
  };

  const cardOpts = (x: number, _z: number, scale = 1, sharp = true) => {
    const dist = Math.hypot(x, _z + 4);
    const big = dist > 15 || Math.abs(x) > 12;
    const full = sharp && !big;
    return {
      paper,
      thickness: 0.085,
      edgeWidth: 0.07,
      pxPerUnit: (full ? 36 : 26) / scale,
      effects: full ? 1 : 0,
      back: 'kraft',
    };
  };

  const addHinge = (h: any) => {
    hinges.push(h);
    return h;
  };

  function addPopup(pts: any[], paint: ((P: any) => void) | null, opts: PopupOptions = {}) {
    const {
      x = 0, z = 0, yaw: yawIn = null, cross = false, angle = 90, scale = 1, edge = 0.085,
      res = 1, sharp = true, sway = 0, order = null, rest = null, second = null, holes = null,
    } = opts;
    const box = pts ? P2.bbox(pts) : { h: opts.height || 3 };
    const sharpHere = sharp && !(Math.abs(x) > 14.5 || z > 8.5 || z < -19);
    const optsCard = {
      paint,
      paper,
      seed: opts.seed ?? seedN++,
      thickness: 0.085,
      edgeWidth: edge / scale,
      pxPerUnit: (sharpHere ? 34 : 22) * res / scale,
      effects: sharpHere ? 1 : 0,
    };
    let yaw = yawIn;
    const kind = cross === true ? 'full' : cross || null;
    const CROSS: Record<string, any> = {
      full: {},
      half: { halves: 'back', second: { scale: 0.8 } },
      'half-front': { halves: 'front' },
      quarter: { main: 'right', halves: 'front' },
    };
    if (yaw == null) yaw = autoYaw(x, z, kind, angle);
    let card: THREE.Object3D;
    const tplKey = opts.templateKey;
    const cachedTpl = tplKey ? cardTemplates.get(tplKey) : undefined;
    if (cachedTpl) {
      // share printed geometry & materials: a cloned card with the template's slot follow restored
      card = cachedTpl.clone(true);
      if (cachedTpl.userData.follow) card.userData.follow = cachedTpl.userData.follow;
      const fixGlow = (src: THREE.Object3D, dst: THREE.Object3D) => {
        if (src.userData.setGlow) dst.userData.setGlow = src.userData.setGlow;
        for (let i = 0; i < src.children.length; i++) fixGlow(src.children[i], dst.children[i]);
      };
      fixGlow(cachedTpl, card);
    } else if (kind) {
      const extra = CROSS[kind];
      card = crossCard(pts, {
        ...optsCard,
        ...extra,
        angle,
        second: { ...(extra.second || {}), ...(second || {}) },
        seed: opts.seed ?? seedN++,
      });
    } else {
      card = makeCard(pts, { ...optsCard, holes, seed: opts.seed ?? seedN++ });
    }
    if (tplKey && !cachedTpl) cardTemplates.set(tplKey, card);
    card.scale.setScalar(scale);
    const hgt = box.h * scale;
    const h: any = hinge(card, {
      at: new THREE.Vector3(x, 0.02 + (z - BOUNDS.z0) * 0.00055, z),
      yaw,
      open: 0,
      size: Math.min(1, hgt / 11),
      rest: rest ?? (leanR() - 0.5) * 0.048,
    });
    h.info = {
      id: hinges.length,
      x, z, scale, sway, size: Math.min(1, hgt / 11),
      jitter: leanR() * 0.04,
      order: order ?? (Z_NEAR - z) / 5 + leanR() * 0.35,
      kind,
    };
    h.onStart = () => {
      collector.add({
        key: h.info.id,
        size: h.info.size,
        up: h.open >= 0.5,
        distance: Math.hypot(x, z + 4) * 0.4,
      });
    };
    scene.add(h.group);
    hinges.push(h);
    return h;
  }

  function addNodePopup(node: THREE.Object3D, height: number, opts: NodePopupOptions = {}) {
    const { x = 0, z = 0, yaw = 0, scale = 1, rest = -0.006, sway = 0, order = null } = opts;
    node.scale.setScalar(scale);
    const hgt = height * scale;
    const h: any = hinge(node, {
      at: new THREE.Vector3(x, 0.02 + (z - BOUNDS.z0) * 0.00055, z),
      yaw,
      open: 0,
      size: Math.min(1, hgt / 11),
      rest,
    });
    h.info = {
      id: hinges.length,
      x, z, scale, sway, size: Math.min(1, hgt / 11),
      jitter: leanR() * 0.04,
      order: order ?? (Z_NEAR - z) / 5 + leanR() * 0.35,
      kind: 'node',
    };
    h.onStart = () => {
      collector.add({
        key: h.info.id,
        size: h.info.size,
        up: h.open >= 0.5,
        distance: Math.hypot(x, z + 4) * 0.4,
      });
    };
    scene.add(h.group);
    hinges.push(h);
    return h;
  }

  const printGround = makeGroundPrinter(renderer, scene, paper, GROUND_COLOR);

  const ctx: WorldContext = {
    THREE,
    scene,
    camera,
    paper,
    life,
    printGround,
    addPopup,
    addNodePopup,
    addLamp: (x, y, z, k = 1, distance = 13) => lampDefs.push([x, y, z, k, distance]),
    addGlow: (node) => glowers.push(node),
    cardOpts,
    addHinge,
    onStep: (fn) => stepHooks.push(fn),
  };

  // ---- build the paper world ---------------------------------------------------------------------------------
  let runtime: any = { stats: { cards: 0, nodes: 0 } };
  try {
    runtime = buildWorld(ctx);
  } catch (err) {
    console.error('[paper-stage] world build failed', err);
    options.onError?.(err instanceof Error ? err : new Error(String(err)));
  }

  // ---- world clock & choreography ----------------------------------------------------------------------------
  const ORDERED: any[] = hinges
    .filter((h) => h.info.order >= -50)
    .sort((a, b) => a.info.order - b.info.order);
  const pieces = ORDERED.filter((h) => h.info.kind !== 'node');
  const constructions = ORDERED.filter((h) => h.info.kind === 'node');
  const allHandles: any[] = [...ORDERED, ...hinges.filter((h) => h.info.order < -50)];

  let open = false;
  let time = 0;
  let mood: MoodName = options.initialMood || 'day';
  let currentShownMood: MoodName = mood;
  let moodBlend: { from: MoodName; to: MoodName; k: number } | null = null;
  mixMood(mood);
  setNightLife(mood);
  sfx.setMuted(muted);

  function setOpen(next: boolean, immediate = false) {
    if (immediate) {
      open = next;
      for (const h of allHandles) h.reset(next ? 1 : 0);
      collector.reset();
      options.onOpenChange?.(open);
      return;
    }
    if (next === open) return;
    open = next;
    const target = next ? 1 : 0;
    const maxOrder = pieces.length ? pieces[pieces.length - 1].info.order : 1;
    // nearest (smallest order) rises first; closing is the exact reverse
    for (const h of pieces) {
      const delay = next
        ? 0.06 + h.info.order * 0.09 + h.info.jitter
        : 0.05 + (maxOrder - h.info.order) * 0.06 + h.info.jitter;
      h.set(target, Math.max(0, delay));
    }
    const maxC = constructions.length ? constructions[constructions.length - 1].info.order : 1;
    for (const h of constructions) {
      const delay = next
        ? 0.18 + h.info.order * 0.085
        : 0.08 + (maxC - h.info.order) * 0.055;
      h.set(target, Math.max(0, delay));
    }
    options.onOpenChange?.(open);
  }

  function setMood(next: MoodName, instant = false) {
    if (!['day', 'dusk', 'night'].includes(next)) return;
    mood = next;
    setNightLife(next);
    if (instant) {
      mixMood(next);
      currentShownMood = next;
      moodBlend = null;
    } else {
      moodBlend = { from: currentShownMood, to: next, k: 0 };
    }
    options.onMoodChange?.(next);
  }

  // ---- camera rig --------------------------------------------------------------------------------------------
  let aspect = initW / initH;
  const drag = { yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0, active: false, x: 0, y: 0 };
  let orbitOn = false;
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function updateCamera(t: number) {
    const a = aspect;
    let dist = DAY_VIEW.dist;
    let ty = DAY_VIEW.target.y;
    let tz = DAY_VIEW.target.z;
    if (a < 1.42) dist += (1.42 - a) * 11;
    if (a < 1.02) { dist += (1.02 - a) * 22; ty += (1.02 - a) * 1.2; }
    if (a < 0.78) dist += (0.78 - a) * 18;
    ty += Math.sin(t * 0.26) * 0.035;
    const ambientYaw = REDUCED ? 0 : Math.sin(t * 0.17) * 0.013;
    const orbitYaw = orbitOn ? Math.sin(t * 0.2) * 0.19 + Math.sin(t * 0.07) * 0.05 : 0;
    const orbitPitch = orbitOn ? Math.sin(t * 0.15 + 0.7) * 0.035 : 0;
    const yaw = ambientYaw + orbitYaw + drag.yaw;
    const pitch = DAY_VIEW.pitch + orbitPitch + drag.pitch;
    camTarget.set(0, ty, tz);
    camera.position.set(
      camTarget.x + dist * Math.cos(pitch) * Math.sin(yaw),
      camTarget.y + dist * Math.sin(pitch),
      camTarget.z + dist * Math.cos(pitch) * Math.cos(yaw),
    );
    camera.lookAt(camTarget);
    post.focus.set(0, 1.3, -1.6);
  }

  // pointer drag for the stage
  const canvas = renderer.domElement;
  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    drag.active = true;
    drag.x = e.clientX;
    drag.y = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
    container.classList.add('is-dragging');
    unlockAudio();
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!drag.active) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.targetYaw = THREE.MathUtils.clamp(drag.targetYaw - dx * 0.0042, -0.3, 0.3);
    drag.targetPitch = THREE.MathUtils.clamp(drag.targetPitch + dy * 0.0032, -0.09, 0.11);
  };
  const onPointerUp = (e: PointerEvent) => {
    drag.active = false;
    container.classList.remove('is-dragging');
    try { canvas.releasePointerCapture?.(e.pointerId); } catch { /* noop */ }
  };
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  const onDoubleClick = () => {
    drag.targetYaw = 0;
    drag.targetPitch = 0;
  };
  canvas.addEventListener('dblclick', onDoubleClick);

  // ---- simulation + render loop ------------------------------------------------------------------------------
  const FIXED = 1 / 90;
  let acc = 0;
  let last = performance.now();
  let raf = 0;
  let running = false;
  let inView = true;
  let disposed = false;

  function step(dt: number) {
    time += dt;
    drag.yaw += (drag.targetYaw - drag.yaw) * (1 - Math.exp(-8 * dt));
    drag.pitch += (drag.targetPitch - drag.pitch) * (1 - Math.exp(-8 * dt));
    for (const h of hinges) {
      if (h.info.sway > 0 && h.p) {
        h.sway = windSway(time, h.info.x, h.info.z, { heroHeight: 4, amp: 1.1 }) * h.info.sway * 0.02;
      }
      h.update(dt);
    }
    runtime.ambient?.(time, dt);
    for (const fn of stepHooks) fn(time, dt);
    if (moodBlend) {
      moodBlend.k = Math.min(1, moodBlend.k + dt / 1.15);
      const k = moodBlend.k;
      const e = k * k * (3 - 2 * k);
      mixMood(moodBlend.from, moodBlend.to, e);
      if (k >= 1) {
        currentShownMood = moodBlend.to;
        moodBlend = null;
      }
    }
    life.update(dt, LIFE_CENTER);
    collector.flush(time);
    updateCamera(time);
  }

  function render() {
    post.render(time);
  }

  function frame(now: number) {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    if (!running || !inView) {
      last = now;
      return;
    }
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    acc += dt;
    let guard = 0;
    while (acc >= FIXED && guard < 6) {
      step(FIXED);
      acc -= FIXED;
      guard++;
    }
    if (guard >= 6) acc = 0;
    render();
  }

  function resize() {
    const w = Math.max(280, container.clientWidth || initW);
    const h = Math.max(240, container.clientHeight || initH);
    aspect = w / h;
    renderer.setPixelRatio(getDpr());
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    post.setSize(w, h);
    updateCamera(time);
    if (running) render();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const io = new IntersectionObserver(
    (entries) => {
      inView = entries[0]?.isIntersecting ?? true;
    },
    { rootMargin: '120px 0px' },
  );
  io.observe(container);

  const onVisibility = () => {
    if (!document.hidden) last = performance.now();
  };
  document.addEventListener('visibilitychange', onVisibility);

  // start the world folded, then open it with a gentle ripple
  setOpen(false, true);
  updateCamera(0);
  render();
  renderer.compile?.(scene, camera);

  running = true;
  last = performance.now();
  raf = requestAnimationFrame(frame);
  const buildMs = Math.round(performance.now() - T0);
  const info = { cards: hinges.length, buildMs, nodes: hinges.length };

  // opening happens just after first paint
  window.setTimeout(() => {
    if (disposed) return;
    setOpen(true);
  }, 420);

  options.onReady?.(info);

  const api: PaperStage = {
    setOpen,
    isOpen: () => open,
    toggle: () => {
      unlockAudio();
      setOpen(!open);
    },
    setMood: (m, instant = false) => setMood(m, instant),
    currentMood: () => mood,
    setOrbit: (on) => {
      orbitOn = on;
    },
    isOrbiting: () => orbitOn,
    setMuted: (m) => {
      muted = m;
      sfx.setMuted(m);
    },
    setSoundEnabled: (on) => {
      muted = !on;
      sfx.setMuted(muted);
      if (on) unlockAudio();
    },
    playPaperSound: (preset = 'warm', size = 0.55, up = true) => {
      unlockAudio();
      sfx.flap({ preset, size, up, seed: Math.floor(performance.now()) & 0xffff, distance: 0 });
    },
    resetView: () => {
      drag.targetYaw = 0;
      drag.targetPitch = 0;
    },
    restart: () => {
      time = 0;
      for (const h of hinges) h.reset(0);
      collector.reset();
      life.reset(LIFE_CENTER);
      setOpen(true);
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('dblclick', onDoubleClick);
      sfx.dispose();
      renderer.dispose();
      canvas.remove();
    },
    getInfo: () => ({ ...info, ready: true }),
    unlockAudio,
    play: () => { running = true; last = performance.now(); },
    pause: () => { running = false; },
  };

  // debugging / review hook (safe in production too, tiny surface)
  (window as any).__paperStage = {
    api,
    info,
    hinges,
    setOpen,
    setMood,
    step(seconds: number, fps = 60) {
      for (let i = 0; i < Math.round(seconds * fps); i++) step(1 / fps);
      render();
    },
    settle(m: MoodName = mood) {
      setMood(m, true);
      setOpen(true, true);
      for (let i = 0; i < 12; i++) step(1 / 30);
      render();
    },
  };

  return api;
}