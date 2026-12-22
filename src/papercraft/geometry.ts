import * as THREE from 'three';
import { elementFoldFactor, paperPopEase, windSway } from './motion.ts';
import { PaperTextureBundle, createFacadeDetailTexture } from './textures.ts';
import { mixHex, mulberry32, PAPER_PALETTE } from './utils.ts';

/**
 * Architectural papercraft geometry toolkit matching the museum-grade layered
 * ivory, powder-blue, and terracotta diorama style of the reference photograph.
 * Every piece is a composite multi-layered cardstock assembly with crisp visible
 * paper edges, ink scoring, and hinge-ready bottom pivots.
 */

export interface FoldItem {
  pivot: THREE.Object3D;
  delay: number;
  span?: number;
  /** 'hingeX' folds flat backwards around X (like a pop-up wall), 'scaleY' rises on tabs, 'hingeLeft'/'hingeRight' swing like gates */
  mode: 'hingeX' | 'hingeXFront' | 'scaleY' | 'hingeZLeft' | 'hingeZRight' | 'lift';
  /** Base resting rotation/scale/position when fully erect (fold = 1) */
  restRotX?: number;
  restRotZ?: number;
  restY?: number;
  liftDrop?: number;
}

export interface SwayItem {
  obj: THREE.Object3D;
  phase: number;
  amp: number;
  speed: number;
  axis: 'z' | 'x';
  baseRot: number;
}

export interface SpreadRegistry {
  folds: FoldItem[];
  sways: SwayItem[];
  textures: THREE.Texture[];
  addFold: (
    pivot: THREE.Object3D,
    mode?: FoldItem['mode'],
    delay?: number,
    span?: number,
    liftDrop?: number,
  ) => void;
  addSway: (obj: THREE.Object3D, phase: number, amp?: number, speed?: number, axis?: 'z' | 'x') => void;
  applyFold: (globalFold: number) => void;
  applySway: (time: number) => void;
}

export function createSpreadRegistry(): SpreadRegistry {
  const folds: FoldItem[] = [];
  const sways: SwayItem[] = [];
  const textures: THREE.Texture[] = [];

  return {
    folds,
    sways,
    textures,
    addFold(pivot, mode = 'hingeX', delay = 0, span = 0.56, liftDrop = 0.5) {
      folds.push({
        pivot,
        mode,
        delay,
        span,
        restRotX: pivot.rotation.x,
        restRotZ: pivot.rotation.z,
        restY: pivot.position.y,
        liftDrop,
      });
    },
    addSway(obj, phase, amp = 0.028, speed = 0.85, axis = 'z') {
      sways.push({
        obj,
        phase,
        amp,
        speed,
        axis,
        baseRot: axis === 'z' ? obj.rotation.z : obj.rotation.x,
      });
    },
    applyFold(globalFold: number) {
      const flatEps = 0.002;
      for (const item of folds) {
        const raw = elementFoldFactor(globalFold, item.delay, item.span ?? 0.56);
        const f = paperPopEase(raw);
        const clamped = Math.max(0, Math.min(1.045, f));
        const closed = 1 - Math.min(1, raw);

        switch (item.mode) {
          case 'hingeX':
            item.pivot.rotation.x = (item.restRotX ?? 0) - closed * (Math.PI * 0.495);
            item.pivot.visible = raw > flatEps;
            break;
          case 'hingeXFront':
            item.pivot.rotation.x = (item.restRotX ?? 0) + closed * (Math.PI * 0.495);
            item.pivot.visible = raw > flatEps;
            break;
          case 'hingeZLeft':
            item.pivot.rotation.z = (item.restRotZ ?? 0) + closed * (Math.PI * 0.48);
            item.pivot.visible = raw > flatEps;
            break;
          case 'hingeZRight':
            item.pivot.rotation.z = (item.restRotZ ?? 0) - closed * (Math.PI * 0.48);
            item.pivot.visible = raw > flatEps;
            break;
          case 'scaleY':
            item.pivot.scale.y = Math.max(0.004, clamped);
            item.pivot.visible = raw > flatEps;
            break;
          case 'lift':
            item.pivot.position.y = (item.restY ?? 0) - closed * (item.liftDrop ?? 0.5);
            item.pivot.scale.y = Math.max(0.01, Math.min(1, raw * 1.15));
            item.pivot.visible = raw > flatEps;
            break;
        }
      }
    },
    applySway(time: number) {
      for (const s of sways) {
        const delta = windSway(time, s.phase, s.amp, s.speed);
        if (s.axis === 'z') {
          s.obj.rotation.z = s.baseRot + delta;
        } else {
          s.obj.rotation.x = s.baseRot + delta;
        }
      }
    },
  };
}

export class PaperMaterialLibrary {
  readonly bundle: PaperTextureBundle;
  readonly ivoryFacadeTex: THREE.CanvasTexture;
  readonly warmFacadeTex: THREE.CanvasTexture;
  readonly terracottaFacadeTex: THREE.CanvasTexture;
  private readonly cache = new Map<string, THREE.MeshStandardMaterial>();
  private readonly lineCache = new Map<string, THREE.LineBasicMaterial>();
  readonly contactMat: THREE.MeshBasicMaterial;
  readonly windowVoidMat: THREE.MeshStandardMaterial;

