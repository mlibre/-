import * as THREE from 'three';
import { mixHex, mulberry32, PAPER_PALETTE } from './utils.ts';

/**
 * Museum-grade procedural papercraft texture bundle featuring:
 * - High-resolution rag paper grain, bump relief, scalloped clay roof tiles & ashlar masonry
 * - Alpha-cutout laser-cut lacy tree canopies, multi-tone blossom sprigs, feathery pines & lace rim
 * - Theatrical chiaroscuro spotlight base platter with baked village AO & diagonal cast shadows
 */

export interface PaperTextureBundle {
  paperAlbedo: THREE.CanvasTexture;
  paperBump: THREE.CanvasTexture;
  baseFloor: THREE.CanvasTexture;
  stackedPages: THREE.CanvasTexture;
  clothCover: THREE.CanvasTexture;
  roofPleats: THREE.CanvasTexture;
  terracottaTile: THREE.CanvasTexture;
  stoneMasonry: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  castShadow: THREE.CanvasTexture;
  voidFloor: THREE.CanvasTexture;
  lacyCanopyCutout: THREE.CanvasTexture;
  bareTwigCutout: THREE.CanvasTexture;
  blossomSprigCutout: THREE.CanvasTexture;
  pineBoughCutout: THREE.CanvasTexture;
  laceFenceCutout: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  opts: {
    srgb?: boolean;
    repeatX?: number;
    repeatY?: number;
    maxAniso?: number;
    clamp?: boolean;
  } = {},
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (opts.srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = opts.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = opts.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (opts.repeatX || opts.repeatY) {
    tex.repeat.set(opts.repeatX ?? 1, opts.repeatY ?? 1);
  }
  tex.anisotropy = opts.maxAniso ?? 4;
  tex.needsUpdate = true;
  return tex;
}

function createPaperFiberCanvas(size: number, seed: number, bumpMode: boolean): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size, size);
  const rng = mulberry32(seed);

  ctx.fillStyle = bumpMode ? '#808080' : '#f8f2e4';
  ctx.fillRect(0, 0, size, size);

  const img = ctx.getImageData(0, 0, size, size);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (rng() - 0.5) * (bumpMode ? 52 : 22);
    const fine = (rng() - 0.5) * (bumpMode ? 26 : 11);
    const delta = n + fine;
    data[i] = Math.min(255, Math.max(0, data[i] + delta));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + delta * (bumpMode ? 1 : 0.96)));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + delta * (bumpMode ? 1 : 0.87)));
  }
  ctx.putImageData(img, 0, 0);

  const fiberCount = bumpMode ? 760 : 880;
  ctx.lineCap = 'round';
  for (let i = 0; i < fiberCount; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 5 + rng() * 19;
    const ang = rng() * Math.PI * 2;
    const dark = rng() > 0.44;
    ctx.strokeStyle = bumpMode
      ? dark ? 'rgba(42,42,42,0.24)' : 'rgba(225,225,225,0.24)'
      : dark ? 'rgba(116,84,54,0.13)' : 'rgba(255,252,244,0.3)';
    ctx.lineWidth = 0.6 + rng() * 1.0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.cos(ang + 0.35) * len * 0.5,
      y + Math.sin(ang + 0.35) * len * 0.5,
      x + Math.cos(ang) * len,
      y + Math.sin(ang) * len,
    );
    ctx.stroke();
  }

  if (!bumpMode) {
    for (let i = 0; i < 320; i++) {
      ctx.fillStyle = `rgba(96, 68, 42, ${0.05 + rng() * 0.16})`;
      ctx.fillRect(rng() * size, rng() * size, 1 + rng() * 1.6, 1 + rng() * 1.3);
    }
  }
  return canvas;
}

