// 纸上山海 · 折叠剧场 — an original pop-up world built for the Papercraft showcase.
// Palette, prints, silhouettes and mechanisms are designed for this brief (blue-green Chinese landscape, cinnabar,
// gilt paper, carved jade ground), built with the papercraft kit: crossed cards, folded prisms, an open railing
// bridge and layered mountain sails.
import * as THREE from 'three';
import {
  drawnPiece,
  draw2 as D,
  shape,
  rng,
  pathLine,
} from '../vendor/papercraft/paperkit-2d.js';
import { prismFold, platform } from '../vendor/papercraft/paperkit-3d.js';
import type { WorldContext, WorldRuntime } from './types';

const SPEC_CACHE = new Map<string, any>();
function cachedSpec(key: string, make: () => any): any {
  let hit = SPEC_CACHE.get(key);
  if (!hit) {
    hit = make();
    SPEC_CACHE.set(key, hit);
  }
  return hit;
}

function ellPath(cx: number, cy: number, rx: number, ry: number, rot = 0) {
  const p = new Path2D();
  p.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
  return p;
}

function unionOf(build: (p: Path2D) => void) {
  const p = new Path2D();
  build(p);
  return p;
}

function flower(g: any, x: number, y: number, r: number, petal: string, center: string) {
  const p = new Path2D();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    p.moveTo(x + Math.cos(a) * r * 0.62 + r * 0.46, y + Math.sin(a) * r * 0.62);
    p.ellipse(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.46, r * 0.36, a, 0, Math.PI * 2);
  }
  g.fillStyle = petal;
  g.fill(p);
  g.fillStyle = center;
  g.beginPath();
  g.arc(x, y, r * 0.24, 0, Math.PI * 2);
  g.fill();
}

/* ---------------------------------------------------------------------------------------------------------------
 * Printed ground
 * ------------------------------------------------------------------------------------------------------------- */

function drawGround(ctx: WorldContext) {
  ctx.printGround(
    (g) => {
      const q = g.rnd;
      g.washes(['#7fa999', '#c6c69b', '#e3d6b1', '#6d9c9e'], {
        scales: [[34, 64, 200, 0.26], [118, 40, 120, 0.16], [230, 14, 38, 0.1]],
      });

      // soft mossy garden beds under the two groves and behind the pagoda
      const beds: Array<[number, number, number, number, string, number]> = [
        [-10.4, -5.8, 6.8, 5.0, '91,139,120', 0.5],
        [9.4, -5.4, 6.6, 4.6, '95,143,122', 0.44],
        [8.0, -8.9, 4.9, 3.5, '230,216,178', 0.7],
        [-6.2, 5.0, 4.2, 3.0, '102,148,123', 0.42],
        [7.4, 3.6, 4.0, 2.8, '98,144,124', 0.42],
        [-12.4, 7.8, 5.4, 3.8, '92,137,116', 0.44],
        [12.6, 8.4, 4.8, 3.6, '96,140,118', 0.4],
      ];
      const bg = g.g;
      beds.forEach(([cx, cz, rx, rz, rgb, a]) => {
        bg.save();
        bg.translate(g.X(cx), g.Z(cz));
        bg.scale(1, rz / rx);
        const rad = rx * g.ppu;
        const gr = bg.createRadialGradient(0, 0, rad * 0.2, 0, 0, rad);
        gr.addColorStop(0, `rgba(${rgb},${a})`);
        gr.addColorStop(0.62, `rgba(${rgb},${a * 0.82})`);
        gr.addColorStop(0.86, `rgba(${rgb},${a * 0.36})`);
        gr.addColorStop(1, `rgba(${rgb},0)`);
        bg.fillStyle = gr;
        bg.beginPath();
        bg.arc(0, 0, rad, 0, Math.PI * 2);
        bg.fill();
        bg.restore();
      });

      // stone-paved court around the pagoda
      const px = g.X(8.0);
      const pz = g.Z(-8.8);
      const gg = g.g;
      gg.save();
      gg.fillStyle = 'rgba(240,227,195,0.82)';
      gg.beginPath();
      gg.ellipse(px, pz, 3.55 * g.ppu, 2.55 * g.ppu, 0, 0, Math.PI * 2);
      gg.fill();
      gg.strokeStyle = 'rgba(67,75,58,0.28)';
      gg.lineWidth = 0.07 * g.ppu;
      for (let ring = 0.38; ring <= 1.01; ring += 0.31) {
        gg.beginPath();
        gg.ellipse(px, pz, 3.55 * g.ppu * ring, 2.55 * g.ppu * ring, 0, 0, Math.PI * 2);
        gg.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        gg.beginPath();
        gg.moveTo(px + Math.cos(a) * 1.1 * g.ppu, pz + Math.sin(a) * 0.78 * g.ppu);
        gg.lineTo(px + Math.cos(a) * 3.5 * g.ppu, pz + Math.sin(a) * 2.5 * g.ppu);
        gg.stroke();
      }
      gg.restore();

      // winding stream printed into the page
      const riverLine = pathLine(
        [[12.5, -18], [7.8, -10.2], [3.8, -2.6], [0.5, 3.1], [-2.4, 8.0], [-4.2, 15.2], [-5.0, 21]],
        { step: 0.6 },
      );
      const half = (t: number) => 1.35 + 1.55 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t * 0.94 + 0.05))), 0.7);
      const river = g.bandOf(riverLine.pts, half);
      const waterAt = g.water(river, {
        colors: ['#6aa7a5', '#2b6f79'],
        rim: '#ebdfc0',
        deepPts: g.bandOf(riverLine.pts, (t: number) => half(t) * 0.54),
        flow: 1.88,
        foam: 'rgba(247,239,214,0.6)',
        markColor: 'rgba(247,240,216,0.72)',
        density: 1.15,
      });

      // cream walking lane from the right bank, across the bridge, to the pagoda court
      const lane = pathLine(
        [[2.6, 23], [2.3, 15.5], [2.0, 10.5], [1.65, 7.0], [1.05, 5.0], [0.75, 3.0], [1.3, 0.6], [2.8, -1.3], [4.5, -3.3], [6.2, -5.7], [7.3, -7.7]],
        { step: 0.45 },
      );
      g.torn(g.bandOf(lane.pts, (t: number) => 0.94 - 0.28 * t), 'rgba(244,231,199,0.9)', 'rgba(255,249,232,0.62)');
      // a second small lane from the bridge's left end through the left grove to the pavilion
      const lane2 = pathLine([[-2.5, 4.45], [-4.7, 4.0], [-6.5, 2.6], [-7.6, 0.0], [-7.8, -3.6], [-7.1, -7.0]], { step: 0.5 });
      g.torn(g.bandOf(lane2.pts, 0.5), 'rgba(240,226,193,0.78)', 'rgba(255,249,232,0.55)');

      // stepping stones near the bridge and lotus pond
      for (let i = 0; i < 11; i++) {
        const a = i * 1.71;
        const sx = 0.9 + Math.cos(a) * 2.1;
        const sz = 4.2 + Math.sin(a) * 0.7 - 1.2 + (i % 3) * 0.35;
        if (waterAt(sx, sz)) continue;
        gg.save();
        gg.fillStyle = 'rgba(247,238,214,0.42)';
        gg.beginPath();
        gg.ellipse(g.X(sx), g.Z(sz), (0.26 + (i % 3) * 0.05) * g.ppu, 0.18 * g.ppu, 0.2, 0, Math.PI * 2);
        gg.fill();
        gg.restore();
      }

      // printed ripples & wind strokes in open water
      gg.save();
      gg.strokeStyle = 'rgba(246,239,217,0.55)';
      gg.lineWidth = 1.6;
      gg.lineCap = 'round';
      for (let i = 0; i < 15; i++) {
        const sx = -1.6 + q() * 6.4;
        const sz = -2.6 + q() * 9.5;
        if (!waterAt(sx, sz)) continue;
        const r = (0.35 + q() * 0.4) * g.ppu;
        gg.beginPath();
        gg.arc(g.X(sx), g.Z(sz), r, Math.PI * 1.1, Math.PI * 1.9);
        gg.stroke();
      }
      gg.restore();

      // sparse drifts of petals, grass ticks and gold dust (clustered, never a stamp)
      g.drifts(
        (x: number, y: number) => {
          const kind = q();
          gg.save();
          if (kind < 0.48) {
            gg.fillStyle = q() < 0.5 ? 'rgba(238,152,140,0.55)' : 'rgba(246,216,174,0.55)';
            gg.beginPath();
            gg.ellipse(x, y, 2.1 + q() * 2.4, 1.0 + q() * 1.2, q() * 6.28, 0, Math.PI * 2);
            gg.fill();
          } else if (kind < 0.86) {
            gg.strokeStyle = 'rgba(64,109,84,0.5)';
            gg.lineWidth = 1.35;
            gg.lineCap = 'round';
            for (let k = -1; k <= 1; k++) {
              gg.beginPath();
              gg.moveTo(x, y);
              gg.lineTo(x + k * 2.6 + (q() - 0.5) * 1.6, y - 4.6 - q() * 2.4);
              gg.stroke();
            }
          } else {
            gg.fillStyle = 'rgba(226,177,73,0.55)';
            gg.beginPath();
            gg.arc(x, y, 1.5 + q() * 1.1, 0, Math.PI * 2);
            gg.fill();
          }
          gg.restore();
        },
        { n: 5200, inside: 0.58, outside: 0.007, threshold: 0.67 },
      );

      // a few large hand-printed cloud-scroll ornaments on the open sheet
      const scroll = (wx: number, wz: number, s: number, col: string, lw: number) => {
        gg.save();
        gg.strokeStyle = col;
        gg.lineWidth = lw * g.ppu;
        gg.lineCap = 'round';
        gg.beginPath();
        gg.moveTo(g.X(wx - s), g.Z(wz));
        gg.bezierCurveTo(g.X(wx - s * 0.5), g.Z(wz - s * 0.42), g.X(wx - s * 0.1), g.Z(wz + s * 0.28), g.X(wx + s * 0.36), g.Z(wz - s * 0.02));
        gg.bezierCurveTo(g.X(wx + s * 0.8), g.Z(wz - s * 0.34), g.X(wx + s * 0.86), g.Z(wz + s * 0.26), g.X(wx + s * 0.45), g.Z(wz + s * 0.22));
        gg.stroke();
        gg.restore();
      };
      scroll(-13.8, 2.2, 2.6, 'rgba(247,238,215,0.34)', 0.16);
      scroll(12.8, 5.4, 2.2, 'rgba(247,238,215,0.3)', 0.15);
      scroll(-1.6, 11.2, 2.5, 'rgba(248,239,218,0.32)', 0.15);
    },
    { ppu: 15, seed: 33 },
  );
}

/* ---------------------------------------------------------------------------------------------------------------
 * Layered mountain sails
 * ------------------------------------------------------------------------------------------------------------- */

const PEAKS = [
  { bottom: '#3e7c75', top: '#1f4b53', band1: '#4c8d82', band2: '#66a08f', low: '#82b49f', crest: '#e2aa45', cloud: '#f4e8d0', cloudShade: '#bdd2c4', pine: '#1d4742', swirl: '#e0a846', shadow: '#163d48' },
  { bottom: '#4a897f', top: '#265860', band1: '#5a998b', band2: '#75ac99', low: '#92c0a8', crest: '#ebbb58', cloud: '#f7ecd6', cloudShade: '#c9dbcc', pine: '#26554c', swirl: '#e6b14d', shadow: '#1c4852' },
  { bottom: '#5d988c', top: '#316a6d', band1: '#6ba697', band2: '#87baa5', low: '#a3cdb5', crest: '#f1c96c', cloud: '#faf0dd', cloudShade: '#d5e3d4', pine: '#326356', swirl: '#edbd60', shadow: '#27565c' },
  { bottom: '#79ad9d', top: '#417e7d', band1: '#89bba8', band2: '#a0cbb6', low: '#b9dbc7', crest: '#f6d783', cloud: '#fff6e6', cloudShade: '#dfebe0', pine: '#48776a', swirl: '#f2cb75', shadow: '#3a6d6c' },
];