  constructor(bundle: PaperTextureBundle) {
    this.bundle = bundle;
    this.ivoryFacadeTex = createFacadeDetailTexture('ivory');
    this.warmFacadeTex = createFacadeDetailTexture('warm');
    this.terracottaFacadeTex = createFacadeDetailTexture('terracotta');

    this.contactMat = new THREE.MeshBasicMaterial({
      map: bundle.contactShadow,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    });

    this.windowVoidMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(PAPER_PALETTE.windowVoid),
      roughness: 0.96,
      metalness: 0,
      side: THREE.DoubleSide,
    });
  }

  /**
   * Dead-matte cardstock material with gentle fiber bump relief.
   */
  paper(
    hex: string,
    opts: { doubleSide?: boolean; roughness?: number; emissive?: string; emissiveIntensity?: number; facade?: 'ivory' | 'warm' | 'terracotta' | 'pleat'; opacity?: number } = {},
  ): THREE.MeshStandardMaterial {
    const key = JSON.stringify({ hex, ...opts });
    const hit = this.cache.get(key);
    if (hit) return hit;

    const map =
      opts.facade === 'ivory'
        ? this.ivoryFacadeTex
        : opts.facade === 'warm'
          ? this.warmFacadeTex
          : opts.facade === 'terracotta'
            ? this.terracottaFacadeTex
            : opts.facade === 'pleat'
              ? this.bundle.roofPleats
              : this.bundle.paperAlbedo;

    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex),
      map,
      bumpMap: this.bundle.paperBump,
      bumpScale: 0.018,
      roughness: opts.roughness ?? 0.92,
      metalness: 0.0,
      side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
      emissiveIntensity: opts.emissiveIntensity ?? 0,
      transparent: opts.opacity !== undefined && opts.opacity < 1,
      opacity: opts.opacity ?? 1,
    });
    this.cache.set(key, mat);
    return mat;
  }

  inkLine(hex: string = PAPER_PALETTE.deepCrease, opacity = 0.55): THREE.LineBasicMaterial {
    const key = `${hex}-${opacity}`;
    const hit = this.lineCache.get(key);
    if (hit) return hit;
    const m = new THREE.LineBasicMaterial({ color: hex, transparent: opacity < 1, opacity });
    this.lineCache.set(key, m);
    return m;
  }

  dispose(): void {
    this.ivoryFacadeTex.dispose();
    this.warmFacadeTex.dispose();
    this.terracottaFacadeTex.dispose();
    this.contactMat.dispose();
    this.windowVoidMat.dispose();
    for (const m of this.cache.values()) m.dispose();
    for (const l of this.lineCache.values()) l.dispose();
  }
}

/**
 * Adds a crisp subtle paper-edge ink line matching laser-cut & scored edges.
 */
export function addEdgeLines(
  mesh: THREE.Mesh,
  mats: PaperMaterialLibrary,
  thresholdDeg = 32,
  hex: string = PAPER_PALETTE.deepCrease,
  opacity = 0.34,
): void {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdDeg);
  const line = new THREE.LineSegments(edges, mats.inkLine(hex, opacity));
  mesh.add(line);
}

/**
 * Extrudes a 2D shape into crisp thick cardstock with front/back shading and cut edges.
 */
export function createCardstockMesh(
  shape: THREE.Shape,
  thickness: number,
  colorHex: string,
  mats: PaperMaterialLibrary,
  opts: { bevel?: boolean; facade?: 'ivory' | 'warm' | 'terracotta' | 'pleat'; edgeLines?: boolean; castShadow?: boolean; emissive?: string; emissiveIntensity?: number } = {},
): THREE.Mesh {
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: opts.bevel ?? false,
    bevelThickness: opts.bevel ? 0.008 : 0,
    bevelSize: opts.bevel ? 0.006 : 0,
    bevelSegments: opts.bevel ? 1 : 0,
    curveSegments: 10,
  });
  // Center thickness symmetrically on Z so layered cards stack predictably
  geom.translate(0, 0, -thickness * 0.5);

  const faceMat = mats.paper(colorHex, {
    facade: opts.facade,
    emissive: opts.emissive,
    emissiveIntensity: opts.emissiveIntensity,
  });
  const edgeMat = mats.paper(mixHex(colorHex, PAPER_PALETTE.umberEdge, 0.38));

  const mesh = new THREE.Mesh(geom, [faceMat, edgeMat]);
  mesh.castShadow = opts.castShadow ?? true;
  mesh.receiveShadow = true;
  if (opts.edgeLines !== false) {
    addEdgeLines(mesh, mats, 38, PAPER_PALETTE.deepCrease, 0.28);
  }
  return mesh;
}

/**
 * Ground contact-shadow disc placed tightly at y = floorY + 0.014.
 */
export function createContactShadow(radius: number, mats: PaperMaterialLibrary, stretchZ = 1): THREE.Mesh {
  const g = new THREE.CircleGeometry(radius, 20);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mats.contactMat);
  m.scale.set(1, 1, stretchZ);
  m.position.y = 0.014;
  return m;
}

