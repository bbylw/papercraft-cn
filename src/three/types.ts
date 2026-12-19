import type * as THREE from 'three';

export type MoodName = 'day' | 'dusk' | 'night';

export interface PopupOptions {
  x?: number;
  z?: number;
  yaw?: number | null;
  cross?: boolean | 'full' | 'half' | 'half-front' | 'quarter';
  angle?: number;
  scale?: number;
  height?: number;
  edge?: number;
  res?: number;
  sharp?: boolean;
  sway?: number;
  order?: number;
  rest?: number;
  seed?: number;
  holes?: any;
  second?: any;
  /** Reuse one printed card (geometry + materials) for repeated trees / shrubs / rocks. */
  templateKey?: string;
}

export interface NodePopupOptions {
  x?: number;
  z?: number;
  yaw?: number;
  scale?: number;
  height?: number;
  order?: number;
  rest?: number;
  sway?: number;
  seed?: number;
}

export interface WorldContext {
  THREE: typeof THREE;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  paper: any;
  life: any;
  printGround: (draw: (t: any) => void, opts?: { ppu?: number; seed?: number }) => THREE.Mesh;
  addPopup: (pts: any[], paint: ((P: any) => void) | null, opts?: PopupOptions) => any;
  addNodePopup: (node: THREE.Object3D, height: number, opts?: NodePopupOptions) => any;
  addLamp: (x: number, y: number, z: number, k?: number, distance?: number) => void;
  addGlow: (node: THREE.Object3D) => void;
  cardOpts: (x: number, z: number, scale?: number, sharp?: boolean) => any;
  addHinge: (h: any) => any;
  onStep: (fn: (t: number, dt: number) => void) => void;
}

export interface WorldRuntime {
  stats: { cards: number; nodes: number };
  ambient?: (t: number, dt: number) => void;
  spots?: Record<string, [number, number, number]>;
}