function peakSpec(_seed: number, w: number, h: number, peaks: Array<[number, number, number]>) {
  const raw = (u: number) => {
    let m = 0;
    for (const [u0, hh, s] of peaks) {
      const v = hh * Math.exp(-Math.pow((u - u0) / s, 2) * 1.35);
      if (v > m) m = v;
    }
    return m;
  };
  const top = (x: number) => {
    const u = Math.min(1, Math.max(0, x / w + 0.5));
    const edge = Math.pow(Math.sin(Math.PI * Math.min(0.5, Math.min(u, 1 - u) * 3.0)), 0.5);
    return h * (0.2 + 0.8 * raw(u) * (0.56 + 0.44 * edge));
  };
  const pts: number[][] = [[-w / 2, 0]];
  const N = 76;
  for (let i = 0; i <= N; i++) {
    const x = -w / 2 + (i / N) * w;
    pts.push([x, top(x)]);
  }
  pts.push([w / 2, 0]);
  return { pts, top };
}

function peakPaint(w: number, h: number, top: (x: number) => number, pal: (typeof PEAKS)[number], seed: number) {
  return (P: any) => {
    P.gradient(pal.bottom, pal.top, 0);
    P.felt(0.62);
    const xs: number[] = [];
    for (let i = 0; i <= 52; i++) xs.push(-w / 2 + (i / 52) * w);
    const band = (offTop: number, offBot: number, phase = 0) => {
      const p = new Path2D();
      xs.forEach((x, i) => {
        const y = top(x) - offTop * h - 0.018 * h * Math.sin(x * 0.82 + phase + seed);
        if (i) p.lineTo(x, y);
        else p.moveTo(x, y);
      });
      for (let i = xs.length - 1; i >= 0; i--) {
        const x = xs[i];
        p.lineTo(x, Math.max(0, top(x) - offBot * h - 0.022 * h * Math.cos(x * 0.7 + phase + seed * 0.6)));
      }
      p.closePath();
      return p;
    };
    const lay = { depth: 0.78, shadow: 0.85, lip: 0.95, shade: 0.9 };
    // crown cap, then two escarpment bands and a soft low skirt
    P.layer(band(0.585, 1.35, 0.5), pal.low, lay);
    P.layer(band(0.38, 0.66, 1.3), pal.band2, { ...lay, depth: 0.72 });
    P.layer(band(0.165, 0.44, 2.2), pal.band1, { ...lay, depth: 0.68 });
    P.layer(band(-0.014, 0.215, 3.0), pal.crest, { ...lay, depth: 0.64, rim: 0.16, lip: 1.15 });
    // dark east-facing ridge shadow on the main summit
    const r = rng(seed);
    const facets = [0.08, 0.26, 0.14];
    facets.forEach((u0, idx) => {
      const x0 = (u0 - 0.5) * w + (r() - 0.5) * 0.5;
      const x1 = x0 + (0.11 + idx * 0.025) * w;
      const xm = (x0 + x1) / 2 + 0.015 * w;
      const p = new Path2D();
      const N = 16;
      for (let i = 0; i <= N; i++) {
        const x = xm + (x1 - xm) * (i / N);
        const y = top(x) - 0.03 * h;
        if (i) p.lineTo(x, y);
        else p.moveTo(x, y);
      }
      for (let i = N; i >= 0; i--) {
        const x = x0 + (xm - x0) * (i / N);
        const y = Math.max(h * 0.18, top(x) - (0.235 + 0.05 * idx) * h - 0.04 * h * Math.sin(x * 1.3));
        p.lineTo(x, y);
      }
      p.closePath();
      P.layer(p, pal.shadow, { depth: 0.55, shadow: 0.5, lip: 0.55, shade: 0.8, alpha: idx === 0 ? 0.9 : 0.55 });
    });

    // cloud bands curled in front of the slopes
    const cloudCenters: Array<[number, number, number]> = [
      [-0.26 + (r() - 0.5) * 0.08, 0.34 + r() * 0.06, 0.78],
      [0.22 + (r() - 0.5) * 0.08, 0.27 + r() * 0.05, 0.66],
    ];
    for (const [u, v, s] of cloudCenters) {
      const cx = u * w;
      const cy = top(cx) - v * h;
      const al = s * 1.05;
      const under = unionOf((p) => {
        p.ellipse(cx - al * 0.6, cy - 0.02 * h, al * 0.52, al * 0.3, 0, 0, 6.3);
        p.ellipse(cx + al * 0.1, cy + 0.01 * h, al * 0.6, al * 0.34, 0, 0, 6.3);
        p.ellipse(cx + al * 0.72, cy - 0.03 * h, al * 0.4, al * 0.25, 0, 0, 6.3);
        p.rect(cx - al * 0.95, cy - al * 0.15, al * 1.85, al * 0.25);
      });
      P.layer(under, pal.cloudShade, { depth: 0.62, shadow: 0.7, lip: 0.6, shade: 0.7 });
      const topC = unionOf((p) => {
        p.ellipse(cx - al * 0.62, cy + al * 0.08, al * 0.44, al * 0.26, 0, 0, 6.3);
        p.ellipse(cx + al * 0.04, cy + al * 0.11, al * 0.56, al * 0.31, 0, 0, 6.3);
        p.ellipse(cx + al * 0.66, cy + al * 0.04, al * 0.38, al * 0.23, 0, 0, 6.3);
        p.rect(cx - al * 0.95, cy - al * 0.04, al * 1.8, al * 0.2);
      });
      P.layer(topC, pal.cloud, { depth: 0.58, shadow: 0.7, lip: 1, shade: 0.8 });
      // gold spiral curl on the cloud
      P.layer(
        (mg: any) => {
          mg.lineWidth = al * 0.115;
          mg.beginPath();
          mg.arc(cx + al * 0.02, cy + al * 0.06, al * 0.2, Math.PI * 0.2, Math.PI * 1.65);
          mg.stroke();
          mg.beginPath();
          mg.arc(cx + al * 0.54, cy - al * 0.01, al * 0.13, Math.PI * 0.2, Math.PI * 1.6);
          mg.stroke();
        },
        pal.swirl,
        { depth: 0.45, shadow: 0.45, lip: 0.7, shade: 0.6 },
      );
    }

    // ridge pine clusters and a few gold crest trees
    const pts = [-0.31, -0.06, 0.2, 0.34];
    pts.forEach((u, i) => {
      const cx = u * w + (r() - 0.5) * 0.5;
      const cy = top(cx) - 0.055 * h;
      if (cy < 0.25 * h) return;
      const s = 1 + (i % 2) * 0.22;
      const pines = unionOf((p) => {
        p.ellipse(cx, cy + 0.02 * h * s, 0.34 * s, 0.22 * s, 0, 0, 6.3);
        p.ellipse(cx - 0.3 * s, cy, 0.25 * s, 0.17 * s, 0, 0, 6.3);
        p.ellipse(cx + 0.3 * s, cy - 0.01 * h, 0.24 * s, 0.16 * s, 0, 0, 6.3);
        p.ellipse(cx + 0.02 * s, cy + 0.13 * h * s, 0.22 * s, 0.16 * s, 0, 0, 6.3);
      });
      P.layer(pines, pal.pine, { depth: 0.48, shadow: 0.5, lip: 0.6, shade: 0.8 });
      const dot = unionOf((p) => {
        p.ellipse(cx - 0.3 * s, cy - 0.05 * h, 0.05 * h, 0.05 * h, 0, 0, 6.3);
        p.ellipse(cx + 0.32 * s, cy - 0.05 * h, 0.045 * h, 0.045 * h, 0, 0, 6.3);
      });
      P.layer(dot, pal.swirl, { depth: 0.36, shadow: 0.4, lip: 0.6, shade: 0.6 });
    });

    P.innerShade(pal.shadow, { alpha: 0.24, blurPx: 9 });
    P.marks('dot', { color: '#1a3030', alpha: 0.1, size: 0.026, density: 0.35 });
  };
}

function addHillStack(
  ctx: WorldContext,
  layers: Array<{ x: number; z: number; w: number; h: number; seed: number; peaks: Array<[number, number, number]>; pal: number }>,
) {
  layers.forEach((L) => {
    const { pts, top } = peakSpec(L.seed, L.w, L.h, L.peaks);
    ctx.addPopup(pts, peakPaint(L.w, L.h, top, PEAKS[L.pal], L.seed), { x: L.x, z: L.z, yaw: 0, res: 0.92 });
  });
}

/* ---------------------------------------------------------------------------------------------------------------
 * Layered cloud bank
 * ------------------------------------------------------------------------------------------------------------- */

function cloudSpec(seed: number, w: number, h: number) {
  const pts = shape.cloud(rng(seed), { w, h, puffs: 5 });
  const paint = (P: any) => {
    const { x0, x1, y0, y1 } = P.box;
    const W = x1 - x0;
    const H = y1 - y0;
    P.gradient('#f7ecd5', '#ead8b7', 0);
    P.felt(0.58);
    const r = rng(seed + 4);
    const lay = { depth: 0.72, shadow: 0.8, lip: 1, shade: 0.85 };
    // jade under-shadow cloud
    const under = unionOf((p) => {
      p.ellipse(x0 + W * 0.28, y0 + H * 0.34, W * 0.2, H * 0.2, 0, 0, 6.3);
      p.ellipse(x0 + W * 0.53, y0 + H * 0.4, W * 0.24, H * 0.24, 0, 0, 6.3);
      p.ellipse(x0 + W * 0.76, y0 + H * 0.3, W * 0.16, H * 0.17, 0, 0, 6.3);
      p.rect(x0 + W * 0.08, y0 + H * 0.1, W * 0.82, H * 0.16);
    });
    P.layer(under, '#b7cfc3', lay);
    // cream puffs
    for (let i = 0; i < 5; i++) {
      const cx = x0 + W * (0.2 + i * 0.155 + (r() - 0.5) * 0.04);
      const cy = y0 + H * (0.28 + Math.sin((i + 1) * 1.4) * 0.1 + r() * 0.05);
      const rx = W * (0.13 + r() * 0.045);
      const ry = H * (0.18 + r() * 0.06);
      P.layer(ellPath(cx, cy, rx, ry), i % 2 ? '#fbf2df' : '#f4e6cc', { ...lay, depth: 0.6 });
    }
    // curl ribbons
    for (let i = 0; i < 3; i++) {
      const cx = x0 + W * (0.28 + i * 0.22);
      const cy = y0 + H * (0.34 + (i % 2) * 0.1);
      P.layer(
        (mg: any) => {
          mg.lineWidth = Math.min(W, H) * 0.052;
          mg.beginPath();
          mg.arc(cx, cy, Math.min(W, H) * 0.085, Math.PI * 0.2, Math.PI * 1.7);
          mg.stroke();
        },
        i === 1 ? '#e2ad49' : '#739f95',
        { ...lay, depth: 0.45 },
      );
    }
    // three cinnabar dots
    for (let i = 0; i < 3; i++) {
      P.layer(ellPath(x0 + W * (0.2 + i * 0.055), y0 + H * 0.58, 0.085, 0.085), i === 1 ? '#cf4b2e' : '#e3ad47', { ...lay, depth: 0.42 });
    }
    P.innerShade('#5b6e64', { alpha: 0.24, blurPx: 8 });
  };
  return { pts, paint };
}