/**
 * Helper to draw a pointed or rounded arch hole inside a wall shape.
 */
function addArchHole(
  shape: THREE.Shape,
  cx: number,
  bottomY: number,
  w: number,
  h: number,
  pointed = true,
): void {
  const hw = w * 0.5;
  const springY = bottomY + h * (pointed ? 0.56 : 0.62);
  const hole = new THREE.Path();
  hole.moveTo(cx - hw, bottomY);
  hole.lineTo(cx - hw, springY);
  if (pointed) {
    hole.quadraticCurveTo(cx - hw * 0.85, bottomY + h * 0.88, cx, bottomY + h);
    hole.quadraticCurveTo(cx + hw * 0.85, bottomY + h * 0.88, cx + hw, springY);
  } else {
    hole.absarc(cx, springY, hw, Math.PI, 0, true);
  }
  hole.lineTo(cx + hw, bottomY);
  hole.closePath();
  shape.holes.push(hole);
}

/**
 * Intricate die-cut architectural wall with REAL punched arched windows/portals
 * and a dark recessed backing sheet right behind for dramatic reference-image contrast!
 */
export function createArchFacade(
  opts: {
    width: number;
    height: number;
    thickness?: number;
    cols: number;
    rows?: number;
    color?: string;
    recessColor?: string;
    hasPortal?: boolean;
    pointed?: boolean;
    parapet?: boolean;
    facade?: 'ivory' | 'warm' | 'terracotta';
  },
  mats: PaperMaterialLibrary,
): THREE.Group {
  const group = new THREE.Group();
  const w = opts.width;
  const h = opts.height;
  const t = opts.thickness ?? 0.06;
  const hw = w * 0.5;
  const rows = opts.rows ?? 1;
  const cols = opts.cols;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, h);

  if (opts.parapet) {
    const teeth = Math.max(4, Math.floor(w * 5));
    const step = w / teeth;
    for (let i = teeth; i > 0; i--) {
      const rx = -hw + i * step;
      const lx = -hw + (i - 1) * step;
      shape.lineTo(rx - step * 0.2, h);
      shape.lineTo(rx - step * 0.2, h + 0.09);
      shape.lineTo(lx + step * 0.2, h + 0.09);
      shape.lineTo(lx + step * 0.2, h);
      shape.lineTo(lx, h);
    }
  } else {
    shape.lineTo(-hw, h);
  }
  shape.closePath();

  const colW = w / (cols + 0.6);
  const winW = colW * 0.52;
  const startX = -hw + colW * 0.8;

  for (let r = 0; r < rows; r++) {
    const rowBase = r === 0 && opts.hasPortal ? 0.025 : h * (0.14 + r * (0.72 / rows));
    const winH = r === 0 && opts.hasPortal ? h * 0.44 : (h * 0.56) / rows;
    for (let c = 0; c < cols; c++) {
      const cx = startX + c * colW;
      const isCenterPortal = opts.hasPortal && r === 0 && Math.abs(c - (cols - 1) / 2) < 0.6;
      const cw = isCenterPortal ? winW * 1.45 : winW;
      const ch = isCenterPortal ? winH * 1.05 : winH * 0.78;
      addArchHole(shape, cx, rowBase, cw, ch, opts.pointed !== false);
    }
  }

  const front = createCardstockMesh(shape, t, opts.color ?? PAPER_PALETTE.ivory, mats, {
    facade: opts.facade ?? 'ivory',
  });
  group.add(front);

  // Dark recessed backing sheet seated cleanly INSIDE the rear face of the cutout
  // so punched arched windows ALWAYS show deep crisp miniature interior contrast
  // even when mounted directly onto solid tower/house cores!
  const backGeo = new THREE.PlaneGeometry(w * 0.94, h * 0.94);
  const backMat = opts.recessColor ? mats.paper(opts.recessColor, { doubleSide: true }) : mats.windowVoidMat;
  const back = new THREE.Mesh(backGeo, backMat);
  back.position.set(0, h * 0.47, -t * 0.5 + 0.008);
  back.receiveShadow = true;
  group.add(back);

  // Delicate twin vertical lancet bars (zero horizontal crossbars -> no cross silhouette!)
  if (rows >= 1 && !opts.recessColor) {
    const mullionMat = mats.paper(PAPER_PALETTE.ivoryBright);
    for (let r = 0; r < rows; r++) {
      if (r === 0 && opts.hasPortal) continue;
      const rowBase = h * (0.14 + r * (0.72 / rows));
      const winH = (h * 0.56) / rows * 0.78;
      for (let c = 0; c < cols; c++) {
        const cx = startX + c * colW;
        for (const ox of [-winW * 0.16, winW * 0.16]) {
          const barV = new THREE.Mesh(new THREE.BoxGeometry(0.018, winH * 0.8, 0.016), mullionMat);
          barV.position.set(cx + ox, rowBase + winH * 0.4, -t * 0.5 + 0.018);
          group.add(barV);
        }
      }
    }
  }

  // Delicate cornice trim strip along top
  const cornice = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.09, 0.055, t + 0.07),
    mats.paper(PAPER_PALETTE.ivoryBright),
  );
  cornice.position.set(0, h + 0.015, 0);
  cornice.castShadow = true;
  cornice.receiveShadow = true;
  group.add(cornice);

  return group;
}