/**
 * Dramatic theatrical museum-spotlight circular ivory base plate with:
 * - Warm blazing left-front softbox highlight vs velvety espresso right/rear vignette
 * - Baked multi-lobe village cluster ambient occlusion + diagonal cast shadow sweeps
 * - Intricate concentric scored cobblestone promenade grooves
 */
function createBaseFloorCanvas(size = 1024): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size, size);
  const c = size / 2;
  const rng = mulberry32(9241);

  // Balanced warm-left softbox vs rich deep umber shadow falloff (no blown-out white glare!)
  const grad = ctx.createRadialGradient(
    c - size * 0.18,
    c + size * 0.08,
    size * 0.05,
    c + size * 0.05,
    c - size * 0.04,
    size * 0.56,
  );
  grad.addColorStop(0.0, '#F6EAD0');
  grad.addColorStop(0.28, '#E6D4B2');
  grad.addColorStop(0.52, '#C8AC82');
  grad.addColorStop(0.75, '#967853');
  grad.addColorStop(0.92, '#5F462D');
  grad.addColorStop(1.0, '#382616');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle baked diagonal architectural shadow sweeping right-rear from the village cluster
  ctx.save();
  ctx.translate(c + size * 0.05, c - size * 0.05);
  ctx.rotate(-0.28);
  const shadowSweep = ctx.createRadialGradient(0, 0, size * 0.04, 0, 0, size * 0.44);
  shadowSweep.addColorStop(0, 'rgba(34, 21, 11, 0.62)');
  shadowSweep.addColorStop(0.45, 'rgba(46, 29, 16, 0.36)');
  shadowSweep.addColorStop(0.78, 'rgba(58, 38, 22, 0.14)');
  shadowSweep.addColorStop(1, 'rgba(58, 38, 22, 0)');
  ctx.fillStyle = shadowSweep;
  ctx.scale(1.18, 0.68);
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.44, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Concentric delicate inlaid stone walkway rings
  for (let r = size * 0.11; r < size * 0.49; r += 10) {
    const major = r % 40 === 0;
    ctx.strokeStyle = major ? 'rgba(58, 38, 22, 0.24)' : 'rgba(72, 48, 28, 0.14)';
    ctx.lineWidth = major ? 2.0 : 0.8;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 252, 242, 0.36)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(c, c, r + 1.4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Sweeping parallel curved cobblestone road tracks wrapping the foreground apron
  for (let i = 0; i < 7; i++) {
    ctx.strokeStyle = i === 0 || i === 6 ? 'rgba(42, 26, 14, 0.52)' : 'rgba(58, 38, 22, 0.3)';
    ctx.lineWidth = i === 0 || i === 6 ? 2.8 : 1.25;
    ctx.beginPath();
    ctx.ellipse(
      c,
      c + size * 0.10,
      size * (0.29 + i * 0.024),
      size * (0.19 + i * 0.016),
      0,
      Math.PI * 0.02,
      Math.PI * 0.98,
    );
    ctx.stroke();
  }

  // Staggered cobblestone joints along the curved promenade
  ctx.strokeStyle = 'rgba(58, 38, 22, 0.20)';
  ctx.lineWidth = 1.0;
  for (let ring = 0; ring < 5; ring++) {
    const r = size * (0.31 + ring * 0.025);
    const ry = size * (0.20 + ring * 0.017);
    const rNext = r + size * 0.025;
    const ryNext = ry + size * 0.017;
    const step = 0.038 + (ring % 2) * 0.008;
    const startA = Math.PI * 0.05 + (ring % 2) * 0.018;
    for (let a = startA; a < Math.PI * 0.95; a += step) {
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * r, c + size * 0.1 + Math.sin(a) * ry);
      ctx.lineTo(c + Math.cos(a) * rNext, c + size * 0.1 + Math.sin(a) * ryNext);
      ctx.stroke();
    }
  }

  // Gentle vertical central book spine gutter shadow
  const spineGrad = ctx.createLinearGradient(c - 42, 0, c + 42, 0);
  spineGrad.addColorStop(0, 'rgba(34, 21, 11, 0)');
  spineGrad.addColorStop(0.45, 'rgba(34, 21, 11, 0.18)');
  spineGrad.addColorStop(0.5, 'rgba(20, 12, 6, 0.52)');
  spineGrad.addColorStop(0.55, 'rgba(34, 21, 11, 0.16)');
  spineGrad.addColorStop(1, 'rgba(34, 21, 11, 0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(c - 42, 0, 84, size);

  // Subtle stitched center fold scoring
  ctx.strokeStyle = 'rgba(34, 22, 12, 0.48)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.moveTo(c, 0);
  ctx.lineTo(c, size);
  ctx.stroke();
  ctx.setLineDash([]);

  // Organic fine rag speckles & slight warm age patina
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = `rgba(74, 50, 30, ${0.03 + rng() * 0.11})`;
    ctx.fillRect(rng() * size, rng() * size, 1 + rng() * 2.2, 1 + rng() * 1.4);
  }
  return canvas;
}

