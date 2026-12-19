export const FLAP_PRESETS: Record<'warm' | 'crisp' | 'soft' | string, any>;
export const STEP_SURFACES: Record<string, any>;
export class PaperSound {
  constructor(opts?: any);
  unlock(): void;
  flap(opts?: any): void;
  step(opts?: any): void;
  setMuted(muted: boolean): void;
  dispose(): void;
  [key: string]: any;
}
export function createFlapCollector(...args: any[]): any;