/**
 * Multi-tiered architectural pop-up tower with stepped cornice collars, arched windows,
 * faceted pleated conical or domed roof, and finial spire — echoing the iconic towers
 * framing the reference photograph's skyline!
 */
export function createPopUpTower(
  opts: {
    width?: number;
    height?: number;
    tiers?: number;
    roofColor?: string;
    bodyColor?: string;
    accentColor?: string;
    domed?: boolean;
  },
  mats: PaperMaterialLibrary,
): THREE.Group {
  const group = new THREE.Group();
  const baseW = opts.width ?? 1.05;
  const totalH = opts.height ?? 3.8;
  const tiers = opts.tiers ?? 2;
  const bodyColor = opts.bodyColor ?? PAPER_PALETTE.ivory;
  const roofColor = opts.roofColor ?? PAPER_PALETTE.terracotta;
  const tierH = (totalH * 0.68) / tiers;

  let curY = 0;
  for (let i = 0; i < tiers; i++) {
    const scale = 1 - i * 0.16;
    const tw = baseW * scale;
    const th = tierH * (i === 0 ? 1.12 : 0.92);

    const core = new THREE.Mesh(
      new THREE.BoxGeometry(tw, th, tw * 0.92),
      mats.paper(mixHex(bodyColor, PAPER_PALETTE.cream, i * 0.25), { facade: 'ivory' }),
    );
    core.position.y = curY + th * 0.5;
    core.castShadow = true;
    core.receiveShadow = true;
    addEdgeLines(core, mats, 38, PAPER_PALETTE.deepCrease, 0.3);
    group.add(core);

    // Punched window facade overlay on front & side
    const winWall = createArchFacade(
      {
        width: tw * 0.98,
        height: th * 0.88,
        thickness: 0.035,
        cols: 2,
        rows: 1,
        color: mixHex(PAPER_PALETTE.ivoryBright, bodyColor, 0.3),
        pointed: true,
        facade: 'warm',
      },
      mats,
    );
    winWall.position.set(0, curY + th * 0.06, tw * 0.46 + 0.036);
    group.add(winWall);

    // Overhanging cornice collar
    const collar = new THREE.Mesh(
      new THREE.BoxGeometry(tw + 0.22, 0.08, tw * 0.92 + 0.22),
      mats.paper(i === tiers - 1 ? PAPER_PALETTE.ivoryBright : PAPER_PALETTE.parchment),
    );
    collar.position.y = curY + th + 0.04;
    collar.castShadow = true;
    collar.receiveShadow = true;
    addEdgeLines(collar, mats, 35, PAPER_PALETTE.deepCrease, 0.32);
    group.add(collar);

    // Tiny mid-eave skirt on multi-tier towers (just like the left spire in the reference!)
    if (i === 0 && tiers > 1) {
      const skirt = new THREE.Mesh(
        new THREE.ConeGeometry(tw * 0.88, 0.36, 8),
        mats.paper(opts.accentColor ?? PAPER_PALETTE.ivoryBright, { facade: 'pleat' }),
      );
      skirt.position.y = curY + th + 0.14;
      skirt.rotation.y = Math.PI / 8;
      skirt.castShadow = true;
      skirt.receiveShadow = true;
      addEdgeLines(skirt, mats, 32, PAPER_PALETTE.deepCrease, 0.28);
      group.add(skirt);
    }

    curY += th + 0.08;
  }

  // Faceted pleated roof or ribbed dome
  const topW = baseW * (1 - (tiers - 1) * 0.16);
  const roofH = totalH * 0.32;
  if (opts.domed) {
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(topW * 0.44, topW * 0.48, 0.34, 12),
      mats.paper(PAPER_PALETTE.ivoryBright),
    );
    drum.position.y = curY + 0.17;
    drum.castShadow = true;
    drum.receiveShadow = true;
    group.add(drum);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(topW * 0.48, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.54),
      mats.paper(roofColor, { facade: 'pleat' }),
    );
    dome.position.y = curY + 0.3;
    dome.castShadow = true;
    dome.receiveShadow = true;
    addEdgeLines(dome, mats, 28, PAPER_PALETTE.deepCrease, 0.25);
    group.add(dome);
    curY += 0.3 + topW * 0.48;
  } else {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(topW * 0.86, roofH, 8),
      mats.paper(roofColor, { facade: 'pleat' }),
    );
    cone.position.y = curY + roofH * 0.5;
    cone.rotation.y = Math.PI / 8;
    cone.castShadow = true;
    cone.receiveShadow = true;
    addEdgeLines(cone, mats, 28, PAPER_PALETTE.deepCrease, 0.32);
    group.add(cone);
    curY += roofH;
  }

  // Delicate paper finial needle
  const finial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.04, 0.34, 6),
    mats.paper(PAPER_PALETTE.goldRibbon),
  );
  finial.position.y = curY + 0.15;
  group.add(finial);

  return group;
}