function createStackedPagesCanvas(w = 512, h = 128): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(w, h);
  const rng = mulberry32(4409);

  ctx.fillStyle = '#DFCFAF';
  ctx.fillRect(0, 0, w, h);

  const leaves = 36;
  for (let i = 0; i < leaves; i++) {
    const y = (i / leaves) * h;
    const tone = i % 2 === 0 ? '#F4E8D0' : '#CFB894';
    ctx.fillStyle = mixHex(tone, '#9E8259', rng() * 0.28);
    ctx.fillRect(0, y, w, h / leaves);

    ctx.strokeStyle = `rgba(54, 36, 20, ${0.24 + rng() * 0.28})`;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
    ctx.stroke();
  }

  const edgeGrad = ctx.createLinearGradient(0, 0, 0, h);
  edgeGrad.addColorStop(0, 'rgba(30, 19, 10, 0.34)');
  edgeGrad.addColorStop(0.18, 'rgba(30, 19, 10, 0)');
  edgeGrad.addColorStop(0.82, 'rgba(30, 19, 10, 0)');
  edgeGrad.addColorStop(1, 'rgba(18, 11, 6, 0.58)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, w, h);
  return canvas;
}

function createClothCoverCanvas(size = 256): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#241B15';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < size; i += 4) {
    ctx.strokeStyle = 'rgba(220, 196, 158, 0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(10, 7, 4, 0.26)';
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  return canvas;
}

function createRoofPleatsCanvas(size = 512): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#F7ECDA';
  ctx.fillRect(0, 0, size, size);

  const count = 16;
  for (let i = 0; i < count; i++) {
    const x = (i / count) * size;
    const w = size / count;
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, 'rgba(46, 30, 16, 0.36)');
    g.addColorStop(0.22, 'rgba(255, 253, 246, 0.28)');
    g.addColorStop(0.78, 'rgba(130, 96, 62, 0.1)');
    g.addColorStop(1, 'rgba(44, 28, 15, 0.38)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, w, size);
  }
  return canvas;
}

/**
 * Rich overlapping scalloped clay terracotta barrel tiles with deep shadowed lips
 * and natural kiln-fired patina!
 */