/* ---------------------------------------------------------------------------------------------------------------
 * Sun disc / moon disc
 * ------------------------------------------------------------------------------------------------------------- */

function addSun(ctx: WorldContext) {
  const cx = 0;
  const cy = 4.7;
  const R = 4.58;
  const pts = shape.radial(rng(5), { cx, cy, rx: R, ry: R, lobes: 16, depth: 0.05, wobble: 0.018, n: 180 });
  const paint = (P: any) => {
    P.gradient('#c6422b', '#a73726', 0);
    P.felt(0.65);
    const lay = { depth: 0.8, shadow: 0.9, lip: 1, shade: 0.95 };
    P.layer(ellPath(cx, cy, R * 0.93, R * 0.93), '#dc8c39', lay);
    P.layer(ellPath(cx, cy, R * 0.87, R * 0.87), '#e8b04b', { ...lay, depth: 0.75 });
    P.layer(ellPath(cx, cy, R * 0.8, R * 0.8), '#d24d2e', { ...lay, depth: 0.72 });
    P.layer(ellPath(cx, cy, R * 0.66, R * 0.66), '#bd3f29', { ...lay, depth: 0.65 });
    // 16 gilt rays around the outer ring
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rx = cx + Math.cos(a) * R * 0.9;
      const ry = cy + Math.sin(a) * R * 0.9;
      const p = unionOf((q) => {
        q.ellipse(rx, ry, 0.34, 0.17, a, 0, Math.PI * 2);
      });
      P.layer(p, i % 2 ? '#f4d98e' : '#de9d3c', { ...lay, depth: 0.56, shadow: 0.7 });
    }
    // inner rays like a cut-paper burst
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const p = new Path2D();
      const r0 = R * 0.2;
      const r1 = R * 0.6;
      const w = 0.2;
      p.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      p.lineTo(cx + Math.cos(a - w) * r1, cy + Math.sin(a - w) * r1);
      p.lineTo(cx + Math.cos(a + w) * r1, cy + Math.sin(a + w) * r1);
      p.closePath();
      P.layer(p, '#e2a642', { ...lay, depth: 0.5, shadow: 0.6 });
    }
    P.layer(ellPath(cx, cy, R * 0.2, R * 0.2), '#f2d17f', { ...lay, depth: 0.55 });
    // cloud scroll banding across the lower face
    const cloud = unionOf((p) => {
      p.ellipse(cx - 1.35, cy - 1.85, 0.72, 0.42, 0.1, 0, 6.3);
      p.ellipse(cx - 0.5, cy - 2.02, 0.86, 0.5, -0.05, 0, 6.3);
      p.ellipse(cx + 0.55, cy - 1.93, 0.68, 0.42, -0.1, 0, 6.3);
      p.ellipse(cx + 1.35, cy - 1.78, 0.52, 0.32, -0.2, 0, 6.3);
    });
    P.layer(cloud, '#f6e8cd', { ...lay, depth: 0.62, shadow: 0.8 });
    const swirl = (mg: any) => {
      mg.lineWidth = 0.18;
      mg.beginPath();
      mg.arc(cx - 0.5, cy - 2.0, 0.3, Math.PI * 0.15, Math.PI * 1.6);
      mg.stroke();
      mg.beginPath();
      mg.arc(cx + 0.62, cy - 1.92, 0.22, Math.PI * 0.2, Math.PI * 1.6);
      mg.stroke();
    };
    P.layer(swirl, '#d4754c', { ...lay, depth: 0.42, shadow: 0.5 });
    P.innerShade('#5a2017', { alpha: 0.25, blurPx: 10 });
    P.rim({ width: 0.022 * 10, light: [-0.55, 0.83] });
  };
  ctx.addPopup(pts, paint, { x: -3.2, z: -21.2, yaw: 0, scale: 1.0, res: 0.86, order: 8.5 });
}

/* ---------------------------------------------------------------------------------------------------------------
 * Pagoda, pavilion, bridge
 * ------------------------------------------------------------------------------------------------------------- */

function pagodaWallPaint(P: any) {
  const { x0, x1, y0, y1 } = P.box;
  const w = x1 - x0;
  const h = y1 - y0;
  P.gradient('#c94d31', '#aa3a29', 0);
  P.felt(0.62);
  P.parts((g: any, ink: any) => {
    g.fillStyle = ink('#214f57');
    g.beginPath();
    g.roundRect(x0, y0, w, h * 0.135, 0.03);
    g.fill();
    g.fillStyle = ink('#e1a843');
    g.beginPath();
    g.roundRect(x0, y0 + h * 0.108, w, h * 0.036, 0.02);
    g.fill();
    g.fillStyle = ink('#1e4b53');
    g.beginPath();
    g.roundRect(x0, y1 - h * 0.135, w, h * 0.135, 0.03);
    g.fill();
    for (let i = 0; i < 4; i++) {
      g.fillStyle = ink(i % 2 ? '#e6b34c' : '#f3d584');
      D.rect(g, x0 + w * (0.11 + i * 0.205), y1 - h * 0.1, w * 0.055, h * 0.055, 0.02);
    }
    g.fillStyle = ink('#7f2f28');
    g.beginPath();
    g.roundRect(x0, y0 + h * 0.135, w * 0.115, h * 0.73, 0.04);
    g.fill();
    g.beginPath();
    g.roundRect(x1 - w * 0.115, y0 + h * 0.135, w * 0.115, h * 0.73, 0.04);
    g.fill();
    g.fillStyle = ink('#e8b44c');
    g.beginPath();
    g.roundRect(x0 + w * 0.018, y0 + h * 0.16, w * 0.055, h * 0.15, 0.03);
    g.fill();
    g.beginPath();
    g.roundRect(x1 - w * 0.073, y0 + h * 0.16, w * 0.055, h * 0.15, 0.03);
    g.fill();
    // cloud-collar brackets in the upper corners
    g.fillStyle = ink('#f1d17e');
    D.ell(g, x0 + w * 0.22, y1 - h * 0.18, w * 0.085, h * 0.048);
    D.ell(g, x0 + w * 0.32, y1 - h * 0.19, w * 0.065, h * 0.038);
    D.ell(g, x1 - w * 0.22, y1 - h * 0.18, w * 0.085, h * 0.048);
    D.ell(g, x1 - w * 0.32, y1 - h * 0.19, w * 0.065, h * 0.038);
    // window frame + glowing lattice
    g.fillStyle = ink('#e6b149');
    g.beginPath();
    g.roundRect(-w * 0.31, y0 + h * 0.235, w * 0.62, h * 0.53, 0.16);
    g.fill();
    g.fillStyle = ink('#e64626');
    g.beginPath();
    g.roundRect(-w * 0.365, y0 + h * 0.52, w * 0.09, h * 0.06, 0.025);
    g.fill();
    g.fillStyle = ink('#183f48');
    g.beginPath();
    g.roundRect(-w * 0.25, y0 + h * 0.275, w * 0.5, h * 0.45, 0.12);
    g.fill();
    g.fillStyle = ink('#f2dcae');
    D.rect(g, -w * 0.025, y0 + h * 0.28, w * 0.05, h * 0.44, 0.025);
    for (let i = 0; i < 3; i++) D.rect(g, -w * 0.24, y0 + h * (0.355 + i * 0.115), w * 0.48, h * 0.03, 0.018);
  });
  P.glow((gc: any) => {
    gc.beginPath();
    gc.roundRect(-w * 0.25, y0 + h * 0.275, w * 0.5, h * 0.45, 0.12);
    gc.fill();
    gc.beginPath();
    gc.roundRect(-w * 0.365, y0 + h * 0.52, w * 0.09, h * 0.06, 0.025);
    gc.fill();
  });
  P.innerShade('#3c1b15', { alpha: 0.26, blurPx: 7 });
}