/**
 * Grand layered domed sanctuary pavilion with colonnaded archway facade, stepped plinth,
 * ribbed dome, and warm recessed lantern opening.
 */
export function createDomedHall(
  opts: {
    width?: number;
    depth?: number;
    height?: number;
    domeColor?: string;
    bodyColor?: string;
    cols?: number;
  },
  mats: PaperMaterialLibrary,
): THREE.Group {
  const group = new THREE.Group();
  const w = opts.width ?? 3.0;
  const d = opts.depth ?? 1.8;
  const h = opts.height ?? 1.9;
  const bodyColor = opts.bodyColor ?? PAPER_PALETTE.ivory;
  const domeColor = opts.domeColor ?? PAPER_PALETTE.ivoryBright;

  // Stepped plinth base
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.45, 0.22, d + 0.45),
    mats.paper(PAPER_PALETTE.cream),
  );
  plinth.position.y = 0.11;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  addEdgeLines(plinth, mats, 40, PAPER_PALETTE.deepCrease, 0.28);
  group.add(plinth);

  // Main body volume
  const core = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    mats.paper(mixHex(bodyColor, PAPER_PALETTE.parchment, 0.22), { facade: 'ivory' }),
  );
  core.position.y = 0.22 + h * 0.5;
  core.castShadow = true;
  core.receiveShadow = true;
  group.add(core);

  // Front punched colonnade wall slightly proud for real layered cardstock shadow!
  const frontWall = createArchFacade(
    {
      width: w + 0.08,
      height: h,
      thickness: 0.075,
      cols: opts.cols ?? 3,
      rows: 1,
      color: bodyColor,
      hasPortal: true,
      pointed: true,
      parapet: true,
      facade: 'ivory',
    },
    mats,
  );
  frontWall.position.set(0, 0.22, d * 0.5 + 0.05);
  group.add(frontWall);

  // Upper clerestory band with punched arched windows!
  const upperW = w * 0.72;
  const upperH = h * 0.42;
  const upper = new THREE.Mesh(
    new THREE.BoxGeometry(upperW, upperH, d * 0.72),
    mats.paper(PAPER_PALETTE.ivoryBright, { facade: 'warm' }),
  );
  upper.position.y = 0.22 + h + upperH * 0.5;
  upper.castShadow = true;
  upper.receiveShadow = true;
  addEdgeLines(upper, mats, 38, PAPER_PALETTE.deepCrease, 0.28);
  group.add(upper);

  const clerestoryWall = createArchFacade(
    {
      width: upperW + 0.04,
      height: upperH * 0.92,
      thickness: 0.04,
      cols: 3,
      rows: 1,
      color: PAPER_PALETTE.ivoryBright,
      pointed: true,
      facade: 'ivory',
    },
    mats,
  );
  clerestoryWall.position.set(0, 0.22 + h + 0.02, d * 0.36 + 0.04);
  group.add(clerestoryWall);

  // Ribbed paper dome with terracotta window ring hint
  const domeR = upperW * 0.44;
  const drumY = 0.22 + h + upperH;
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(domeR * 0.96, domeR * 1.02, 0.28, 12),
    mats.paper(PAPER_PALETTE.terracottaDeep),
  );
  drum.position.y = drumY + 0.14;
  drum.castShadow = true;
  drum.receiveShadow = true;
  group.add(drum);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(domeR, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.55),
    mats.paper(domeColor, { facade: 'pleat' }),
  );
  dome.position.y = drumY + 0.24;
  dome.castShadow = true;
  dome.receiveShadow = true;
  addEdgeLines(dome, mats, 26, PAPER_PALETTE.deepCrease, 0.26);
  group.add(dome);

  // Crown lantern ring
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(domeR * 0.18, domeR * 0.22, 0.22, 8),
    mats.paper(PAPER_PALETTE.ivoryBright),
  );
  lantern.position.y = drumY + 0.24 + domeR * 0.96;
  group.add(lantern);

  return group;
}

/**
 * Reference-signature miniature pitched-roof house cutout with terracotta roof & recessed arches!
 */
