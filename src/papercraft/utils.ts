/**
 * Core deterministic utilities for the architectural papercraft engine.
 */

export const PAPER_PALETTE = {
  voidBg: '#050403',
  voidEdge: '#14100C',
  ivoryBright: '#F6EEDB',
  ivory: '#EDE0C6',
  cream: '#E2D1B2',
  parchment: '#CEB995',
  cardShade: '#B69D77',
  umberEdge: '#8A6F50',
  deepCrease: '#5A4633',
  inkDark: '#33261C',
  windowVoid: '#2A2018',
  // Iconic reference accents: dusty powder-blue & warm coral-terracotta
  powderBlueLight: '#A2C0CC',
  powderBlue: '#7FA2B3',
  powderBlueDeep: '#4F6E7F',
  marySlate: '#4C687A',
  terracottaLight: '#E5A183',
  terracotta: '#CE7455',
  terracottaDeep: '#9D4C35',
  goldRibbon: '#C9A45C',
  goldBright: '#E0C27E',
  oliveSoft: '#969B7C',
  oliveDeep: '#656C50',
  linen: '#F3E9D6',
  cloakOchre: '#BD965E',
  cloakSlate: '#677C84',
  cloakClay: '#AE6F55',
  lightGlow: '#FFF4DC',
} as const;

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smooth01(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

export function smootherstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return lerp(current, target, 1 - Math.exp(-lambda * Math.max(0, dt)));
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export interface Point2D {
  x: number;
  y: number;
}

export function bbox2D(pts: Point2D[]): { minX: number; minY: number; maxX: number; maxY: number; width: number; height: number } {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}

/**
 * Validates that a 2D paper cutout contour is finite, non-degenerate, and has positive area.
 */
export function validateOutline(pts: Point2D[]): { valid: boolean; area: number; reason?: string } {
  if (pts.length < 3) {
    return { valid: false, area: 0, reason: 'outline needs at least 3 vertices' };
  }
  let area2 = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    if (!Number.isFinite(a.x) || !Number.isFinite(a.y)) {
      return { valid: false, area: 0, reason: 'non-finite vertex' };
    }
    area2 += a.x * b.y - b.x * a.y;
  }
  const area = Math.abs(area2) * 0.5;
  if (area < 1e-6) {
    return { valid: false, area, reason: 'zero-area contour' };
  }
  return { valid: true, area };
}

/**
 * Adds subtle hand-cut edge irregularity to a 2D polygon contour.
 */
export function roughenOutline(pts: Point2D[], amp: number, seed: number): Point2D[] {
  const rng = mulberry32(seed);
  return pts.map((p) => ({
    x: p.x + (rng() - 0.5) * 2 * amp,
    y: p.y + (rng() - 0.5) * 2 * amp,
  }));
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function mixHex(a: string, b: string, t: number): string {
  const f = clamp(t, 0, 1);
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const r = Math.round(lerp(r1, r2, f));
  const g = Math.round(lerp(g1, g2, f));
  const bl = Math.round(lerp(b1, b2, f));
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}