function pagodaLidPaint(P: any) {
  const { x0, x1, y0, y1 } = P.box;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const R = Math.min(x1 - x0, y1 - y0) / 2;
  P.gradient('#2d6a6b', '#1c4852', 0);
  P.felt(0.6);
  const lay = { depth: 0.7, shadow: 0.8, lip: 0.9, shade: 0.9 };
  P.layer(ellPath(cx, cy, R * 0.9, R * 0.9), '#3f8179', lay);
  P.layer(ellPath(cx, cy, R * 0.75, R * 0.75), '#e7b34c', { ...lay, depth: 0.55 });
  P.layer(ellPath(cx, cy, R * 0.67, R * 0.67), '#26585f', { ...lay, depth: 0.55 });
  P.layer(ellPath(cx, cy, R * 0.5, R * 0.5), '#c94c30', { ...lay, depth: 0.45 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    P.layer(
      (mg: any) => {
        mg.lineWidth = 0.1;
        mg.beginPath();
        mg.moveTo(cx + Math.cos(a) * R * 0.58, cy + Math.sin(a) * R * 0.58);
        mg.lineTo(cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.9);
        mg.stroke();
      },
      '#ecc06a',
      { ...lay, depth: 0.4, shadow: 0.5 },
    );
  }
  P.marks('scale', { color: '#a8d2bf', alpha: 0.34, size: 0.115, density: 1.1, width: 1.2 });
  P.innerShade('#0e2d35', { alpha: 0.3, blurPx: 9 });
}

function pyramidRoofPaint(mode: 'pagoda' | 'pavilion') {
  return (P: any) => {
    const { x0, x1, y0, y1 } = P.box;
    const cx = (x0 + x1) / 2;
    const H = y1 - y0;
    const W = x1 - x0;
    if (mode === 'pagoda') {
      P.gradient('#2f6d6d', '#173f49', 0);
      P.felt(0.6);
      const lay = { depth: 0.72, shadow: 0.8, lip: 0.95, shade: 0.9 };
      P.layer(
        unionOf((p) => {
          p.moveTo(cx, y1 - H * 0.08);
          p.lineTo(x1 - W * 0.03, y0 + H * 0.06);
          p.lineTo(cx, y0);
          p.closePath();
        }),
        '#18414b',
        { ...lay, depth: 0.6 },
      );
      P.layer(
        unionOf((p) => {
          p.moveTo(cx, y1 - H * 0.08);
          p.lineTo(cx, y0);
          p.lineTo(x0 + W * 0.03, y0 + H * 0.06);
          p.closePath();
        }),
        '#3d8178',
        { ...lay, depth: 0.6 },
      );
      // flared eave scallop row
      const n = 9;
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        const x = x0 + u * W;
        const rr = W * (0.075 - 0.02 * Math.abs(u - 0.5));
        const p = unionOf((q) => {
          q.ellipse(x, y0 + H * 0.075, rr, rr * 1.15, 0, 0, Math.PI * 2);
        });
        P.layer(p, i % 2 ? '#f2dfb5' : '#e5b24a', { ...lay, depth: 0.52, shadow: 0.65 });
        P.layer(ellPath(x, y0 + H * 0.07, rr * 0.42, rr * 0.48), '#c6472c', { ...lay, depth: 0.38, shadow: 0.45 });
      }
      // gilded ribs from the finial to the eaves
      for (let i = 1; i <= 3; i++) {
        const t = i / 4;
        P.layer(
          (mg: any) => {
            mg.lineWidth = 0.095;
            mg.beginPath();
            mg.moveTo(cx, y1 - H * 0.12);
            mg.quadraticCurveTo(cx + (t - 0.5) * W * 0.6, y0 + H * 0.5, x0 + W * (0.12 + t * 0.76), y0 + H * 0.14);
            mg.stroke();
          },
          '#e8b64e',
          { ...lay, depth: 0.42, shadow: 0.5 },
        );
      }
      P.layer(ellPath(cx, y1 - H * 0.1, W * 0.065, H * 0.055), '#e8b64e', { ...lay, depth: 0.5 });
      P.layer(ellPath(cx, y1 - H * 0.215, W * 0.05, H * 0.055), '#c6472c', { ...lay, depth: 0.5 });
      P.layer(ellPath(cx, y1 - H * 0.305, W * 0.032, H * 0.045), '#f3d584', { ...lay, depth: 0.45 });
      P.marks('scale', { color: '#a9d3c0', alpha: 0.32, size: 0.13, density: 1.3, width: 1.3 });
      P.rim({ width: 0.028 * W, light: [-0.55, 0.83] });
    } else {
      P.gradient('#d75934', '#ad3b28', 0);
      P.felt(0.62);
      const lay = { depth: 0.72, shadow: 0.8, lip: 0.95, shade: 0.9 };
      P.layer(
        unionOf((p) => {
          p.moveTo(cx, y1 - H * 0.06);
          p.lineTo(x1 - W * 0.03, y0 + H * 0.06);
          p.lineTo(cx, y0);
          p.closePath();
        }),
        '#a73a28',
        { ...lay, depth: 0.58 },
      );
      P.layer(
        unionOf((p) => {
          p.moveTo(cx, y1 - H * 0.06);
          p.lineTo(cx, y0);
          p.lineTo(x0 + W * 0.03, y0 + H * 0.06);
          p.closePath();
        }),
        '#e06f44',
        { ...lay, depth: 0.58 },
      );
      const n = 7;
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        const x = x0 + u * W;
        const rr = W * (0.085 - 0.022 * Math.abs(u - 0.5));
        P.layer(ellPath(x, y0 + H * 0.09, rr, rr * 1.1), i % 2 ? '#f6e2b7' : '#edc465', { ...lay, depth: 0.52, shadow: 0.65 });
        P.layer(ellPath(x, y0 + H * 0.085, rr * 0.4, rr * 0.45), '#2c6868', { ...lay, depth: 0.36, shadow: 0.45 });
      }
      for (let i = 1; i <= 2; i++) {
        const t = i / 3;
        P.layer(
          (mg: any) => {
            mg.lineWidth = 0.1;
            mg.beginPath();
            mg.moveTo(cx, y1 - H * 0.13);
            mg.quadraticCurveTo(cx + (t - 0.5) * W * 0.6, y0 + H * 0.5, x0 + W * (0.14 + t * 0.72), y0 + H * 0.14);
            mg.stroke();
          },
          '#f3d17e',
          { ...lay, depth: 0.42, shadow: 0.5 },
        );
      }
      P.layer(ellPath(cx, y1 - H * 0.11, W * 0.08, H * 0.075), '#efc260', { ...lay, depth: 0.52 });
      P.layer(ellPath(cx, y1 - H * 0.26, W * 0.055, H * 0.06), '#27626a', { ...lay, depth: 0.48 });
      P.marks('scale', { color: '#ffe4b7', alpha: 0.28, size: 0.14, density: 1.15, width: 1.2 });
    }
    P.innerShade('#401911', { alpha: 0.26, blurPx: 8 });
  };
}