export function createTownHouse(
  opts: {
    width?: number;
    height?: number;
    depth?: number;
    roofColor?: string;
    wallColor?: string;
    cols?: number;
    rows?: number;
  },
  mats: PaperMaterialLibrary,
): THREE.Group {
  const group = new THREE.Group();
  const w = opts.width ?? 1.55;
  const h = opts.height ?? 1.65;
  const d = opts.depth ?? 1.1;
  const wallColor = opts.wallColor ?? PAPER_PALETTE.ivory;
  const roofColor = opts.roofColor ?? PAPER_PALETTE.terracotta;

  const core = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    mats.paper(mixHex(wallColor, PAPER_PALETTE.parchment, 0.15), { facade: 'warm' }),
  );
  core.position.y = h * 0.5;
  core.castShadow = true;
  core.receiveShadow = true;
  addEdgeLines(core, mats, 38, PAPER_PALETTE.deepCrease, 0.28);
  group.add(core);

  const front = createArchFacade(
    {
      width: w + 0.04,
      height: h,
      thickness: 0.045,
      cols: opts.cols ?? 2,
      rows: opts.rows ?? 2,
      color: wallColor,
      hasPortal: true,
      pointed: false,
      facade: 'ivory',
    },
    mats,
  );
  front.position.set(0, 0, d * 0.5 + 0.045);
  group.add(front);

  // Folded gable roof overhang
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-w * 0.58, 0);
  roofShape.lineTo(0, h * 0.42);
  roofShape.lineTo(w * 0.58, 0);
  roofShape.lineTo(w * 0.5, -0.05);
  roofShape.lineTo(0, h * 0.34);
  roofShape.lineTo(-w * 0.5, -0.05);
  roofShape.closePath();

  const roofMesh = createCardstockMesh(roofShape, d + 0.2, roofColor, mats, {
    facade: 'pleat',
  });
  roofMesh.position.set(0, h - 0.02, 0);
  group.add(roofMesh);

  // Ivory gable fill triangle
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-w * 0.5, 0);
  gableShape.lineTo(0, h * 0.35);
  gableShape.lineTo(w * 0.5, 0);
  gableShape.closePath();
  const gable = createCardstockMesh(gableShape, d * 0.96, PAPER_PALETTE.ivoryBright, mats);
  gable.position.set(0, h - 0.01, 0);
  group.add(gable);

  return group;
}

/**
 * Lacy silhouetted branching filigree tree matching the iconic ivory backdrop trees
 * in `reference.jpeg`! Built from true extruded curving branches and scalloped cloud pads.
 */
export function createFiligreeTree(
  opts: { height?: number; color?: string; seed?: number; density?: number },
  mats: PaperMaterialLibrary,
): THREE.Group {
  const group = new THREE.Group();
  const h = opts.height ?? 4.2;
  const color = opts.color ?? PAPER_PALETTE.ivoryBright;
  const rng = mulberry32(opts.seed ?? 77);

  // Sweeping trunk silhouette
  const trunkShape = new THREE.Shape();
  const bw = h * 0.055;
  const sway = (rng() - 0.5) * h * 0.16;
  trunkShape.moveTo(-bw, 0);
  trunkShape.quadraticCurveTo(-bw * 0.6 + sway * 0.4, h * 0.35, -bw * 0.32 + sway, h * 0.72);
  trunkShape.lineTo(bw * 0.32 + sway, h * 0.72);
  trunkShape.quadraticCurveTo(bw * 0.7 + sway * 0.4, h * 0.35, bw, 0);
  trunkShape.closePath();
  const trunk = createCardstockMesh(trunkShape, 0.055, color, mats, { edgeLines: true });
  group.add(trunk);

  // Radiating graceful branches with lacy cloud foliage canopies
  const branches = opts.density ?? 4;
  for (let i = 0; i < branches; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const t = i / Math.max(1, branches - 1);
    const startY = h * (0.36 + t * 0.32);
    const reach = h * (0.28 + rng() * 0.18) * side;
    const endY = startY + h * (0.16 + rng() * 0.14);

    const bShape = new THREE.Shape();
    bShape.moveTo(sway * 0.5, startY - 0.04);
    bShape.quadraticCurveTo(reach * 0.45, startY + 0.08, reach, endY);
    bShape.lineTo(reach, endY + 0.06);
    bShape.quadraticCurveTo(reach * 0.42, startY + 0.18, sway * 0.5, startY + 0.08);
    bShape.closePath();
    const bMesh = createCardstockMesh(bShape, 0.048, color, mats, { edgeLines: false });
    group.add(bMesh);

    // Scalloped die-cut canopy pad
    const cRadius = h * (0.14 + rng() * 0.07);
    const canopy = new THREE.Shape();
    const lobes = 7;
    for (let j = 0; j <= lobes * 4; j++) {
      const a = (j / (lobes * 4)) * Math.PI * 2;
      const rad = cRadius * (0.76 + 0.24 * Math.abs(Math.sin(a * lobes * 0.5)));
      const px = Math.cos(a) * rad * 1.45;
      const py = Math.sin(a) * rad * 0.62;
      if (j === 0) canopy.moveTo(px, py);
      else canopy.lineTo(px, py);
    }
    canopy.closePath();
    const cMesh = createCardstockMesh(canopy, 0.045, color, mats, { edgeLines: true });
    cMesh.position.set(reach, endY + 0.08, (rng() - 0.5) * 0.09);
    group.add(cMesh);
  }

  // Crown canopy pad
  const crown = new THREE.Shape();
  const cr = h * 0.22;
  for (let j = 0; j <= 32; j++) {
    const a = (j / 32) * Math.PI * 2;
    const rad = cr * (0.78 + 0.22 * Math.abs(Math.sin(a * 4.5)));
    const px = Math.cos(a) * rad * 1.6;
    const py = Math.sin(a) * rad * 0.55;
    if (j === 0) crown.moveTo(px, py);
    else crown.lineTo(px, py);
  }
  const crownMesh = createCardstockMesh(crown, 0.048, color, mats, { edgeLines: true });
  crownMesh.position.set(sway, h * 0.85, 0.03);
  group.add(crownMesh);

  return group;
}