function createTerracottaTileCanvas(size = 512): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#9D452C';
  ctx.fillRect(0, 0, size, size);
  const rng = mulberry32(5521);

  const rows = 18;
  const cols = 14;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off;
      const y = r * rh;
      const base = mixHex('#E49B7A', '#A84E36', rng() * 0.72);
      const tg = ctx.createLinearGradient(x, y, x, y + rh);
      tg.addColorStop(0, mixHex(base, '#FFF3E2', 0.32));
      tg.addColorStop(0.65, base);
      tg.addColorStop(1, mixHex(base, '#4A1E12', 0.46));

      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(x + 1, y);
      ctx.lineTo(x + cw - 1, y);
      ctx.lineTo(x + cw - 1, y + rh * 0.72);
      ctx.quadraticCurveTo(x + cw * 0.5, y + rh * 1.15, x + 1, y + rh * 0.72);
      ctx.closePath();
      ctx.fill();

      // Deep scalloped shadow lip underneath each clay shingle
      ctx.strokeStyle = 'rgba(38, 14, 7, 0.55)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(x + 1, y + rh * 0.72);
      ctx.quadraticCurveTo(x + cw * 0.5, y + rh * 1.15, x + cw - 1, y + rh * 0.72);
      ctx.stroke();

      // Vertical seam groove
      ctx.strokeStyle = 'rgba(42, 16, 8, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + cw - 0.5, y);
      ctx.lineTo(x + cw - 0.5, y + rh * 0.75);
      ctx.stroke();
    }
  }
  return canvas;
}

/**
 * Weathered sepia/charcoal ashlar stone masonry with recessed mortar shadows
 * and lit bevel edges (modeled on the center stone arch bridge in `reference.jpeg`).
 */
function createStoneMasonryCanvas(size = 512): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size, size);
  const rng = mulberry32(7733);

  ctx.fillStyle = '#524436';
  ctx.fillRect(0, 0, size, size);

  const rows = 20;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    let x = -((r % 2) * 24);
    while (x < size) {
      const bw = 34 + rng() * 38;
      const tone = mixHex('#DFD3BE', '#8F806C', rng() * 0.65);
      ctx.fillStyle = tone;
      ctx.fillRect(x + 1.5, y + 1.5, bw - 3, rh - 3);

      // Lit upper bevel
      ctx.fillStyle = 'rgba(255, 250, 236, 0.28)';
      ctx.fillRect(x + 1.5, y + 1.5, bw - 3, 2.2);

      // Recessed shadow lower lip
      ctx.fillStyle = 'rgba(32, 22, 14, 0.36)';
      ctx.fillRect(x + 1.5, y + rh - 3.5, bw - 3, 2.0);
      x += bw;
    }
  }

  // Subtle vertical watercolor stone stain & strong bottom AO
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, 'rgba(255, 248, 230, 0.14)');
  g.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
  g.addColorStop(1, 'rgba(26, 17, 10, 0.54)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function createContactShadowCanvas(size = 128): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size, size);
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, size * 0.04, c, c, size * 0.5);
  g.addColorStop(0, 'rgba(22, 13, 6, 0.78)');
  g.addColorStop(0.45, 'rgba(36, 22, 11, 0.44)');
  g.addColorStop(0.78, 'rgba(48, 32, 18, 0.14)');
  g.addColorStop(1, 'rgba(48, 32, 18, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/**
 * Directional elongated espresso shadow decal cast rightward/rearward by buildings,
 * spires, trees, and figures (ensures consistent theatrical chiaroscuro on ALL GPUs!).
 */
function createCastShadowCanvas(size = 256): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.clearRect(0, 0, size, size);
  const g = ctx.createLinearGradient(0, size * 0.5, size, size * 0.5);
  g.addColorStop(0.0, 'rgba(24, 14, 7, 0.62)');
  g.addColorStop(0.45, 'rgba(34, 21, 11, 0.34)');
  g.addColorStop(0.85, 'rgba(46, 30, 16, 0.08)');
  g.addColorStop(1.0, 'rgba(46, 30, 16, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(size * 0.42, size * 0.5, size * 0.46, size * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  return canvas;
}

function createVoidFloorCanvas(size = 512): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size, size);
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, size * 0.04, c, c, size * 0.5);
  g.addColorStop(0, '#130D09');
  g.addColorStop(0.28, '#080604');
  g.addColorStop(0.55, '#040302');
  g.addColorStop(1, '#030202');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/**
 * Alpha-cutout laser-cut pierced ivory botanical canopy!
 * True delicate negative-space twigs & clusters of tiny scalloped paper leaves
 * so pure black studio sky shines gracefully through — zero chunky pancake blobs!
 */