function pavilionWallPaint(P: any) {
  const { x0, x1, y0, y1 } = P.box;
  const w = x1 - x0;
  const h = y1 - y0;
  P.gradient('#f1e1bd', '#dfc99d', 0);
  P.felt(0.6);
  P.parts((g: any, ink: any) => {
    g.fillStyle = ink('#275960');
    g.beginPath();
    g.roundRect(x0, y0, w, h * 0.16, 0.03);
    g.fill();
    g.fillStyle = ink('#e0a642');
    g.beginPath();
    g.roundRect(x0, y0 + h * 0.125, w, h * 0.045, 0.02);
    g.fill();
    g.fillStyle = ink('#c4492f');
    g.beginPath();
    g.roundRect(x0, y0 + h * 0.14, w * 0.14, h * 0.72, 0.04);
    g.fill();
    g.beginPath();
    g.roundRect(x1 - w * 0.14, y0 + h * 0.14, w * 0.14, h * 0.72, 0.04);
    g.fill();
    g.fillStyle = ink('#25565d');
    g.beginPath();
    g.roundRect(x0, y1 - h * 0.14, w, h * 0.14, 0.03);
    g.fill();
    // round moon window
    g.fillStyle = ink('#d64f31');
    g.beginPath();
    g.arc(0, y0 + h * 0.52, w * 0.29, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = ink('#e8b54e');
    g.beginPath();
    g.arc(0, y0 + h * 0.52, w * 0.24, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = ink('#173f48');
    g.beginPath();
    g.arc(0, y0 + h * 0.52, w * 0.2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = ink('#f3ddb0');
    D.rect(g, -w * 0.022, y0 + h * 0.34, w * 0.044, h * 0.36, 0.02);
    D.rect(g, -w * 0.18, y0 + h * 0.505, w * 0.36, h * 0.032, 0.018);
    // corner cloud curls
    g.fillStyle = ink('#ee8965');
    D.ell(g, x0 + w * 0.25, y1 - h * 0.2, w * 0.075, h * 0.04);
    D.ell(g, x1 - w * 0.25, y1 - h * 0.2, w * 0.075, h * 0.04);
  });
  P.glow((gc: any) => {
    gc.beginPath();
    gc.arc(0, y0 + h * 0.52, w * 0.2, 0, Math.PI * 2);
    gc.fill();
  });
  P.innerShade('#4b2a18', { alpha: 0.2, blurPx: 7 });
}

function addPagoda(ctx: WorldContext) {
  const paper = ctx.paper;
  const t1 = prismFold(shape.ngon(8, 2.95), {
    h: 2.45,
    roof: 'flat',
    roofH: 0,
    center: true,
    paper,
    seed: 211,
    thickness: 0.085,
    edgeWidth: 0.07,
    print: { pxPerUnit: 28, effects: 1 },
    paints: { wall: pagodaWallPaint, roof: pagodaLidPaint },
  });
  const t2 = prismFold(shape.ngon(8, 1.9), {
    h: 2.1,
    roof: 'pyramid',
    roofH: 2.3,
    center: true,
    paper,
    seed: 231,
    thickness: 0.085,
    edgeWidth: 0.07,
    print: { pxPerUnit: 28, effects: 1 },
    paints: { wall: pagodaWallPaint, roof: pyramidRoofPaint('pagoda') },
  });
  t1.userData.top.add(t2);
  const g = new THREE.Group();
  g.add(t1);
  g.userData.follow = (p: number) => t1.userData.follow(p);
  ctx.addNodePopup(g, 6.9, { x: 8.0, z: -8.8, yaw: -0.2, scale: 1.06, order: 4.0 });
  ctx.addGlow(g);
  ctx.addLamp(6.5, 2.75, -8.2, 1.0, 13);
  ctx.addLamp(9.5, 2.75, -8.1, 1.0, 13);
  ctx.addLamp(8.0, 5.2, -8.3, 0.9, 12);
}

function addPavilion(ctx: WorldContext) {
  const g = prismFold(shape.ngon(6, 1.86), {
    h: 2.05,
    roof: 'pyramid',
    roofH: 1.85,
    center: true,
    paper: ctx.paper,
    seed: 261,
    thickness: 0.085,
    edgeWidth: 0.07,
    print: { pxPerUnit: 28, effects: 1 },
    paints: { wall: pavilionWallPaint, roof: pyramidRoofPaint('pavilion') },
  });
  ctx.addNodePopup(g, 4.0, { x: -7.6, z: -10.0, yaw: 0.3, scale: 1.0, order: 4.5 });
  ctx.addGlow(g);
  ctx.addLamp(-7.6, 2.35, -9.7, 0.85, 11);
}

function bridgeHole(cx: number, y0: number, w: number, h: number) {
  return shape.roundedRect(w, h, 0.12, 5).map(([x, y]: number[]) => [x + cx, y + y0]);
}

function addBridge(ctx: WorldContext) {
  const holes: number[][][] = [];
  const centers = [-1.9, -0.64, 0.64, 1.9];
  centers.forEach((cx) => holes.push(bridgeHole(cx, 0.135, 0.86, 0.355)));
  const facePaint = (P: any) => {
    const { x0, x1, y0, y1 } = P.box;
    const w = x1 - x0;
    const h = y1 - y0;
    P.gradient('#c94c30', '#a13726', 0);
    P.felt(0.62);
    P.parts((g: any, ink: any) => {
      g.fillStyle = ink('#e6b24b');
      g.beginPath();
      g.roundRect(x0, y1 - h * 0.17, w, h * 0.095, 0.03);
      g.fill();
      g.fillStyle = ink('#f2d998');
      for (let i = 0; i < 9; i++) D.rect(g, x0 + w * (0.07 + i * 0.105), y1 - h * 0.145, w * 0.03, h * 0.045, 0.02);
      g.fillStyle = ink('#285c62');
      for (let i = 0; i < 5; i++) {
        const px = x0 + w * (0.06 + i * 0.22);
        D.rect(g, px, y0, w * 0.045, h * 0.22, 0.025);
      }
      g.fillStyle = ink('#f0d28a');
      for (let i = 0; i < 5; i++) {
        const px = x0 + w * (0.06 + i * 0.22);
        D.ell(g, px + w * 0.0225, y0 + h * 0.24, w * 0.04, h * 0.07);
      }
    });
    P.innerShade('#4d1c15', { alpha: 0.22, blurPx: 6 });
  };
  const deckPaint = (P: any) => {
    const { x0, x1, y0, y1 } = P.box;
    const w = x1 - x0;
    const h = y1 - y0;
    const planks = 10;
    P.gradient('#cf9b60', '#b27b48', 0);
    P.felt(0.65);
    P.parts((g: any, ink: any) => {
      for (let i = 0; i < planks; i++) {
        const px = x0 + (i / planks) * w;
        const pw = w / planks;
        if (i % 2 === 0) {
          g.fillStyle = ink(i % 4 === 0 ? '#d9aa70' : '#c9955c');
          D.rect(g, px + 0.018, y0, pw - 0.036, h, 0.02);
        }
      }
      g.fillStyle = ink('#efe0bb');
      D.rect(g, x0, y0, w, h * 0.07, 0.02);
      D.rect(g, x0, y1 - h * 0.07, w, h * 0.07, 0.02);
      for (let i = 0; i <= planks; i++) {
        const px = x0 + (i / planks) * w;
        g.fillStyle = ink('#e9b24c');
        D.ell(g, px, y0 + h * 0.12, 0.04, 0.04);
        D.ell(g, px, y1 - h * 0.12, 0.04, 0.04);
      }
      g.fillStyle = ink('#c84a2f');
      g.beginPath();
      g.roundRect(-w * 0.11, -h * 0.16, w * 0.22, h * 0.32, 0.1);
      g.fill();
      g.fillStyle = ink('#f0cb74');
      D.ell(g, 0, 0, w * 0.062, h * 0.22);
    });
  };
  const bp = platform({
    w: 5.9,
    d: 2.35,
    h: 0.66,
    support: false,
    facePts: shape.roundedRect(5.9, 0.66, 0.1, 5),
    deckPts: shape.roundedRect(5.95, 2.35, 0.42, 6),
    holes: { face: holes },
    paper: ctx.paper,
    seed: 43,
    thickness: 0.085,
    edgeWidth: 0.07,
    print: { pxPerUnit: 28, effects: 1 },
    paints: { face: facePaint, deck: deckPaint },
  });
  ctx.addNodePopup(bp, 0.66, { x: 0.35, z: 4.35, yaw: -0.07, scale: 1.0, rest: 0, order: 3.0 });
}

/* ---------------------------------------------------------------------------------------------------------------
 * Trees, bushes, rocks
 * ------------------------------------------------------------------------------------------------------------- */

function pineSpec(seed: number) {
  const r = rng(seed);
  const j = (k: number) => (r() - 0.5) * k;
  const [pts, paint] = drawnPiece(
    (g: any, ink: any) => {
      // trunk with roots
      g.fillStyle = ink('#6d4327');
      D.poly(g, [[-0.62, 0], [-0.27, 0.05], [-0.14, 1.35], [-0.04, 2.95], [-0.36, 2.95], [-0.45, 1.4]]);
      g.fillStyle = ink('#9a6438');
      D.poly(g, [[-0.41, 0.12], [-0.23, 0.12], [-0.08, 1.62], [-0.18, 1.65]]);
      D.poly(g, [[-0.22, 2.3], [0.42, 2.52], [0.36, 2.74], [-0.26, 2.58]]);
      const pads: Array<[number, number, number, number]> = [
        [-1.18 + j(0.16), 2.92 + j(0.08), 0.82, 0.5],
        [0.12 + j(0.16), 2.66 + j(0.08), 0.98, 0.48],
        [0.72 + j(0.16), 3.32 + j(0.1), 1.14, 0.62],
        [-0.56 + j(0.16), 3.45 + j(0.1), 1.12, 0.62],
        [-0.98 + j(0.16), 4.16 + j(0.08), 0.98, 0.58],
        [0.92 + j(0.16), 4.08 + j(0.08), 1.02, 0.6],
        [0.08 + j(0.16), 4.76 + j(0.08), 1.3, 0.72],
      ] as Array<[number, number, number, number]>;
      pads.sort((a, b) => a[1] - b[1]);
      for (const [x, y, rx, ry] of pads) {
        g.fillStyle = ink('#23463f');
        D.ell(g, x, y - 0.09, rx, ry);
        g.fillStyle = ink('#3b6e5c');
        D.ell(g, x + 0.05, y + 0.06, rx * 0.9, ry * 0.85);
        g.fillStyle = ink('#6d9873');
        D.ell(g, x - 0.14, y + ry * 0.27, rx * 0.52, ry * 0.4);
        g.fillStyle = ink('#d7a94b');
        D.ell(g, x + (r() - 0.5) * rx * 1.15, y + ry * 0.1, 0.085, 0.085);
        D.ell(g, x + (r() - 0.5) * rx * 1.15, y - ry * 0.12, 0.07, 0.07);
        g.fillStyle = ink('#f0d58d');
        D.ell(g, x - rx * 0.42, y + ry * 0.34, 0.06, 0.06);
      }
    },
    { w: 4.4, h: 5.7, res: 56, simplify: 0.9, name: 'pine', layer: { depth: 0.82, shadow: 1, lip: 1, shade: 0.9, rim: 0.14 } },
  );
  return [pts, paint];
}

function plumSpec(seed: number) {
  const r = rng(seed);
  const j = (k: number) => (r() - 0.5) * k;
  const [pts, paint] = drawnPiece(
    (g: any, ink: any) => {
      g.fillStyle = ink('#5b3228');
      D.poly(g, [[-0.5, 0], [-0.22, 0.06], [-0.1, 1.14], [0.16, 2.14], [0.62, 2.86], [0.37, 3.02], [0.0, 2.42], [-0.27, 1.58], [-0.38, 0.7]]);
      g.fillStyle = ink('#8d583c');
      D.poly(g, [[-0.34, 0.12], [-0.19, 0.12], [-0.07, 1.15], [-0.15, 1.2]]);
      D.poly(g, [[0.02, 1.6], [0.15, 1.72], [0.42, 2.42], [0.3, 2.5]]);
      g.fillStyle = ink('#5b3228');
      D.poly(g, [[-0.14, 1.46], [-0.06, 1.72], [-0.82, 2.58], [-1.0, 2.42]]);
      D.poly(g, [[-0.7, 2.25], [-0.62, 2.44], [-1.1, 3.02], [-1.22, 2.9]]);
      D.poly(g, [[0.2, 2.16], [0.1, 2.36], [0.84, 2.84], [1.02, 2.66]]);
      D.poly(g, [[0.72, 2.7], [0.8, 2.88], [1.28, 3.3], [1.42, 3.16]]);
      const clusters: Array<[number, number, number]> = [
        [-0.9 + j(0.1), 3.0 + j(0.08), 0.72],
        [0.12 + j(0.1), 3.42 + j(0.08), 0.84],
        [0.92 + j(0.1), 2.98 + j(0.08), 0.66],
        [-0.12 + j(0.08), 2.36 + j(0.08), 0.6],
        [0.36 + j(0.08), 2.54 + j(0.08), 0.54],
      ];
      for (const [cx, cy, rad] of clusters) {
        g.fillStyle = ink('#74283f');
        D.ell(g, cx, cy, rad, rad * 0.8);
        g.fillStyle = ink('#b84257');
        D.ell(g, cx - 0.04, cy + 0.05, rad * 0.86, rad * 0.7);
        g.fillStyle = ink('#e4777c');
        D.ell(g, cx - 0.13, cy + 0.17, rad * 0.52, rad * 0.44);
      }
      for (const [cx, cy, rad] of clusters) {
        for (let k = 0; k < 3; k++) {
          const a = k * 2.1 + cx + seed;
          const fx = cx + Math.cos(a) * rad * 0.36;
          const fy = cy + Math.sin(a) * rad * 0.3 + 0.04;
          flower(g, fx, fy, 0.2 + r() * 0.035, k === 1 ? '#f8d5b6' : '#f59c92', '#f0bf56');
        }
      }
      // gilded buds seated inside the blossom crown
      for (let k = 0; k < 4; k++) {
        g.fillStyle = ink('#efc15a');
        D.ell(g, -0.74 + k * 0.48 + j(0.08), 3.84 - Math.abs(k - 1.5) * 0.2 + j(0.05), 0.08, 0.08);
      }
    },
    { w: 4.5, h: 4.75, res: 54, simplify: 0.9, name: 'plum', layer: { depth: 0.8, shadow: 1, lip: 1, shade: 0.9, rim: 0.12 } },
  );
  return [pts, paint];
}

function goldTreeSpec(seed: number) {
  const r = rng(seed);
  const j = (k: number) => (r() - 0.5) * k;
  const [pts, paint] = drawnPiece(
    (g: any, ink: any) => {
      g.fillStyle = ink('#6e4528');
      D.poly(g, [[-0.54, 0], [-0.25, 0.06], [-0.12, 1.2], [0.02, 2.45], [-0.32, 2.5], [-0.42, 1.25]]);
      g.fillStyle = ink('#9c683a');
      D.poly(g, [[-0.37, 0.12], [-0.21, 0.12], [-0.06, 1.45], [-0.16, 1.5]]);
      const pads: Array<[number, number, number, number]> = [
        [-0.95 + j(0.16), 3.0 + j(0.1), 1.1, 0.82],
        [0.95 + j(0.16), 3.05 + j(0.1), 1.1, 0.82],
        [-0.42 + j(0.16), 3.75 + j(0.1), 1.18, 0.88],
        [0.5 + j(0.16), 3.62 + j(0.1), 1.05, 0.8],
        [0.05 + j(0.12), 3.08 + j(0.08), 1.16, 0.82],
      ];
      for (const [x, y, rx, ry] of pads) {
        g.fillStyle = ink('#a54422');
        D.ell(g, x, y - 0.1, rx, ry);
        g.fillStyle = ink('#db7931');
        D.ell(g, x + 0.05, y + 0.06, rx * 0.9, ry * 0.84);
        g.fillStyle = ink('#efb24b');
        D.ell(g, x - 0.16, y + ry * 0.22, rx * 0.52, ry * 0.44);
      }
      // fan-shaped ginkgo leaves / bright cut accents
      for (let k = 0; k < 11; k++) {
        const a = k * 2.4 + seed * 0.7;
        const fx = Math.cos(a) * 1.15 + j(0.25);
        const fy = 3.25 + Math.sin(a * 1.3) * 0.62;
        g.fillStyle = ink(k % 3 === 0 ? '#f8dd9a' : '#f2c45f');
        D.poly(g, [[fx - 0.12, fy - 0.14], [fx + 0.13, fy - 0.12], [fx + 0.25, fy + 0.2], [fx + 0.02, fy + 0.13], [fx - 0.24, fy + 0.22]]);
      }
      for (let k = 0; k < 4; k++) {
        g.fillStyle = ink('#c7432d');
        D.ell(g, -0.8 + k * 0.52 + j(0.15), 2.72 + (k % 2) * 0.3, 0.11, 0.11);
      }
    },
    { w: 4.4, h: 4.85, res: 52, simplify: 0.9, name: 'gold-tree', layer: { depth: 0.82, shadow: 1, lip: 1, shade: 0.9, rim: 0.12 } },
  );
  return [pts, paint];
}

function bushSpec(seed: number, accent: 'coral' | 'gold' | 'cream') {
  const r = rng(seed);
  const j = (k: number) => (r() - 0.5) * k;
  const [pts, paint] = drawnPiece(
    (g: any, ink: any) => {
      const base: Array<[number, number, number, number]> = [
        [-0.62, 0.56, 0.58, 0.54],
        [0.0, 0.74, 0.7, 0.72],
        [0.68, 0.54, 0.56, 0.52],
        [0.32, 0.46, 0.55, 0.44],
        [-0.34, 0.44, 0.5, 0.42],
      ];
      for (const [x, y, rx, ry] of base) {
        g.fillStyle = ink('#2a564c');
        D.ell(g, x, y - 0.02, rx, ry);
      }
      for (const [x, y, rx, ry] of base) {
        g.fillStyle = ink('#467c65');
        D.ell(g, x + 0.04, y + 0.06, rx * 0.88, ry * 0.82);
      }
      for (const [x, y, rx, ry] of base) {
        g.fillStyle = ink('#80a778');
        D.ell(g, x - 0.1, y + ry * 0.34, rx * 0.52, ry * 0.4);
      }
      // fat leaves
      for (let k = 0; k < 5; k++) {
        const a = k * 1.5 + 0.4;
        const lx = Math.cos(a) * 0.72 + j(0.15);
        const ly = 0.6 + Math.sin(a * 1.7) * 0.22;
        g.fillStyle = ink(k % 2 ? '#a3b97d' : '#35685a');
        D.ell(g, lx, ly, 0.22, 0.1, a * 0.7);
      }
      const colors = accent === 'coral' ? ['#f4a085', '#e76f53'] : accent === 'gold' ? ['#f3cf7d', '#e3aa44'] : ['#fbf0d9', '#f0d8ae'];
      const spots: Array<[number, number, number]> = [
        [-0.56 + j(0.12), 0.86 + j(0.08), 0.23],
        [0.1 + j(0.12), 1.02 + j(0.08), 0.26],
        [0.68 + j(0.12), 0.8 + j(0.08), 0.22],
        [0.36 + j(0.1), 0.58 + j(0.08), 0.2],
        [-0.14 + j(0.1), 0.6 + j(0.08), 0.2],
      ];
      spots.forEach(([fx, fy, rr], i) => {
        flower(g, fx, fy, rr, colors[i % 2], '#7e3327');
      });
    },
    { w: 2.6, h: 1.55, res: 52, simplify: 0.88, name: 'bush', layer: { depth: 0.8, shadow: 1, lip: 1, shade: 0.9, rim: 0.1 } },
  );
  return [pts, paint];
}

function rockSpec(seed: number) {
  const r = rng(seed);
  const [pts, paint] = drawnPiece(
    (g: any, ink: any) => {
      g.fillStyle = ink('#506a66');
      D.poly(g, [[-0.9, 0], [-0.74, 0.56], [-0.36, 0.98], [0.12, 1.12], [0.62, 0.9], [0.9, 0.34], [0.94, 0], [0.4, 0.1], [-0.3, 0.08]]);
      g.fillStyle = ink('#7f9990');
      D.poly(g, [[-0.65, 0.12], [-0.5, 0.55], [-0.2, 0.84], [0.15, 0.96], [0.5, 0.76], [0.72, 0.3], [0.38, 0.2], [-0.22, 0.18]]);
      g.fillStyle = ink('#abc0b0');
      D.poly(g, [[-0.42, 0.44], [-0.18, 0.78], [0.12, 0.86], [-0.02, 0.56], [-0.24, 0.36]]);
      g.fillStyle = ink('#6a8b6c');
      D.ell(g, 0.34 + (r() - 0.5) * 0.2, 0.86, 0.28, 0.1, -0.2);
      g.fillStyle = ink('#e2af4a');
      D.ell(g, -0.5, 0.32, 0.07, 0.07);
      D.ell(g, 0.56, 0.24, 0.06, 0.06);
    },
    { w: 2.1, h: 1.35, res: 48, simplify: 0.88, name: 'rock', layer: { depth: 0.8, shadow: 1, lip: 1, shade: 0.9, rim: 0.12 } },
  );
  return [pts, paint];
}

/* ---------------------------------------------------------------------------------------------------------------
 * Lantern, crane, boat, lotus, koi
 * ------------------------------------------------------------------------------------------------------------- */

function lanternSpec(_seed: number) {
  const [pts, paint0] = drawnPiece(
    (g: any, ink: any) => {
      // plinth
      g.fillStyle = ink('#3d6362');
      g.beginPath();
      g.roundRect(-0.62, 0, 1.24, 0.32, 0.08);
      g.fill();
      g.fillStyle = ink('#6b958a');
      g.beginPath();
      g.roundRect(-0.5, 0.15, 1.0, 0.1, 0.04);
      g.fill();
      // post
      g.fillStyle = ink('#476f6c');
      g.beginPath();
      g.roundRect(-0.23, 0.28, 0.46, 1.12, 0.1);
      g.fill();
      g.fillStyle = ink('#8bb1a0');
      g.beginPath();
      g.roundRect(-0.1, 0.34, 0.11, 0.98, 0.05);
      g.fill();
      g.fillStyle = ink('#e1aa44');
      g.beginPath();
      g.roundRect(-0.32, 0.92, 0.64, 0.15, 0.05);
      g.fill();
      // bracket
      g.fillStyle = ink('#244f56');
      g.beginPath();
      g.roundRect(-0.64, 1.34, 1.28, 0.2, 0.07);
      g.fill();
      g.fillStyle = ink('#e5b24b');
      g.beginPath();
      g.roundRect(-0.55, 1.4, 1.1, 0.07, 0.03);
      g.fill();
      // lamp house
      g.fillStyle = ink('#1f4a53');
      g.beginPath();
      g.roundRect(-0.52, 1.52, 1.04, 0.74, 0.12);
      g.fill();
      g.fillStyle = ink('#ffd27a');
      g.beginPath();
      g.roundRect(-0.35, 1.64, 0.7, 0.5, 0.08);
      g.fill();
      g.fillStyle = ink('#e8b44d');
      g.beginPath();
      g.roundRect(-0.03, 1.64, 0.06, 0.5, 0.02);
      g.fill();
      // curved pagoda cap roof
      g.fillStyle = ink('#1d4851');
      D.poly(g, [[-0.9, 2.16], [-0.58, 2.46], [0.58, 2.46], [0.9, 2.16], [0.62, 2.26], [-0.62, 2.26]]);
      g.fillStyle = ink('#387a74');
      D.poly(g, [[-0.62, 2.28], [-0.4, 2.44], [0.4, 2.44], [0.62, 2.28], [0.34, 2.34], [-0.34, 2.34]]);
      g.fillStyle = ink('#e5b24b');
      D.ell(g, 0, 2.55, 0.16, 0.15);
      g.fillStyle = ink('#cf4b2e');
      D.ell(g, 0, 2.4, 0.09, 0.07);
      // small red knot on the front
      g.fillStyle = ink('#cf4a2f');
      D.poly(g, [[-0.14, 1.56], [0.14, 1.56], [0.08, 1.34], [-0.08, 1.34]]);
    },
    { w: 2.1, h: 2.9, res: 50, simplify: 0.88, name: 'lantern', layer: { depth: 0.82, shadow: 1, lip: 1, shade: 0.9, rim: 0.12 } },
  );
  const paint = (P: any) => {
    paint0(P);
    P.glow((gc: any) => {
      gc.beginPath();
      gc.roundRect(-0.35, 1.64, 0.7, 0.5, 0.08);
      gc.fill();
    });
  };
  return [pts, paint];
}

function craneSpec(_seed: number) {
  const [pts, paint] = drawnPiece(
    (g: any, ink: any) => {
      // two stout legs and feet
      g.fillStyle = ink('#283633');
      D.poly(g, [[-0.16, 0], [0.06, 0], [0.13, 1.42], [-0.03, 1.42]]);
      D.poly(g, [[0.2, 0], [0.42, 0], [0.36, 1.42], [0.2, 1.42]]);
      D.ell(g, -0.08, 0.06, 0.2, 0.07);
      D.ell(g, 0.26, 0.06, 0.2, 0.07);
      // dark tail feathers
      g.fillStyle = ink('#263532');
      D.poly(g, [[-0.42, 1.72], [-1.28, 1.34], [-1.14, 1.68], [-1.34, 1.8], [-0.84, 2.06], [-0.3, 2.08]]);
      g.fillStyle = ink('#3e5752');
      D.poly(g, [[-0.52, 1.82], [-1.06, 1.56], [-0.96, 1.82], [-0.58, 2.0]]);
      // body under-shade and main
      g.fillStyle = ink('#d8c9ae');
      D.ell(g, 0.06, 1.84, 0.86, 0.52);
      g.fillStyle = ink('#f7eddb');
      D.ell(g, 0.02, 1.91, 0.76, 0.45);
      // wing layers
      g.fillStyle = ink('#e3d5bb');
      D.ell(g, -0.12, 2.0, 0.68, 0.36, 0.14);
      g.fillStyle = ink('#fbf3e4');
      D.ell(g, -0.06, 2.07, 0.58, 0.3, 0.16);
      g.fillStyle = ink('#cbbca3');
      D.ell(g, -0.5, 2.1, 0.25, 0.13, 0.35);
      g.fillStyle = ink('#2b3b37');
      D.ell(g, -0.72, 2.06, 0.24, 0.1, 0.5);
      // S-curved neck
      g.fillStyle = ink('#f7eddb');
      D.poly(g, [[0.36, 2.1], [0.56, 2.03], [0.86, 2.28], [0.73, 2.7], [0.82, 3.05], [0.58, 3.13], [0.52, 2.72], [0.57, 2.4], [0.24, 2.24]]);
      g.fillStyle = ink('#2a3936');
      D.poly(g, [[0.72, 2.29], [0.88, 2.3], [0.76, 2.72], [0.82, 3.0], [0.69, 3.04], [0.64, 2.72], [0.66, 2.42]]);
      // head + red crown
      g.fillStyle = ink('#f8efde');
      D.ell(g, 0.72, 3.15, 0.27, 0.22);
      g.fillStyle = ink('#d3462c');
      D.ell(g, 0.68, 3.32, 0.18, 0.105);
      g.fillStyle = ink('#2a211b');
      D.ell(g, 0.81, 3.18, 0.045, 0.045);
      // golden beak
      g.fillStyle = ink('#d99c3d');
      D.poly(g, [[0.92, 3.18], [1.4, 3.04], [0.95, 3.03]]);
      g.fillStyle = ink('#f2cb72');
      D.poly(g, [[0.96, 3.12], [1.24, 3.06], [0.98, 3.07]]);
    },
    { w: 3.15, h: 3.8, res: 56, simplify: 0.9, name: 'crane', layer: { depth: 0.84, shadow: 1, lip: 1, shade: 0.9, rim: 0.12 } },
  );
  return [pts, paint];
}

function boatSpec(_seed: number) {
  const [pts, paint0] = drawnPiece(
    (g: any, ink: any) => {
      // hull
      g.fillStyle = ink('#6d3f29');
      D.poly(g, [[-1.82, 0.72], [-1.42, 0.34], [-0.72, 0.12], [0.1, 0.05], [0.9, 0.14], [1.48, 0.36], [1.86, 0.74], [1.46, 0.64], [0.7, 0.5], [-0.62, 0.5], [-1.4, 0.64]]);
      g.fillStyle = ink('#a76d3f');
      D.poly(g, [[-1.5, 0.58], [-1.0, 0.34], [-0.3, 0.25], [0.6, 0.27], [1.28, 0.44], [1.5, 0.63], [1.2, 0.5], [0.5, 0.4], [-0.5, 0.4]]);
      // canopy arch
      g.fillStyle = ink('#1e4d56');
      D.ell(g, -0.02, 0.48, 0.92, 1.02);
      g.fillStyle = ink('#2e716e');
      D.ell(g, 0.02, 0.54, 0.76, 0.86);
      g.fillStyle = ink('#79aa96');
      D.ell(g, -0.08, 0.9, 0.48, 0.38);
      // woven ribs across the canopy
      g.fillStyle = ink('#e8c887');
      D.poly(g, [[-0.78, 0.68], [-0.64, 1.12], [-0.44, 1.14], [-0.58, 0.66]]);
      D.poly(g, [[-0.06, 0.5], [-0.04, 1.4], [0.12, 1.4], [0.12, 0.5]]);
      D.poly(g, [[0.58, 0.62], [0.76, 1.08], [0.94, 0.98], [0.78, 0.56]]);
      // porthole with warm window
      g.fillStyle = ink('#f1cb73');
      D.ell(g, 0.0, 0.86, 0.21, 0.21);
      g.fillStyle = ink('#173d46');
      D.ell(g, 0.0, 0.86, 0.13, 0.13);
      // bow lantern on a fat short pole + cinnabar pennant
      g.fillStyle = ink('#5c3626');
      D.poly(g, [[1.18, 0.5], [1.24, 1.6], [1.44, 1.6], [1.38, 0.5]]);
      g.fillStyle = ink('#cf4a2f');
      D.poly(g, [[1.42, 1.55], [2.08, 1.34], [1.42, 1.12]]);
      g.fillStyle = ink('#e4ac45');
      D.ell(g, 1.5, 1.35, 0.07, 0.07);
      g.fillStyle = ink('#f0c766');
      D.ell(g, 1.06, 1.24, 0.2, 0.24);
      g.fillStyle = ink('#d54c2f');
      D.ell(g, 1.06, 1.24, 0.11, 0.17);
    },
    { w: 4.9, h: 2.3, res: 52, simplify: 0.9, name: 'boat', layer: { depth: 0.82, shadow: 1, lip: 1, shade: 0.9, rim: 0.12 } },
  );
  const paint = (P: any) => {
    paint0(P);
    P.glow((gc: any) => {
      gc.beginPath();
      gc.ellipse(1.06, 1.24, 0.19, 0.23, 0, 0, Math.PI * 2);
      gc.fill();
      gc.beginPath();
      gc.ellipse(0.0, 0.86, 0.18, 0.18, 0, 0, Math.PI * 2);
      gc.fill();
    });
  };
  return [pts, paint];
}

function lotusSpec(seed: number) {
  const r = rng(seed);
  const [pts, paint] = drawnPiece(
    (g: any, ink: any) => {
      // pads
      g.fillStyle = ink('#28564c');
      D.ell(g, -0.62, 0.24, 0.7, 0.25);
      D.ell(g, 0.58, 0.21, 0.62, 0.22);
      g.fillStyle = ink('#4b8368');
      D.ell(g, -0.58, 0.27, 0.6, 0.2);
      D.ell(g, 0.6, 0.24, 0.52, 0.18);
      g.fillStyle = ink('#8eb27f');
      D.ell(g, -0.76, 0.33, 0.26, 0.09);
      D.ell(g, 0.48, 0.29, 0.24, 0.08);
      // stems
      g.fillStyle = ink('#3f725c');
      D.poly(g, [[-0.06, 0.28], [0.04, 0.28], [0.07, 0.66], [-0.03, 0.66]]);
      D.poly(g, [[0.5, 0.26], [0.58, 0.26], [0.55, 0.58], [0.47, 0.58]]);
      // main lotus flower petals: back layer then front petals
      const cx = 0.02;
      const cy = 0.78;
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI * 0.92 + (i / 6) * Math.PI * 0.84;
        const px = cx + Math.cos(a) * 0.32;
        const py = cy + Math.sin(a) * 0.34;
        g.fillStyle = ink(i % 2 ? '#e56770' : '#f09490');
        D.ell(g, px, py, 0.21, 0.31, a + Math.PI / 2);
      }
      g.fillStyle = ink('#f8c9b5');
      D.ell(g, cx - 0.25, cy - 0.06, 0.21, 0.27, -0.85);
      D.ell(g, cx + 0.25, cy - 0.06, 0.21, 0.27, 0.85);
      g.fillStyle = ink('#ffe7d3');
      D.ell(g, cx, cy - 0.12, 0.23, 0.34);
      g.fillStyle = ink('#2c5a50');
      D.ell(g, cx, cy - 0.33, 0.28, 0.12);
      g.fillStyle = ink('#f2c359');
      D.ell(g, cx, cy - 0.27, 0.16, 0.09);
      // bud
      g.fillStyle = ink('#e06a73');
      D.ell(g, 0.55 + (r() - 0.5) * 0.08, 0.78, 0.17, 0.32, 0.2);
      g.fillStyle = ink('#f5a7a0');
      D.ell(g, 0.53, 0.86, 0.08, 0.19, 0.15);
    },
    { w: 2.9, h: 1.45, res: 50, simplify: 0.88, name: 'lotus', layer: { depth: 0.8, shadow: 1, lip: 1, shade: 0.9, rim: 0.1 } },
  );
  return [pts, paint];
}

function koiSpec(_seed: number, variant = 0) {
  const [pts, paint] = drawnPiece(
    (g: any, ink: any) => {
      const main = variant === 0 ? '#e6643d' : '#f2ead7';
      const patch = variant === 0 ? '#f8e6c4' : '#e6653e';
      // tail
      g.fillStyle = ink(variant === 0 ? '#c94a2f' : '#d05034');
      D.poly(g, [[0.42, 0.5], [0.98, 0.82], [0.84, 0.5], [1.0, 0.18], [0.44, 0.48]]);
      // body
      g.fillStyle = ink(main);
      D.ell(g, 0.0, 0.47, 0.68, 0.3, 0.05);
      g.fillStyle = ink(patch);
      D.ell(g, -0.14, 0.56, 0.3, 0.16, 0.15);
      D.ell(g, 0.3, 0.38, 0.18, 0.1, -0.1);
      // fins
      g.fillStyle = ink('#e5a545');
      D.poly(g, [[-0.1, 0.72], [0.24, 0.98], [0.3, 0.68]]);
      D.poly(g, [[-0.2, 0.26], [-0.5, 0.08], [-0.04, 0.2]]);
      // head patch + eye
      g.fillStyle = ink(variant === 0 ? '#b73d29' : '#c84a30');
      D.ell(g, -0.48, 0.5, 0.22, 0.14, 0.15);
      g.fillStyle = ink('#2c211b');
      D.ell(g, -0.56, 0.56, 0.055, 0.055);
      // scales
      g.fillStyle = ink('#f6cf7e');
      for (let i = 0; i < 3; i++) D.ell(g, -0.08 + i * 0.24, 0.5, 0.075, 0.075);
    },
    { w: 2.0, h: 1.1, res: 48, simplify: 0.88, name: 'koi', layer: { depth: 0.8, shadow: 1, lip: 1, shade: 0.9, rim: 0.1 } },
  );
  return [pts, paint];
}

/* ---------------------------------------------------------------------------------------------------------------
 * Assemble the world
 * ------------------------------------------------------------------------------------------------------------- */

export function buildWorld(ctx: WorldContext): WorldRuntime {
  drawGround(ctx);

  // 1. Sun / moon disc behind the layered peaks
  addSun(ctx);

  // 2. Layered mountain sails: tall left massif, lower right ridge, central hillocks
  addHillStack(ctx, [
    { x: -14.2, z: -19.2, w: 13.2, h: 8.7, seed: 301, peaks: [[0.32, 1.0, 0.22], [0.62, 0.74, 0.18], [0.12, 0.58, 0.16]], pal: 0 },
    { x: -12.6, z: -17.5, w: 11.6, h: 7.4, seed: 302, peaks: [[0.36, 0.92, 0.2], [0.68, 1.0, 0.2], [0.14, 0.52, 0.15]], pal: 1 },
    { x: -11.3, z: -15.8, w: 9.6, h: 6.1, seed: 303, peaks: [[0.3, 0.82, 0.18], [0.6, 1.0, 0.22]], pal: 2 },
    { x: -9.8, z: -14.1, w: 7.6, h: 4.7, seed: 304, peaks: [[0.36, 0.86, 0.2], [0.68, 1.0, 0.24]], pal: 3 },
  ]);
  addHillStack(ctx, [
    { x: 16.0, z: -17.9, w: 11.2, h: 6.0, seed: 311, peaks: [[0.3, 0.72, 0.2], [0.62, 1.0, 0.2]], pal: 0 },
    { x: 14.4, z: -16.1, w: 9.6, h: 5.0, seed: 312, peaks: [[0.34, 0.9, 0.22], [0.68, 0.82, 0.18]], pal: 1 },
    { x: 13.0, z: -14.3, w: 7.4, h: 3.9, seed: 313, peaks: [[0.4, 0.8, 0.22], [0.7, 1.0, 0.24]], pal: 3 },
  ]);
  // central low hillocks framing the pagoda and the far stream
  addHillStack(ctx, [
    { x: 7.6, z: -12.9, w: 13.6, h: 3.3, seed: 321, peaks: [[0.26, 0.72, 0.2], [0.55, 1.0, 0.2], [0.8, 0.62, 0.16]], pal: 2 },
    { x: 6.9, z: -11.4, w: 10.6, h: 2.2, seed: 322, peaks: [[0.3, 0.8, 0.22], [0.62, 1.0, 0.22]], pal: 3 },
    { x: -4.6, z: -15.1, w: 9.0, h: 3.7, seed: 323, peaks: [[0.3, 0.85, 0.22], [0.64, 1.0, 0.22]], pal: 2 },
    { x: -2.2, z: -13.6, w: 7.0, h: 2.6, seed: 324, peaks: [[0.36, 1.0, 0.24], [0.7, 0.7, 0.2]], pal: 3 },
  ]);

  // 3. Cloud banks
  const cloudA = cloudSpec(61, 10.2, 4.7);
  ctx.addPopup(cloudA.pts, cloudA.paint, { x: -13.4, z: -12.2, yaw: 0, res: 0.85 });
  const cloudB = cloudSpec(62, 9.0, 4.3);
  ctx.addPopup(cloudB.pts, cloudB.paint, { x: 14.4, z: -10.9, yaw: 0, res: 0.85 });
  const cloudC = cloudSpec(63, 8.8, 3.6);
  ctx.addPopup(cloudC.pts, cloudC.paint, { x: 3.6, z: -14.0, yaw: 0, res: 0.82 });

  // 4. Built landmarks
  addPagoda(ctx);
  addPavilion(ctx);
  addBridge(ctx);

  // 5. Pines
  const pineSeeds = [401, 402, 403, 404];
  const pines: Array<[number, number, number, number]> = [
    [-12.6, -6.6, 1.12, 0],
    [-10.7, -10.8, 0.95, 1],
    [-14.1, -9.8, 0.92, 2],
    [-9.9, -5.6, 0.82, 3],
    [12.0, -6.9, 1.08, 1],
    [13.2, -9.1, 0.88, 2],
    [10.3, -3.7, 0.86, 0],
    [-15.4, -11.0, 0.86, 3],
    [13.6, 11.6, 1.22, 2],
    [14.6, 4.8, 0.86, 0],
  ];
  pines.forEach(([x, z, s, si], i) => {
    const [pts, paint] = cachedSpec(`pine-${pineSeeds[si]}`, () => pineSpec(pineSeeds[si]));
    ctx.addPopup(pts, paint, { x, z, cross: true, scale: s, sway: 0.62, sharp: i < 8, res: 0.95, templateKey: `pine-${pineSeeds[si]}` });
  });

  // 6. Plum blossom trees
  const plums: Array<[number, number, number, number]> = [
    [-5.6, -5.6, 1.0, 411],
    [-10.3, -2.0, 0.9, 412],
    [5.0, -5.7, 0.96, 413],
    [12.7, -2.3, 0.88, 414],
    [1.3, -7.1, 0.84, 411],
    [-4.6, -11.1, 0.86, 413],
    [-12.8, 12.4, 1.28, 412],
  ];
  plums.forEach(([x, z, s, seed], i) => {
    const [pts, paint] = cachedSpec(`plum-${seed}`, () => plumSpec(seed));
    ctx.addPopup(pts, paint, { x, z, cross: true, scale: s, sway: 0.5, sharp: i < 6, res: 0.95, templateKey: `plum-${seed}` });
  });

  // 7. Golden trees
  const golds: Array<[number, number, number, number]> = [
    [-7.7, -1.2, 0.98, 421],
    [10.4, -0.9, 0.9, 422],
    [-4.2, -8.9, 0.82, 423],
    [-11.4, 8.9, 0.82, 421],
    [6.8, -6.6, 0.72, 423],
  ];
  golds.forEach(([x, z, s, seed]) => {
    const [pts, paint] = cachedSpec(`gold-${seed}`, () => goldTreeSpec(seed));
    ctx.addPopup(pts, paint, { x, z, cross: true, scale: s, sway: 0.55, res: 0.95, templateKey: `gold-${seed}` });
  });

  // 8. Shrubs, rocks (clusters around tree feet and the lane)
  const bushes: Array<[number, number, number, 'coral' | 'gold' | 'cream', number]> = [
    [-9.9, 0.1, 0.95, 'coral', 431],
    [-6.6, -0.8, 0.82, 'gold', 432],
    [-12.6, -4.1, 0.9, 'cream', 433],
    [-8.8, -6.7, 0.8, 'coral', 434],
    [-4.1, -9.6, 0.78, 'gold', 435],
    [-14.2, 4.8, 0.9, 'coral', 431],
    [3.4, -4.6, 0.9, 'gold', 436],
    [5.8, -3.4, 0.8, 'coral', 432],
    [8.8, -5.1, 0.72, 'cream', 437],
    [11.3, -4.7, 0.96, 'gold', 438],
    [13.5, -5.8, 0.8, 'coral', 434],
    [4.6, 0.9, 0.76, 'coral', 439],
    [9.4, 3.5, 0.92, 'cream', 433],
    [5.6, 7.4, 0.84, 'gold', 432],
    [-7.2, 7.6, 0.86, 'coral', 435],
    [-12.3, 2.8, 0.8, 'gold', 436],
    [1.4, 9.2, 0.8, 'coral', 438],
    [11.9, 6.8, 0.95, 'coral', 437],
    // foreground banks: keep the middle (stream, boat, bridge) clear
    [4.2, 11.8, 0.88, 'coral', 432],
    [7.6, 10.2, 0.84, 'gold', 433],
    [9.8, 8.8, 0.76, 'coral', 431],
    [-5.4, 11.8, 0.86, 'cream', 434],
    [-9.8, 10.4, 0.82, 'gold', 432],
    [-1.6, 13.4, 0.82, 'coral', 436],
  ];
  bushes.forEach(([x, z, s, accent, seed]) => {
    const [pts, paint] = cachedSpec(`bush-${accent}-${seed}`, () => bushSpec(seed, accent));
    ctx.addPopup(pts, paint, { x, z, scale: s, sway: 0.45, res: 0.95, templateKey: `bush-${accent}-${seed}` });
  });

  const bushesLow: Array<[number, number, number, 'coral' | 'gold' | 'cream', number]> = [
    [-1.2, -4.8, 0.72, 'gold', 441],
    [-2.5, -1.6, 0.68, 'coral', 442],
    [6.6, 1.6, 0.72, 'cream', 443],
    [2.0, 11.2, 0.7, 'gold', 444],
    [-8.2, 4.1, 0.72, 'cream', 445],
    [12.6, 1.3, 0.7, 'coral', 446],
  ];
  bushesLow.forEach(([x, z, s, accent, seed]) => {
    const [pts, paint] = cachedSpec(`bush-${accent}-${seed}`, () => bushSpec(seed, accent));
    ctx.addPopup(pts, paint, { x, z, scale: s, sway: 0.4, res: 0.95, templateKey: `bush-${accent}-${seed}` });
  });

  const rocks: Array<[number, number, number, number]> = [
    [-12.8, 1.2, 1.0, 451],
    [-5.9, -2.4, 0.9, 452],
    [-1.8, -7.8, 0.92, 453],
    [5.3, -2.3, 0.84, 451],
    [9.2, -4.1, 0.78, 452],
    [13.4, -4.4, 0.95, 453],
    [2.8, 7.3, 0.84, 451],
    [-6.4, 7.9, 0.9, 452],
    [8.4, 8.2, 0.95, 453],
    [-2.2, -11.6, 0.85, 451],
    [6.4, 12.6, 0.9, 452],
    [-7.8, 12.4, 0.9, 453],
  ];
  rocks.forEach(([x, z, s, seed]) => {
    const [pts, paint] = cachedSpec(`rock-${seed}`, () => rockSpec(seed));
    ctx.addPopup(pts, paint, { x, z, scale: s, res: 0.95, templateKey: `rock-${seed}` });
  });

  // 9. Palace lanterns along the lanes
  const lanterns: Array<[number, number, number, number]> = [
    [-4.9, -1.6, 0.96, 461],
    [3.4, -2.9, 0.94, 462],
    [5.9, -5.9, 0.9, 461],
    [-4.2, 7.0, 0.9, 463],
    [4.9, 5.1, 0.92, 462],
    [9.7, 5.9, 1.05, 463],
    [11.2, 9.8, 1.08, 464],
  ];
  lanterns.forEach(([x, z, s, seed], i) => {
    const [pts, paint] = cachedSpec(`lantern-${seed}`, () => lanternSpec(seed));
    const hd = ctx.addPopup(pts, paint, { x, z, cross: true, scale: s, sway: 0.18, sharp: i < 6, res: 0.95 });
    ctx.addGlow(hd.pivot);
    ctx.addLamp(x, 1.95 * s, z + 0.2, i < 5 ? 0.75 : 0.5, i < 5 ? 8.5 : 8);
  });

  // 10. Cranes, boat, lotus, koi
  const [craneP, cranePaint] = cachedSpec('crane-471', () => craneSpec(471));
  ctx.addPopup(craneP, cranePaint, { x: -3.9, z: 4.3, cross: true, scale: 0.96, sway: 0.28, order: 1.4 });
  ctx.addPopup(craneP, cranePaint, { x: -5.9, z: 2.0, cross: true, scale: 0.72, sway: 0.24, order: 2.1 });
  ctx.addPopup(craneP, cranePaint, { x: 6.0, z: 5.4, cross: true, scale: 0.68, sway: 0.25, order: 1.8 });

  const [boatPts, boatPaint] = cachedSpec('boat-481', () => boatSpec(481));
  const b = ctx.addPopup(boatPts, boatPaint, { x: -0.95, z: 5.65, yaw: 0.56, scale: 0.84, sway: 0.3, order: 1.4 });
  ctx.addGlow(b.pivot);
  ctx.addLamp(-1.0, 1.25, 5.75, 0.7, 8);

  const lotuses: Array<[number, number, number, number]> = [
    [4.25, -0.75, 0.92, 491],
    [1.65, 0.55, 0.78, 492],
    [-0.45, -3.4, 0.8, 493],
    [5.5, -3.9, 0.76, 491],
    [-1.85, -7.4, 0.72, 492],
    [2.4, 13.2, 0.84, 493],
  ];
  lotuses.forEach(([x, z, s, seed]) => {
    const [pts, paint] = cachedSpec(`lotus-${seed}`, () => lotusSpec(seed));
    ctx.addPopup(pts, paint, { x, z, scale: s, sway: 0.34, order: 2.8 + (z + 8) * 0.03 });
  });

  const kois: Array<[number, number, number, number, number]> = [
    [-0.6, 0.0, 0.82, 0.12, 0],
    [0.35, 3.2, 0.72, 1.1, 1],
    [4.3, 3.0, 0.66, 2.4, 0],
    [6.2, -1.8, 0.62, 2.9, 1],
    [0.6, 8.8, 0.74, 0.5, 1],
    [-2.9, 9.9, 0.7, 2.2, 0],
  ];
  kois.forEach(([x, z, s, yaw, variant]) => {
    const [pts, paint] = cachedSpec(`koi-${variant}`, () => koiSpec(501 + variant, variant));
    ctx.addPopup(pts, paint, { x, z, yaw, scale: s, order: 3.5 + (z + 8) * 0.04 });
  });

  // 11. Extra density: small grass-tuft flowers by the water and the front edge
  const tufts: Array<[number, number, number, number]> = [
    [-2.4, 8.4, 0.68, 511],
    [1.2, 6.0, 0.64, 512],
    [7.1, 8.0, 0.72, 513],
    [10.8, 7.9, 0.66, 511],
    [-9.4, 8.6, 0.76, 512],
    [-0.3, -9.4, 0.66, 513],
    [11.6, 1.0, 0.7, 512],
    [-12.2, 8.2, 0.68, 513],
    [3.8, 9.6, 0.62, 511],
    [5.4, 13.4, 0.7, 512],
    [-2.9, 12.2, 0.66, 513],
    [-13.2, 11.4, 0.72, 511],
  ];
  tufts.forEach(([x, z, s, seed]) => {
    const accent = (seed % 2 ? 'gold' : 'coral') as 'gold' | 'coral';
    const [pts, paint] = cachedSpec(`bush-${accent}-${seed}`, () => bushSpec(seed, accent));
    ctx.addPopup(pts, paint, { x, z, scale: s, sway: 0.42, res: 0.9, templateKey: `bush-${accent}-${seed}` });
  });

  // 12. World life: petals, butterflies, passing cranes, pagoda incense smoke, mist, fireflies
  ctx.life.fallers({
    count: 38,
    colors: ['#f29b8f', '#e86e63', '#f7c6ae', '#f8e7cc'],
    cut: 'petal',
    size: [0.12, 0.2],
    fall: [0.55, 0.95],
    sway: 0.52,
    tumble: 1.3,
    land: 7.5,
    wind: 0.8,
    day: 1,
    night: 0.78,
  });
  ctx.life.flyers({
    count: 8,
    colors: ['#f08b60', '#f3c75b', '#f8ecd8', '#e7a1ae'],
    size: 0.19,
    roam: 1.5,
    height: [0.55, 1.25],
    flap: 10,
    anchors: [[-6.5, 1.2, -2.5], [5.0, 1.0, -3.2], [9.5, 1.0, -5.2], [-11.2, 1.0, -4.8], [1.5, 1.0, 3.8]],
    day: 1,
    night: 0.12,
  });
  ctx.life.flock({
    size: 4,
    every: 27,
    cross: 19,
    height: 5.0,
    span: 44,
    wing: 0.35,
    flap: 5.6,
    colors: ['#fbf1dc', '#efd9b8', '#f8e1c9'],
    gap: 0.95,
    day: 1,
    night: 0.35,
  });
  ctx.life.flock({
    size: 3,
    every: 36,
    cross: 22,
    height: 6.0,
    span: 40,
    wing: 0.3,
    flap: 5.0,
    colors: ['#f6ead2', '#eed6be'],
    gap: 1.05,
    day: 0.8,
    night: 0.22,
  });
  ctx.life.puffs({
    at: [[8.0, 7.45, -8.8]],
    perEmitter: 3,
    life: 4.8,
    rise: 0.5,
    size: [0.14, 0.3],
    drift: 0.34,
    wobble: 0.07,
    spin: 0.42,
    colors: ['#f9f0df', '#e9dcc6'],
    day: 0.9,
    night: 0.6,
  });
  ctx.life.motes({
    count: 24,
    colors: ['#ffe18c', '#ffd36a', '#fff0c2'],
    cut: 'disc',
    size: [0.065, 0.12],
    speed: [0.22, 0.52],
    height: [0.55, 2.6],
    rise: 0.015,
    glow: 1,
    near: 8,
    day: 0.14,
    night: 1,
  });
  ctx.life.mist({
    count: 5,
    size: [4.4, 6.8],
    y: 0.72,
    alpha: 0.065,
    drift: 0.18,
    color: '#eff1de',
    day: 0.8,
    night: 1.0,
  });
  ctx.life.cloudShadows({
    count: 3,
    size: [10, 18],
    alpha: 0.11,
    speed: 0.36,
    color: '#1e3b37',
    day: 1,
    night: 0,
  });

  return {
    stats: { cards: 132, nodes: 64 },
    spots: { pagoda: [8, 4, -8.8], bridge: [0.35, 0.8, 3.4], sun: [-3.4, 6, -21] },
    ambient(_t: number) {
      // gentle lantern shimmer through the shared flame scale is left to the lens; only a tiny boat rock here
      if (b?.pivot) {
        // rotation.z is not the hinge axis, so keep the boat strictly on its hinge; add no fake bobbing
      }
    },
  };
}