/**
 * Iconic slender scalloped pine/cypress silhouette in dusty powder-blue or ivory
 * echoing the blue background trees of `reference.jpeg`!
 */
export function createCypressCutout(
  opts: { height?: number; color?: string; width?: number },
  mats: PaperMaterialLibrary,
): THREE.Group {
  const group = new THREE.Group();
  const h = opts.height ?? 2.6;
  const w = opts.width ?? h * 0.46;
  const color = opts.color ?? PAPER_PALETTE.powderBlue;

  // True scalloped tiered pine/cypress boughs matching reference.jpeg blue silhouettes!
  const shape = new THREE.Shape();
  const tiers = 5;
  const baseStart = h * 0.14;
  const treeSpan = h * 0.84;
  shape.moveTo(-w * 0.08, 0);
  shape.lineTo(-w * 0.08, baseStart);

  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers;
    const t1 = (i + 1) / tiers;
    const yBottom = baseStart + t0 * treeSpan;
    const yTop = baseStart + t1 * treeSpan;
    const flare = w * (0.52 - t0 * 0.36);
    const pinch = w * (0.18 - t0 * 0.12);
    shape.lineTo(-flare, yBottom + 0.04);
    shape.quadraticCurveTo(-flare * 0.55, (yBottom + yTop) * 0.48, -Math.max(0.03, pinch), yTop - 0.04);
  }

  shape.lineTo(0, h);

  for (let i = tiers - 1; i >= 0; i--) {
    const t0 = i / tiers;
    const t1 = (i + 1) / tiers;
    const yBottom = baseStart + t0 * treeSpan;
    const yTop = baseStart + t1 * treeSpan;
    const flare = w * (0.52 - t0 * 0.36);
    const pinch = w * (0.18 - t0 * 0.12);
    shape.lineTo(Math.max(0.03, pinch), yTop - 0.04);
    shape.quadraticCurveTo(flare * 0.55, (yBottom + yTop) * 0.48, flare, yBottom + 0.04);
  }

  shape.lineTo(w * 0.08, baseStart);
  shape.lineTo(w * 0.08, 0);
  shape.closePath();

  const mesh = createCardstockMesh(shape, 0.048, color, mats, { edgeLines: true });
  group.add(mesh);
  return group;
}

/**
 * Multi-plane crossed cardstock blossom/foliage tree in warm coral-terracotta or olive-ivory
 * — mirrors the exquisite foreground coral trees in `reference.jpeg`!
 */
export function createCrossedFoliageTree(
  opts: { height?: number; foliageColor?: string; trunkColor?: string; seed?: number },
  mats: PaperMaterialLibrary,
): THREE.Group {
  const group = new THREE.Group();
  const h = opts.height ?? 2.3;
  const rng = mulberry32(opts.seed ?? 314);
  const fColor = opts.foliageColor ?? PAPER_PALETTE.terracottaLight;
  const tColor = opts.trunkColor ?? PAPER_PALETTE.umberEdge;

  // Slender crossed organic trunk cards
  const trunkShape = new THREE.Shape();
  trunkShape.moveTo(-0.075, 0);
  trunkShape.lineTo(-0.032, h * 0.52);
  trunkShape.lineTo(-0.26, h * 0.72);
  trunkShape.lineTo(-0.2, h * 0.76);
  trunkShape.lineTo(0, h * 0.58);
  trunkShape.lineTo(0.22, h * 0.74);
  trunkShape.lineTo(0.26, h * 0.69);
  trunkShape.lineTo(0.032, h * 0.52);
  trunkShape.lineTo(0.075, 0);
  trunkShape.closePath();

  const trunkA = createCardstockMesh(trunkShape, 0.036, tColor, mats, { edgeLines: false });
  const trunkB = trunkA.clone();
  trunkB.rotation.y = Math.PI * 0.5;
  group.add(trunkA, trunkB);

  // Soft lacy multi-layered scalloped foliage cloud clusters
  const clusterCount = 9;
  for (let i = 0; i < clusterCount; i++) {
    const rad = h * (0.14 + rng() * 0.08);
    const shape = new THREE.Shape();
    const lobes = 7;
    for (let j = 0; j <= 28; j++) {
      const a = (j / 28) * Math.PI * 2;
      const r = rad * (0.76 + 0.24 * Math.abs(Math.sin(a * lobes * 0.5 + i)));
      const x = Math.cos(a) * r * 1.25;
      const y = Math.sin(a) * r * 0.68;
      if (j === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const tint =
      i % 3 === 0
        ? fColor
        : i % 3 === 1
          ? mixHex(fColor, PAPER_PALETTE.ivoryBright, 0.42)
          : mixHex(fColor, PAPER_PALETTE.terracottaDeep, 0.18);
    const puff = createCardstockMesh(shape, 0.028, tint, mats, { edgeLines: false });
    const ang = (i / clusterCount) * Math.PI * 1.3;
    puff.position.set(
      (rng() - 0.5) * h * 0.36,
      h * (0.56 + (i / clusterCount) * 0.3),
      (rng() - 0.5) * h * 0.26,
    );
    puff.rotation.y = ang;
    group.add(puff);
  }

  group.add(createContactShadow(h * 0.38, mats));
  return group;
}

/**
 * Delicate scalloped paper balustrade railing running along terraces & courtyards.
 */
export function createBalustrade(
  length: number,
  height = 0.28,
  color: string = PAPER_PALETTE.ivoryBright,
  mats: PaperMaterialLibrary,
): THREE.Group {
  const group = new THREE.Group();
  const hl = length * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hl, 0);
  shape.lineTo(hl, 0);
  shape.lineTo(hl, height);
  shape.lineTo(-hl, height);
  shape.closePath();

  const archCount = Math.max(3, Math.floor(length * 3.8));
  const step = length / archCount;
  for (let i = 0; i < archCount; i++) {
    const cx = -hl + (i + 0.5) * step;
    addArchHole(shape, cx, 0.04, step * 0.58, height * 0.62, false);
  }

  const rail = createCardstockMesh(shape, 0.036, color, mats, { edgeLines: true });
  group.add(rail);

  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(length + 0.05, 0.035, 0.06),
    mats.paper(PAPER_PALETTE.ivoryBright),
  );
  cap.position.y = height + 0.015;
  group.add(cap);

  return group;
}