function createLacyCanopyCutoutCanvas(size = 512, bareOnly = false): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.clearRect(0, 0, size, size);
  const rng = mulberry32(bareOnly ? 8842 : 4192);

  // Crisp museum ivory-cream gradient with high vertical value separation
  const paperColor = (yNorm: number) => {
    const t = Math.min(1, Math.max(0, yNorm));
    return mixHex('#FFFDF5', '#9D8362', t * 0.85);
  };

  const drawLeafCluster = (cx: number, cy: number, radius: number, count: number) => {
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2;
      const dist = rng() * radius * 0.85;
      const lx = cx + Math.cos(a) * dist * 1.15;
      const ly = cy + Math.sin(a) * dist * 0.78;
      const lw = 8 + rng() * 14;
      const lh = 4 + rng() * 7;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(a + (rng() - 0.5) * 0.6);
      ctx.fillStyle = paperColor(ly / size);
      ctx.beginPath();
      ctx.ellipse(0, 0, lw, lh, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  const drawBranch = (x0: number, y0: number, angle: number, len: number, width: number, depth: number) => {
    const bend = (rng() - 0.5) * len * 0.28;
    const x1 = x0 + Math.sin(angle) * len;
    const y1 = y0 - Math.cos(angle) * len;
    const mx = (x0 + x1) * 0.5 + Math.cos(angle) * bend;
    const my = (y0 + y1) * 0.5 + Math.sin(angle) * bend;

    ctx.strokeStyle = paperColor(y0 / size);
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(mx, my, x1, y1);
    ctx.stroke();

    if (depth > 0) {
      const n = depth === 4 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const spread = (i - (n - 1) * 0.5) * (0.44 + rng() * 0.22) + (rng() - 0.5) * 0.14;
        drawBranch(x1, y1, angle + spread, len * (0.68 + rng() * 0.14), Math.max(1.8, width * 0.62), depth - 1);
      }
      if (!bareOnly && depth <= 2 && rng() > 0.35) {
        drawLeafCluster(x1, y1, 22 + depth * 6, 9 + depth * 2);
      }
    } else if (!bareOnly) {
      drawLeafCluster(x1, y1, 26 + rng() * 14, 15 + Math.floor(rng() * 8));
    }
  };

  drawBranch(size * 0.5, size * 0.98, (rng() - 0.5) * 0.08, size * 0.28, bareOnly ? 14 : 20, bareOnly ? 3 : 4);

  if (!bareOnly) {
    // Punch delicate laser-cut pinholes inside dense leaf patches for authentic lacework!
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 420; i++) {
      const px = size * (0.1 + rng() * 0.8);
      const py = size * (0.06 + rng() * 0.65);
      const r = 1.8 + rng() * 4.2;
      ctx.beginPath();
      ctx.ellipse(px, py, r * 1.15, r * 0.72, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  return canvas;
}

/**
 * Alpha-cutout multi-tone coral/salmon/apricot cherry blossom sprig card!
 * Layered petals with espresso twig stems, deep terracotta inner shadow & cream blush tips.
 */
function createBlossomSprigCanvas(size = 512): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.clearRect(0, 0, size, size);
  const rng = mulberry32(6617);

  // Subtle dark woody branching twigs radiating from center
  ctx.strokeStyle = '#3B2318';
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + (rng() - 0.5) * 0.4;
    const len = size * (0.2 + rng() * 0.18);
    ctx.lineWidth = 4 + rng() * 4;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.54);
    ctx.quadraticCurveTo(
      size * 0.5 + Math.cos(a + 0.25) * len * 0.5,
      size * 0.54 + Math.sin(a + 0.25) * len * 0.5,
      size * 0.5 + Math.cos(a) * len,
      size * 0.54 + Math.sin(a) * len,
    );
    ctx.stroke();
  }

  const tones = ['#7A301F', '#B64E35', '#D67353', '#E79A7C', '#F6CCB5', '#FCE9DC'];
  // Build lush concentric clusters of crisp 5-petal paper blossoms
  for (let i = 0; i < 190; i++) {
    const a = rng() * Math.PI * 2;
    const rad = Math.pow(rng(), 0.62) * size * 0.42;
    const cx = size * 0.5 + Math.cos(a) * rad;
    const cy = size * 0.5 + Math.sin(a) * rad * 0.88;
    // Deeper warm tones near bottom-right, luminous peach-blush near upper-left!
    const lightScore = Math.max(0, Math.min(1, 0.55 - (cx / size - 0.45) * 0.6 - (cy / size - 0.42) * 0.85));
    const idx = Math.min(tones.length - 1, Math.floor((lightScore * 0.72 + rng() * 0.38) * tones.length));
    const r = 9 + rng() * 14;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rng() * Math.PI * 2);
    ctx.fillStyle = tones[idx];
    const petals = 5;
    for (let p = 0; p < petals; p++) {
      const pa = (p / petals) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(pa) * r * 0.55, Math.sin(pa) * r * 0.55, r * 0.56, r * 0.34, pa, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = idx >= 3 ? '#B6583C' : '#3E1A11';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return canvas;
}

/**
 * Alpha-cutout feathery multi-tier spruce/cypress silhouette with organic needle notches!
 */
function createPineBoughCutoutCanvas(size = 512): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.clearRect(0, 0, size, size);
  const rng = mulberry32(3197);

  // Neutral white/gray shading map multiplied by Three.js material color (dusty blue / cream!)
  const trunkG = ctx.createLinearGradient(0, 0, 0, size);
  trunkG.addColorStop(0, '#FFFFFF');
  trunkG.addColorStop(0.7, '#E0E0E0');
  trunkG.addColorStop(1, '#8C8C8C');
  ctx.fillStyle = trunkG;
  ctx.fillRect(size * 0.48, size * 0.12, size * 0.04, size * 0.86);

  const tiers = 13;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const y = size * (0.07 + t * 0.78);
    const span = size * (0.07 + Math.pow(t, 0.88) * 0.38);
    const shade = Math.round(255 - t * 68);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;

    const needles = 14 + Math.floor(t * 18);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(size * 0.5, y - 16);
      ctx.quadraticCurveTo(size * 0.5 + side * span * 0.48, y + 6, size * 0.5 + side * span, y + 26 + rng() * 14);
      for (let k = needles; k >= 0; k--) {
        const kt = k / needles;
        const bx = size * 0.5 + side * span * kt;
        const by = y + 18 * kt + (k % 2 === 0 ? 18 : 2) + (rng() - 0.5) * 6;
        ctx.lineTo(bx, by);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  return canvas;
}

/**
 * Intricate die-cut floral/trefoil scalloped paper apron fence wrapping the oval book rim!
 */