/**
 * Folded paper stepped terrace platform with subtle scored edge & ground contact depth.
 */
export function createTerracePlatform(
  width: number,
  depth: number,
  height: number,
  color: string = PAPER_PALETTE.cream,
  mats: PaperMaterialLibrary,
  radius = 0.4,
): THREE.Group {
  const group = new THREE.Group();
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const r = Math.min(radius, hw * 0.4, hd * 0.4);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 8,
  });
  geo.rotateX(-Math.PI / 2);

  const topMat = mats.paper(mixHex(color, PAPER_PALETTE.ivoryBright, 0.25));
  const sideMat = mats.paper(mixHex(color, PAPER_PALETTE.umberEdge, 0.28));
  const slab = new THREE.Mesh(geo, [topMat, sideMat]);
  slab.castShadow = true;
  slab.receiveShadow = true;
  addEdgeLines(slab, mats, 42, PAPER_PALETTE.deepCrease, 0.24);
  group.add(slab);

  return group;
}

/**
 * Folded paper staircase linking terrace elevations cleanly.
 */
export function createPaperStairs(
  steps: number,
  width: number,
  totalRise: number,
  totalRun: number,
  mats: PaperMaterialLibrary,
): THREE.Group {
  const group = new THREE.Group();
  const stepH = totalRise / steps;
  const stepD = totalRun / steps;

  for (let i = 0; i < steps; i++) {
    const h = (i + 1) * stepH;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, h, stepD),
      mats.paper(i % 2 === 0 ? '#F0E2C6' : '#E2D0AF'),
    );
    mesh.position.set(0, h * 0.5, totalRun * 0.5 - (i + 0.5) * stepD);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    addEdgeLines(mesh, mats, 40, PAPER_PALETTE.deepCrease, 0.34);
    group.add(mesh);

    // Crisp dark riser shadow strip so every stair tread pops sharply like laser-cut art!
    const riser = new THREE.Mesh(
      new THREE.PlaneGeometry(width * 0.98, stepH * 0.88),
      new THREE.MeshBasicMaterial({ color: '#3E2A19', transparent: true, opacity: 0.42 }),
    );
    riser.position.set(0, h - stepH * 0.5, totalRun * 0.5 - i * stepD + 0.004);
    group.add(riser);
  }

  // Side cheek walls
  for (const side of [-1, 1]) {
    const cheek = new THREE.Shape();
    cheek.moveTo(0, 0);
    cheek.lineTo(totalRun, 0);
    cheek.lineTo(totalRun, totalRise + 0.14);
    cheek.lineTo(0, 0.14);
    cheek.closePath();
    const cm = createCardstockMesh(cheek, 0.045, PAPER_PALETTE.ivoryBright, mats);
    cm.rotation.y = Math.PI / 2;
    cm.position.set(side * (width * 0.5 + 0.025), 0, totalRun * 0.5);
    group.add(cm);
  }

  return group;
}

/**
 * Die-cut scalloped apron fence curving around the circular diorama rim (matching `reference.jpeg`).
 */
export function createScallopedRimFence(
  radius: number,
  height: number,
  mats: PaperMaterialLibrary,
): THREE.Group {
  const group = new THREE.Group();
  const arcSpan = Math.PI * 1.24;
  const startTheta = -arcSpan * 0.5;
  const cyl = new THREE.CylinderGeometry(radius, radius * 1.01, height * 1.04, 72, 1, true, startTheta, arcSpan);
  const mat = new THREE.MeshStandardMaterial({
    map: mats.bundle.laceFenceCutout,
    color: new THREE.Color('#F5E8CE'),
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.92,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(cyl, mat);
  mesh.position.y = height * 0.46;
  group.add(mesh);
  return group;
}