function createLaceFenceCutoutCanvas(w = 512, h = 192): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.clearRect(0, 0, w, h);

  // Soft organic rolling paper hills/clouds apron matching reference.jpeg!
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#FFF8EA');
  grad.addColorStop(0.5, '#E9D6B5');
  grad.addColorStop(1, '#AE926B');
  ctx.fillStyle = grad;

  // Varied organic multi-lobe cloud wave profile (no repetitive uniform pickets!)
  const peaks: Array<[number, number]> = [
    [0.0, 0.56],
    [0.09, 0.34],
    [0.19, 0.50],
    [0.31, 0.24],
    [0.44, 0.48],
    [0.57, 0.28],
    [0.68, 0.52],
    [0.80, 0.22],
    [0.91, 0.44],
    [1.0, 0.56],
  ];
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * peaks[0][1]);
  for (let i = 1; i < peaks.length; i++) {
    const [px0, py0] = peaks[i - 1];
    const [px1, py1] = peaks[i];
    const mx = ((px0 + px1) * 0.5) * w;
    const my = Math.min(py0, py1) * 0.92 * h;
    ctx.quadraticCurveTo(mx, my, px1 * w, py1 * h);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Delicate tiny laser-cut pinholes nestled organically inside hill crests
  ctx.globalCompositeOperation = 'destination-out';
  const holeCenters: Array<[number, number, number]> = [
    [0.11, 0.62, 7],
    [0.31, 0.54, 9],
    [0.31, 0.72, 4.5],
    [0.57, 0.58, 8],
    [0.80, 0.52, 9.5],
    [0.80, 0.71, 4.5],
    [0.46, 0.74, 5],
    [0.68, 0.75, 5],
  ];
  for (const [hx, hy, hr] of holeCenters) {
    ctx.beginPath();
    ctx.arc(hx * w, hy * h, hr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';

  // Crisp subtle sepia cut-edge highlight along bottom rim & upper wave
  ctx.strokeStyle = 'rgba(66, 44, 24, 0.36)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(0, h * peaks[0][1]);
  for (let i = 1; i < peaks.length; i++) {
    const [px0, py0] = peaks[i - 1];
    const [px1, py1] = peaks[i];
    const mx = ((px0 + px1) * 0.5) * w;
    const my = Math.min(py0, py1) * 0.92 * h;
    ctx.quadraticCurveTo(mx, my, px1 * w, py1 * h);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 36, 18, 0.52)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, h - 2);
  ctx.lineTo(w, h - 2);
  ctx.stroke();

  return canvas;
}

export function createPaperTextureBundle(maxAniso = 4): PaperTextureBundle {
  const paperAlbedo = configureTexture(createPaperFiberCanvas(512, 1337, false), { srgb: true, repeatX: 2, repeatY: 2, maxAniso });
  const paperBump = configureTexture(createPaperFiberCanvas(512, 2029, true), { srgb: false, repeatX: 2, repeatY: 2, maxAniso });
  const baseFloor = configureTexture(createBaseFloorCanvas(1024), { srgb: true, maxAniso, clamp: true });
  const stackedPages = configureTexture(createStackedPagesCanvas(512, 128), { srgb: true, repeatX: 6, repeatY: 1, maxAniso });
  const clothCover = configureTexture(createClothCoverCanvas(256), { srgb: true, repeatX: 4, repeatY: 4, maxAniso });
  const roofPleats = configureTexture(createRoofPleatsCanvas(512), { srgb: true, maxAniso });
  const terracottaTile = configureTexture(createTerracottaTileCanvas(512), { srgb: true, maxAniso });
  const stoneMasonry = configureTexture(createStoneMasonryCanvas(512), { srgb: true, maxAniso });
  const contactShadow = configureTexture(createContactShadowCanvas(128), { srgb: false, maxAniso: 1, clamp: true });
  const castShadow = configureTexture(createCastShadowCanvas(256), { srgb: false, maxAniso: 1, clamp: true });
  const voidFloor = configureTexture(createVoidFloorCanvas(512), { srgb: true, maxAniso: 1, clamp: true });

  const lacyCanopyCutout = configureTexture(createLacyCanopyCutoutCanvas(512, false), { srgb: true, maxAniso, clamp: true });
  const bareTwigCutout = configureTexture(createLacyCanopyCutoutCanvas(512, true), { srgb: true, maxAniso, clamp: true });
  const blossomSprigCutout = configureTexture(createBlossomSprigCanvas(512), { srgb: true, maxAniso, clamp: true });
  const pineBoughCutout = configureTexture(createPineBoughCutoutCanvas(512), { srgb: true, maxAniso, clamp: true });
  const laceFenceCutout = configureTexture(createLaceFenceCutoutCanvas(512, 192), { srgb: true, repeatX: 7, repeatY: 1, maxAniso });

  const all = [
    paperAlbedo, paperBump, baseFloor, stackedPages, clothCover,
    roofPleats, terracottaTile, stoneMasonry, contactShadow, castShadow, voidFloor,
    lacyCanopyCutout, bareTwigCutout, blossomSprigCutout, pineBoughCutout, laceFenceCutout,
  ];
  return {
    paperAlbedo, paperBump, baseFloor, stackedPages, clothCover,
    roofPleats, terracottaTile, stoneMasonry, contactShadow, castShadow, voidFloor,
    lacyCanopyCutout, bareTwigCutout, blossomSprigCutout, pineBoughCutout, laceFenceCutout,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}

/**
 * Generates crisp hand-lettered Arabic/Persian calligraphy plaques with antique gold frame.
 */
export function createCalligraphyTexture(
  arabicText: string,
  subtitle?: string,
  accentHex: string = PAPER_PALETTE.goldRibbon,
): THREE.CanvasTexture {
  const w = 512;
  const h = subtitle ? 190 : 140;
  const [canvas, ctx] = makeCanvas(w, h);

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#FFF8EA');
  g.addColorStop(1, '#E1CDAA');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4.5;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(56, 38, 22, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#20140C';
  ctx.font = '700 48px "Amiri", "Vazirmatn", "Traditional Arabic", serif';
  ctx.fillText(arabicText, w / 2, subtitle ? h * 0.42 : h * 0.52);

  if (subtitle) {
    ctx.fillStyle = '#533C27';
    ctx.font = '500 23px "Vazirmatn", "Tahoma", sans-serif';
    ctx.fillText(subtitle, w / 2, h * 0.74);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Architectural plastered wall facade texture (512px) with fine mortar seams,
 * watercolor aging, vertical corner shading & deep eave/base AO!
 */
export function createFacadeDetailTexture(
  variant: 'ivory' | 'warm' | 'terracotta' | 'stone' = 'ivory',
): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const [canvas, ctx] = makeCanvas(w, h);
  const rng = mulberry32(variant === 'ivory' ? 111 : variant === 'warm' ? 222 : variant === 'terracotta' ? 333 : 444);

  const base =
    variant === 'ivory'
      ? '#F6EBD6'
      : variant === 'warm'
        ? '#E2CA9F'
        : variant === 'terracotta'
          ? '#D17A58'
          : '#C4B69F';

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // Fine masonry / clapboard laser-cut score lines
  ctx.strokeStyle = 'rgba(48, 32, 18, 0.2)';
  ctx.lineWidth = 1.3;
  for (let y = 0; y < h; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 251, 242, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, y + 2);
    ctx.lineTo(w, y + 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(48, 32, 18, 0.2)';

    const offset = ((y / 22) % 2) * 32;
    for (let x = offset; x < w; x += 64) {
      if (rng() > 0.28) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 22);
        ctx.stroke();
      }
    }
  }

  // Subtle vertical corner shading to mimic recessed paper folds
  const sideAO = ctx.createLinearGradient(0, 0, w, 0);
  sideAO.addColorStop(0, 'rgba(34, 22, 12, 0.22)');
  sideAO.addColorStop(0.12, 'rgba(0, 0, 0, 0)');
  sideAO.addColorStop(0.88, 'rgba(0, 0, 0, 0)');
  sideAO.addColorStop(1, 'rgba(34, 22, 12, 0.28)');
  ctx.fillStyle = sideAO;
  ctx.fillRect(0, 0, w, h);

  // Dramatic baked cornice top shadow + grounded bottom AO
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(30, 19, 10, 0.42)');
  grad.addColorStop(0.11, 'rgba(255, 250, 238, 0.18)');
  grad.addColorStop(0.68, 'rgba(110, 76, 46, 0.06)');
  grad.addColorStop(1, 'rgba(28, 18, 9, 0.48)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
