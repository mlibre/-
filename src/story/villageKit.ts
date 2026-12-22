import * as THREE from 'three';
import {
  PaperMaterialLibrary,
  addEdgeLines,
  createArchFacade,
  createBalustrade,
  createCardstockMesh,
  createContactShadow,
  createPaperStairs,
  createTerracePlatform,
} from '../papercraft/geometry.ts';
import { mixHex, mulberry32, PAPER_PALETTE } from '../papercraft/utils.ts';

/**
 * Museum-photographed miniature laser-cut papercraft architectural & botanical kit.
 * Features alpha-cutout pierced lace foliage, multi-tone blossom sprigs, feathery pines,
 * richly ornamented layered facades, warm amber lantern slits, and baked directional shadows.
 * STRICT FIDELITY: twin vertical lancet window bars only (zero cross shapes!).
 */

function tileMat(mats: PaperMaterialLibrary, colorHex: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    map: mats.bundle.terracottaTile,
    bumpMap: mats.bundle.paperBump,
    bumpScale: 0.028,
    roughness: 0.88,
    metalness: 0,
  });
}

function stoneMat(mats: PaperMaterialLibrary, colorHex = '#EDE1CC'): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    map: mats.bundle.stoneMasonry,
    bumpMap: mats.bundle.paperBump,
    bumpScale: 0.03,
    roughness: 0.94,
    metalness: 0,
  });
}

function lanternGlowMat(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color('#FFE6AE'),
    emissive: new THREE.Color('#FFB85C'),
    emissiveIntensity: 0.95,
    roughness: 0.5,
  });
}

/**
 * Consistent angled espresso shadow decal cast rightward/rearward across the paper floor
 * away from the blazing upper-left studio key light (works on both CPU & GPU WebGL!).
 */
export function createCastShadowDecal(
  mats: PaperMaterialLibrary,
  length: number,
  width: number,
  opacity = 0.65,
): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(length, width),
    new THREE.MeshBasicMaterial({
      map: mats.bundle.castShadow,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = -0.34;
  m.position.set(length * 0.34, 0.015, -length * 0.14);
  return m;
}

/**
 * Miniature glowing paper street lantern on slender dark umber post.
 */
export function createStreetLantern(mats: PaperMaterialLibrary, height = 0.72): THREE.Group {
  const g = new THREE.Group();
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.028, height, 6),
    mats.paper(PAPER_PALETTE.umberEdge),
  );
  post.position.y = height * 0.5;
  g.add(post);

  const housing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.04, 0.12, 6),
    lanternGlowMat(),
  );
  housing.position.y = height + 0.04;
  g.add(housing);

  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(0.088, 0.075, 6),
    mats.paper(PAPER_PALETTE.deepCrease),
  );
  cap.position.y = height + 0.12;
  g.add(cap);

  g.add(createContactShadow(0.14, mats, 0.65));
  return g;
}

/**
 * Delicate terracotta planter box holding layered coral blossom sprig.
 */
export function createTerracottaPlanter(mats: PaperMaterialLibrary, seed = 17): THREE.Group {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.11, 0.18, 8),
    mats.paper('#B55A3D'),
  );
  pot.position.y = 0.09;
  addEdgeLines(pot, mats, 38, PAPER_PALETTE.deepCrease, 0.36);
  g.add(pot);

  const sprigMat = new THREE.MeshStandardMaterial({
    map: mats.bundle.blossomSprigCutout,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });
  for (let i = 0; i < 2; i++) {
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.36), sprigMat);
    card.position.y = 0.28;
    card.rotation.y = (i * Math.PI) / 2 + (seed % 7) * 0.2;
    g.add(card);
  }
  g.add(createContactShadow(0.2, mats, 0.65));
  return g;
}

/**
 * Iconic double-skirted spire tower with glowing warm terracotta gallery slits,
 * projecting miniature corbel brackets, pleated ivory skirt, and needle finial!
 */
export function createPagodaSpireTower(
  mats: PaperMaterialLibrary,
  opts: { height?: number; width?: number; roofColor?: string; accentRed?: boolean } = {},
): THREE.Group {
  const g = new THREE.Group();
  const h = opts.height ?? 4.8;
  const w = opts.width ?? 1.1;

  // Stepped stone foundation plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.16, 0.22, w + 0.08),
    stoneMat(mats, '#D8CAB2'),
  );
  plinth.position.y = 0.11;
  g.add(plinth);

  // Lower stone-scored shaft
  const baseH = h * 0.34;
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(w, baseH, w * 0.92),
    mats.paper(PAPER_PALETTE.cream, { facade: 'warm' }),
  );
  base.position.y = 0.22 + baseH * 0.5;
  base.castShadow = true;
  base.receiveShadow = true;
  addEdgeLines(base, mats, 38, PAPER_PALETTE.deepCrease, 0.4);
  g.add(base);

  // Corner vertical pilasters giving true sculptural relief
  for (const sx of [-1, 1]) {
    const pil = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, baseH + 0.02, w * 0.96),
      mats.paper(PAPER_PALETTE.ivoryBright),
    );
    pil.position.set(sx * (w * 0.48), 0.22 + baseH * 0.5, 0);
    g.add(pil);
  }

  const lowerWall = createArchFacade(
    { width: w * 0.92, height: baseH * 0.88, thickness: 0.04, cols: 2, rows: 1, color: PAPER_PALETTE.ivory, pointed: true },
    mats,
  );
  lowerWall.position.set(0, 0.26, w * 0.46 + 0.036);
  g.add(lowerWall);

  // Recessed warm amber-lit terracotta lantern gallery ring
  let y = 0.22 + baseH;
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(w * 0.44, w * 0.48, h * 0.085, 12),
    opts.accentRed !== false ? lanternGlowMat() : mats.paper(PAPER_PALETTE.terracottaDeep),
  );
  drum.position.y = y + h * 0.042;
  g.add(drum);

  // Ribbed dark mullions ringing the glowing drum
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, h * 0.09, 0.06),
      mats.paper(opts.accentRed !== false ? PAPER_PALETTE.terracottaDeep : PAPER_PALETTE.ivoryBright),
    );
    rib.position.set(Math.cos(a) * w * 0.46, y + h * 0.042, Math.sin(a) * w * 0.46);
    rib.rotation.y = -a + Math.PI / 2;
    g.add(rib);
  }

  // First flared scalloped ivory eave skirt (closed cone seated flush!)
  const skirt1 = new THREE.Mesh(
    new THREE.ConeGeometry(w * 0.9, h * 0.13, 14, 1, false),
    mats.paper(PAPER_PALETTE.ivoryBright, { facade: 'pleat' }),
  );
  skirt1.position.y = y + h * 0.1;
  skirt1.rotation.y = Math.PI / 14;
  skirt1.castShadow = true;
  addEdgeLines(skirt1, mats, 26, PAPER_PALETTE.deepCrease, 0.36);
  g.add(skirt1);

  // Solid collar bridging skirt1 seamlessly to upper belfry
  const collar1 = new THREE.Mesh(
    new THREE.CylinderGeometry(w * 0.42, w * 0.56, h * 0.085, 12),
    mats.paper(PAPER_PALETTE.cream, { facade: 'warm' }),
  );
  collar1.position.y = y + h * 0.14;
  g.add(collar1);
  y += h * 0.15;

  // Upper slender belfry shaft with recessed twin lancet arches
  const upperH = h * 0.2;
  const upperW = w * 0.68;
  const upper = new THREE.Mesh(
    new THREE.BoxGeometry(upperW, upperH, upperW * 0.94),
    mats.paper(PAPER_PALETTE.ivoryBright, { facade: 'ivory' }),
  );
  upper.position.y = y + upperH * 0.5;
  upper.castShadow = true;
  upper.receiveShadow = true;
  addEdgeLines(upper, mats, 38, PAPER_PALETTE.deepCrease, 0.36);
  g.add(upper);

  const upperWall = createArchFacade(
    { width: upperW * 0.94, height: upperH * 0.86, thickness: 0.032, cols: 2, rows: 1, color: PAPER_PALETTE.ivoryBright },
    mats,
  );
  upperWall.position.set(0, y + upperH * 0.07, upperW * 0.47 + 0.03);
  g.add(upperWall);
  y += upperH;

  // Overhanging upper collar eave
  const skirt2 = new THREE.Mesh(
    new THREE.ConeGeometry(upperW * 1.06, h * 0.095, 14, 1, false),
    mats.paper(PAPER_PALETTE.ivoryBright, { facade: 'pleat' }),
  );
  skirt2.position.y = y + h * 0.035;
  skirt2.rotation.y = Math.PI / 14;
  addEdgeLines(skirt2, mats, 26, PAPER_PALETTE.deepCrease, 0.34);
  g.add(skirt2);
  y += h * 0.05;

  // Tall pleated / terracotta-shingled spire!
  const spireH = h * 0.29;
  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(upperW * 0.72, spireH, 10),
    opts.roofColor ? tileMat(mats, opts.roofColor) : mats.paper(PAPER_PALETTE.ivoryBright, { facade: 'pleat' }),
  );
  spire.position.y = y + spireH * 0.5;
  spire.rotation.y = Math.PI / 10;
  spire.castShadow = true;
  addEdgeLines(spire, mats, 24, PAPER_PALETTE.deepCrease, 0.38);
  g.add(spire);

  // Delicate brass needle finial with tiny bead
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), mats.paper(PAPER_PALETTE.goldRibbon));
  bead.position.y = y + spireH + 0.03;
  const finial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.032, 0.36, 6),
    mats.paper(PAPER_PALETTE.goldRibbon),
  );
  finial.position.y = y + spireH + 0.19;
  g.add(bead, finial);

  g.add(createContactShadow(w * 0.85, mats, 0.78));
  g.add(createCastShadowDecal(mats, w * 2.2, w * 0.95, 0.52));
  return g;
}

/**
 * Centerpiece glowing sanctuary dome pavilion with two-story punched colonnade,
 * warm glowing terracotta/amber drum slits ringed by 16 ivory ribs, side apses,
 * and crisp pleated museum paper dome!
 */
export function createRibbedSanctuaryDome(
  mats: PaperMaterialLibrary,
  opts: { width?: number; height?: number; depth?: number; domeTint?: string } = {},
): THREE.Group {
  const g = new THREE.Group();
  const w = opts.width ?? 2.85;
  const h = opts.height ?? 2.25;
  const d = opts.depth ?? 1.8;

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.52, 0.24, d + 0.52),
    stoneMat(mats, '#E2D2B6'),
  );
  plinth.position.y = 0.12;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  const core = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    mats.paper(PAPER_PALETTE.parchment, { facade: 'warm' }),
  );
  core.position.y = 0.24 + h * 0.5;
  core.castShadow = true;
  core.receiveShadow = true;
  addEdgeLines(core, mats, 38, PAPER_PALETTE.deepCrease, 0.38);
  g.add(core);

  // Horizontal stringcourse molding dividing stories
  const belt = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.14, 0.08, d + 0.14),
    mats.paper(PAPER_PALETTE.ivoryBright),
  );
  belt.position.y = 0.24 + h * 0.5;
  addEdgeLines(belt, mats, 38, PAPER_PALETTE.deepCrease, 0.34);
  g.add(belt);

  // Corner pilasters for crisp sculptural depth
  for (const sx of [-1, 1]) {
    const pil = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, h + 0.04, d + 0.08),
      mats.paper(PAPER_PALETTE.ivoryBright),
    );
    pil.position.set(sx * (w * 0.49), 0.24 + h * 0.5, 0);
    g.add(pil);
  }

  // Deep two-story punched colonnade facade
  const front = createArchFacade(
    { width: w + 0.04, height: h, thickness: 0.075, cols: 4, rows: 2, color: PAPER_PALETTE.ivoryBright, hasPortal: true, parapet: true },
    mats,
  );
  front.position.set(0, 0.24, d * 0.5 + 0.055);
  g.add(front);

  // Upper octagonal clerestory gallery with glowing warm terracotta recessed slits!
  const galleryY = 0.24 + h;
  const drumR = Math.min(w, d) * 0.56;
  const innerDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(drumR * 0.88, drumR * 0.92, 0.54, 16),
    mats.paper('#A6402A', { emissive: '#D86A3A', emissiveIntensity: 0.42 }),
  );
  innerDrum.position.y = galleryY + 0.27;
  g.add(innerDrum);

  // 16 delicate crisp ivory ribs framing the glowing terracotta slits
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.56, 0.065),
      mats.paper(PAPER_PALETTE.ivoryBright),
    );
    rib.position.set(Math.cos(a) * drumR * 0.94, galleryY + 0.28, Math.sin(a) * drumR * 0.94);
    rib.rotation.y = -a + Math.PI / 2;
    g.add(rib);
  }

  // Wide flared pleated ivory eave skirt
  const eave = new THREE.Mesh(
    new THREE.ConeGeometry(drumR * 1.28, 0.22, 18, 1, false),
    mats.paper(PAPER_PALETTE.ivoryBright, { facade: 'pleat' }),
  );
  eave.position.y = galleryY + 0.57;
  eave.castShadow = true;
  addEdgeLines(eave, mats, 26, PAPER_PALETTE.deepCrease, 0.34);
  g.add(eave);

  // Crisp luminous ribbed paper dome
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(drumR * 1.04, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
    mats.paper(opts.domeTint ?? PAPER_PALETTE.ivoryBright, { facade: 'pleat' }),
  );
  dome.position.y = galleryY + 0.61;
  dome.castShadow = true;
  addEdgeLines(dome, mats, 24, PAPER_PALETTE.deepCrease, 0.3);
  g.add(dome);

  // Crown lantern + slender gold needle finial
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(drumR * 0.14, drumR * 0.19, 0.3, 8),
    mats.paper(PAPER_PALETTE.ivoryBright),
  );
  lantern.position.y = galleryY + 0.62 + drumR * 0.98;
  const finial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.032, 0.32, 6),
    mats.paper(PAPER_PALETTE.goldRibbon),
  );
  finial.position.y = galleryY + 0.88 + drumR * 0.98;
  g.add(lantern, finial);

  g.add(createContactShadow(w * 0.68, mats, 0.8));
  g.add(createCastShadowDecal(mats, w * 1.75, d * 1.15, 0.56));
  return g;
}

/**
 * Richly ornamented asymmetric townhouse featuring stone plinth, corner pilasters,
 * belt molding, optional spindled balcony, scalloped barrel-shingled pitched roof,
 * projecting side dormer window, dark eave shadow strip, and chimney pot!
 */
export function createClusteredHouse(
  mats: PaperMaterialLibrary,
  opts: {
    width?: number;
    height?: number;
    depth?: number;
    roofColor?: string;
    wallColor?: string;
    withBalcony?: boolean;
    withDormer?: boolean;
    cols?: number;
    rows?: number;
    seed?: number;
  } = {},
): THREE.Group {
  const g = new THREE.Group();
  const w = opts.width ?? 1.65;
  const h = opts.height ?? 1.9;
  const d = opts.depth ?? 1.18;
  const wallColor = opts.wallColor ?? PAPER_PALETTE.ivory;
  const roofHex = opts.roofColor ?? PAPER_PALETTE.terracotta;

  // Stepped stone plinth foundation
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.16, 0.2, d + 0.16),
    stoneMat(mats, '#D8C9B0'),
  );
  plinth.position.y = 0.1;
  plinth.receiveShadow = true;
  addEdgeLines(plinth, mats, 38, PAPER_PALETTE.deepCrease, 0.36);
  g.add(plinth);

  const core = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    mats.paper(mixHex(wallColor, PAPER_PALETTE.cardShade, 0.2), { facade: 'warm' }),
  );
  core.position.y = 0.2 + h * 0.5;
  core.castShadow = true;
  core.receiveShadow = true;
  addEdgeLines(core, mats, 38, PAPER_PALETTE.deepCrease, 0.38);
  g.add(core);

  // Corner pilasters framing facade like real miniature paper trim
  for (const sx of [-1, 1]) {
    const pil = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, h + 0.02, d + 0.06),
      mats.paper(PAPER_PALETTE.ivoryBright),
    );
    pil.position.set(sx * (w * 0.48), 0.2 + h * 0.5, 0);
    g.add(pil);
  }

  // Horizontal stringcourse belt trim
  const belt = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.12, 0.06, d + 0.1),
    mats.paper(PAPER_PALETTE.ivoryBright),
  );
  belt.position.y = 0.2 + h * 0.51;
  addEdgeLines(belt, mats, 40, PAPER_PALETTE.deepCrease, 0.32);
  g.add(belt);

  // Punched front facade wall
  const front = createArchFacade(
    {
      width: w + 0.04,
      height: h,
      thickness: 0.055,
      cols: opts.cols ?? 3,
      rows: opts.rows ?? 2,
      color: wallColor,
      hasPortal: true,
      pointed: false,
    },
    mats,
  );
  front.position.set(0, 0.2, d * 0.5 + 0.048);
  g.add(front);

  // Warm tiny glowing lantern hint inside lower ground portal & subtle upper twilight window glow
  const doorwayGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.16, h * 0.18),
    lanternGlowMat(),
  );
  doorwayGlow.position.set(0, 0.2 + h * 0.16, d * 0.5 + 0.036);
  g.add(doorwayGlow);

  const upperGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.14, h * 0.14),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#FFDDA2'),
      emissive: new THREE.Color('#E89A48'),
      emissiveIntensity: 0.72,
      roughness: 0.65,
    }),
  );
  upperGlow.position.set((opts.cols ?? 3) % 2 === 0 ? -w * 0.2 : w * 0.22, 0.2 + h * 0.64, d * 0.5 + 0.034);
  g.add(upperGlow);

  // Optional protruding balcony with crisp spindled paper railing & corbel brackets
  if (opts.withBalcony) {
    const bw = w * 0.74;
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(bw, 0.065, 0.38),
      mats.paper(PAPER_PALETTE.ivoryBright),
    );
    floor.position.set(0, 0.2 + h * 0.52, d * 0.5 + 0.22);
    floor.castShadow = true;
    addEdgeLines(floor, mats, 38, PAPER_PALETTE.deepCrease, 0.34);
    g.add(floor);

    for (const bx of [-bw * 0.36, 0, bw * 0.36]) {
      const corbel = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.12, 0.24),
        mats.paper(PAPER_PALETTE.umberEdge),
      );
      corbel.position.set(bx, 0.12 + h * 0.52, d * 0.5 + 0.18);
      g.add(corbel);
    }

    const rail = createBalustrade(bw, 0.24, PAPER_PALETTE.ivoryBright, mats);
    rail.position.set(0, 0.23 + h * 0.52, d * 0.5 + 0.38);
    g.add(rail);
  }

  // Deep overhanging scalloped terracotta barrel-shingle pitched roof
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-w * 0.62, 0);
  roofShape.lineTo(0, h * 0.46);
  roofShape.lineTo(w * 0.62, 0);
  roofShape.lineTo(w * 0.52, -0.07);
  roofShape.lineTo(0, h * 0.35);
  roofShape.lineTo(-w * 0.52, -0.07);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: d + 0.34, bevelEnabled: false });
  roofGeo.translate(0, 0, -(d + 0.34) * 0.5);
  const roofMesh = new THREE.Mesh(roofGeo, [
    roofHex === PAPER_PALETTE.ivoryBright
      ? mats.paper(PAPER_PALETTE.ivoryBright, { facade: 'pleat' })
      : tileMat(mats, roofHex),
    mats.paper(PAPER_PALETTE.ivoryBright),
  ]);
  roofMesh.position.set(0, 0.2 + h - 0.02, 0);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  addEdgeLines(roofMesh, mats, 30, PAPER_PALETTE.deepCrease, 0.38);
  g.add(roofMesh);

  // Dark horizontal eave shadow strip tucked right beneath roof overhang
  const eaveShadow = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.08, 0.09, d + 0.08),
    new THREE.MeshBasicMaterial({ color: '#24160B', transparent: true, opacity: 0.42 }),
  );
  eaveShadow.position.set(0, 0.17 + h - 0.04, 0.01);
  g.add(eaveShadow);

  // Crisp ivory gable triangle with framed arched attic lancet window (no flat blank wall!)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-w * 0.5, 0);
  gableShape.lineTo(0, h * 0.37);
  gableShape.lineTo(w * 0.5, 0);
  gableShape.closePath();
  const gable = createCardstockMesh(gableShape, d * 0.96, PAPER_PALETTE.ivoryBright, mats);
  gable.position.set(0, 0.2 + h - 0.01, 0);
  g.add(gable);

  // Framed arched attic window (sill + dark void + vertical lancet bar)
  const atticRim = new THREE.Mesh(
    new THREE.RingGeometry(w * 0.078, w * 0.105, 12),
    mats.paper(PAPER_PALETTE.ivoryBright),
  );
  atticRim.position.set(0, 0.2 + h + h * 0.14, d * 0.49);
  const attic = new THREE.Mesh(
    new THREE.CircleGeometry(w * 0.08, 12),
    mats.windowVoidMat,
  );
  attic.position.set(0, 0.2 + h + h * 0.14, d * 0.486);
  const atticBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, w * 0.16, 0.015),
    mats.paper(PAPER_PALETTE.ivoryBright),
  );
  atticBar.position.set(0, 0.2 + h + h * 0.14, d * 0.493);
  g.add(attic, atticRim, atticBar);

  // Optional side roof dormer window jutting out from pitched slope
  if (opts.withDormer !== false) {
    const dBox = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.26, h * 0.2, d * 0.34),
      mats.paper(PAPER_PALETTE.ivoryBright),
    );
    dBox.position.set(w * 0.26, 0.2 + h + h * 0.16, d * 0.12);
    const dCap = new THREE.Mesh(
      new THREE.ConeGeometry(w * 0.2, h * 0.14, 4),
      roofHex === PAPER_PALETTE.ivoryBright ? mats.paper(PAPER_PALETTE.ivoryBright) : tileMat(mats, roofHex),
    );
    dCap.rotation.y = Math.PI / 4;
    dCap.position.set(w * 0.26, 0.2 + h + h * 0.32, d * 0.12);
    g.add(dBox, dCap);
  }

  // Stepped chimney stack with terracotta clay pot
  const chim = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.5, 0.2),
    mats.paper(PAPER_PALETTE.ivoryBright),
  );
  chim.position.set(-w * 0.24, 0.2 + h + h * 0.32, -d * 0.16);
  chim.castShadow = true;
  addEdgeLines(chim, mats, 40, PAPER_PALETTE.deepCrease, 0.34);
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.045, 0.14, 6),
    mats.paper('#A84F36'),
  );
  pot.position.set(-w * 0.24, 0.2 + h + h * 0.32 + 0.3, -d * 0.16);
  g.add(chim, pot);

  g.add(createContactShadow(w * 0.72, mats, 0.78));
  g.add(createCastShadowDecal(mats, w * 1.65, d * 1.05, 0.54));
  return g;
}

/**
 * Iconic foreground centerpiece modeled directly on `reference.jpeg`!!
 * Stone-masonry arch tunnel gatehouse with radiating arch voussoir wedge ring,
 * warm flanking portal lanterns, parapet balustrade, and twin diagonal stairs!
 */
export function createTunnelGatehouse(mats: PaperMaterialLibrary, width = 3.2, height = 1.45): THREE.Group {
  const g = new THREE.Group();

  // Rear stone-masonry retaining ramp wall
  const rearWall = new THREE.Mesh(
    new THREE.BoxGeometry(width + 1.65, height * 0.96, 0.72),
    stoneMat(mats, '#D4C3A7'),
  );
  rearWall.position.set(0, height * 0.48, -0.45);
  rearWall.receiveShadow = true;
  rearWall.castShadow = true;
  addEdgeLines(rearWall, mats, 38, PAPER_PALETTE.deepCrease, 0.38);
  g.add(rearWall);

  // Front arch tunnel gate facade
  const wallShape = new THREE.Shape();
  const hw = width * 0.5;
  wallShape.moveTo(-hw, 0);
  wallShape.lineTo(hw, 0);
  wallShape.lineTo(hw, height);
  wallShape.lineTo(-hw, height);
  wallShape.closePath();

  const tunnel = new THREE.Path();
  const aw = width * 0.26;
  tunnel.moveTo(-aw, 0.02);
  tunnel.lineTo(-aw, height * 0.44);
  tunnel.absarc(0, height * 0.44, aw, Math.PI, 0, true);
  tunnel.lineTo(aw, 0.02);
  tunnel.closePath();
  wallShape.holes.push(tunnel);

  const front = createCardstockMesh(wallShape, 0.2, PAPER_PALETTE.ivoryBright, mats, { facade: 'ivory' });
  front.position.set(0, 0, 0.08);
  g.add(front);

  // Flush stone arch voussoir wedge ring hugging the tunnel curve tightly!
  const vCount = 11;
  for (let i = 0; i < vCount; i++) {
    const a = Math.PI * (0.04 + (i / (vCount - 1)) * 0.92);
    const vx = Math.cos(a) * (aw + 0.055);
    const vy = height * 0.44 + Math.sin(a) * (aw + 0.055);
    const stone = new THREE.Mesh(
      new THREE.BoxGeometry(aw * 0.28, 0.11, 0.055),
      mats.paper(i === 5 ? '#BE6446' : i % 2 === 0 ? '#E3D3B5' : '#CEBA9B'),
    );
    stone.position.set(vx, vy, 0.185);
    stone.rotation.z = a - Math.PI / 2;
    addEdgeLines(stone, mats, 40, PAPER_PALETTE.deepCrease, 0.3);
    g.add(stone);
  }

  // Deep recessed carved twin wooden arched doors with vertical paneled seams & soft amber interior glow slit!
  const voidBack = new THREE.Mesh(
    new THREE.PlaneGeometry(aw * 2.15, height * 0.86),
    mats.windowVoidMat,
  );
  voidBack.position.set(0, height * 0.43, -0.02);
  g.add(voidBack);

  for (const side of [-1, 1]) {
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(aw * 0.84, height * 0.62, 0.04),
      mats.paper(side === -1 ? '#6A472D' : '#583A24'),
    );
    door.position.set(side * (aw * 0.46), height * 0.31, 0.015);
    addEdgeLines(door, mats, 38, '#2C1B0F', 0.45);
    g.add(door);

    // Subtle vertical panel groove strip
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(aw * 0.44, height * 0.42, 0.018),
      mats.paper('#4A301D'),
    );
    panel.position.set(side * (aw * 0.46), height * 0.28, 0.038);
    g.add(panel);
  }

  // Warm golden light peeking softly between the recessed twin doors
  const doorSlit = new THREE.Mesh(
    new THREE.PlaneGeometry(0.055, height * 0.58),
    lanternGlowMat(),
  );
  doorSlit.position.set(0, height * 0.3, 0.042);
  g.add(doorSlit);

  // Clean threshold stone step anchoring the doorway to y = 0
  const threshold = new THREE.Mesh(
    new THREE.BoxGeometry(aw * 2.18, 0.06, 0.26),
    stoneMat(mats, '#D8C7AB'),
  );
  threshold.position.set(0, 0.03, 0.14);
  g.add(threshold);

  // Delicate suspended hanging paper lantern hung by slender cord from keystone!
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6),
    mats.paper(PAPER_PALETTE.deepCrease),
  );
  cord.position.set(0, height * 0.44 + aw - 0.11, 0.08);
  const innerLamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.036, 0.1, 6),
    lanternGlowMat(),
  );
  innerLamp.position.set(0, height * 0.44 + aw - 0.25, 0.08);
  const lampCap = new THREE.Mesh(
    new THREE.ConeGeometry(0.072, 0.055, 6),
    mats.paper(PAPER_PALETTE.deepCrease),
  );
  lampCap.position.set(0, height * 0.44 + aw - 0.19, 0.08);
  g.add(cord, innerLamp, lampCap);

  // Flanking miniature stone gate buttresses & warm glowing lanterns!
  for (const side of [-1, 1]) {
    const buttress = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, height * 1.02, 0.34),
      stoneMat(mats, '#C9B89B'),
    );
    buttress.position.set(side * (hw - 0.1), height * 0.51, 0.08);
    addEdgeLines(buttress, mats, 38, PAPER_PALETTE.deepCrease, 0.36);
    g.add(buttress);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.13, 0.085), lanternGlowMat());
    lamp.position.set(side * (aw + 0.24), height * 0.56, 0.22);
    g.add(lamp);
  }

  // Top scalloped spindled parapet rail crowning the gatehouse
  const rail = createBalustrade(width, 0.32, PAPER_PALETTE.ivoryBright, mats);
  rail.position.set(0, height, 0.08);
  g.add(rail);

  // Twin flanking diagonal paper staircases!
  for (const side of [-1, 1]) {
    const stairs = createPaperStairs(7, 0.72, height * 0.94, 1.38, mats);
    stairs.position.set(side * (hw + 0.36), 0, 0.08);
    g.add(stairs);
  }

  g.add(createContactShadow(width * 0.8, mats, 0.58));
  g.add(createCastShadowDecal(mats, width * 1.35, 1.55, 0.45));
  return g;
}

/**
 * True laser-cut pierced lacy botanical canopy tree!
 * Uses crisp alpha-cutout 512px filigree branch-and-leaf cards arranged in gentle
 * curved multi-depth layers so black studio sky peeks delicately through every twig!
 */
export function createLacyFiligreeTree(
  mats: PaperMaterialLibrary,
  opts: { height?: number; color?: string; seed?: number; withLeaves?: boolean } = {},
): THREE.Group {
  const g = new THREE.Group();
  const h = opts.height ?? 4.8;
  const w = h * (opts.withLeaves === false ? 0.72 : 0.98);
  const tint = opts.color ?? '#FFF6E2';
  const tex = opts.withLeaves === false ? mats.bundle.bareTwigCutout : mats.bundle.lacyCanopyCutout;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    color: new THREE.Color(tint),
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    roughness: 0.92,
    metalness: 0,
  });

  const backMat = new THREE.MeshStandardMaterial({
    map: tex,
    color: new THREE.Color(mixHex(tint, '#4B3A2A', 0.36)),
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    roughness: 0.94,
    metalness: 0,
  });

  // Main flat die-cut silhouette card
  const main = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  main.position.y = h * 0.5;
  main.castShadow = true;
  g.add(main);

  // Secondary darker subtly rotated/offset card for rich 3D laser-cut atmospheric depth!
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, h * 0.94), backMat);
  back.position.set((opts.seed ?? 1) % 2 === 0 ? 0.16 : -0.16, h * 0.45, -0.22);
  back.rotation.y = 0.26;
  g.add(back);

  if (opts.withLeaves !== false) {
    const cross = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.78, h * 0.85), backMat);
    cross.position.y = h * 0.44;
    cross.rotation.y = Math.PI * 0.42;
    g.add(cross);
  }

  g.add(createCastShadowDecal(mats, h * 0.58, h * 0.34, 0.36));
  return g;
}

/**
 * Lush miniature cherry-blossom / apricot tree built from sculpted dark branching trunk
 * crowned with 8 layered multi-angle alpha-cutout 5-petal blossom sprig planes!
 */
export function createBlossomTree(
  mats: PaperMaterialLibrary,
  opts: { height?: number; color?: string; seed?: number } = {},
): THREE.Group {
  const g = new THREE.Group();
  const h = opts.height ?? 2.4;
  const rng = mulberry32(opts.seed ?? 318);
  const tint = opts.color ?? '#FFF2EB';

  // Sculpted organic dark espresso-umber branching trunk
  const trunk = new THREE.Shape();
  trunk.moveTo(-0.085, 0);
  trunk.quadraticCurveTo(-0.05, h * 0.3, -0.02, h * 0.52);
  trunk.lineTo(-0.36, h * 0.72);
  trunk.lineTo(-0.28, h * 0.77);
  trunk.lineTo(0, h * 0.58);
  trunk.lineTo(0.28, h * 0.77);
  trunk.lineTo(0.36, h * 0.72);
  trunk.lineTo(0.05, h * 0.52);
  trunk.quadraticCurveTo(0.07, h * 0.3, 0.095, 0);
  trunk.closePath();

  const t1 = createCardstockMesh(trunk, 0.042, PAPER_PALETTE.umberEdge, mats, { edgeLines: false });
  const t2 = t1.clone();
  t2.rotation.y = Math.PI * 0.5;
  g.add(t1, t2);

  const sprigMat = new THREE.MeshStandardMaterial({
    map: mats.bundle.blossomSprigCutout,
    color: new THREE.Color(mixHex('#FFFFFF', tint, 0.35)),
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0,
  });

  // Layered lush crown of 7 blossom sprig cards radiating around branches
  const offsets: Array<[number, number, number, number]> = [
    [0, h * 0.76, 0, h * 0.62],
    [-h * 0.16, h * 0.68, h * 0.08, h * 0.48],
    [h * 0.16, h * 0.66, -h * 0.06, h * 0.46],
    [0, h * 0.86, 0.08, h * 0.44],
    [-h * 0.08, h * 0.62, -h * 0.14, h * 0.42],
    [h * 0.1, h * 0.62, h * 0.14, h * 0.42],
    [0, h * 0.72, 0, h * 0.52],
  ];
  offsets.forEach(([ox, oy, oz, sz], i) => {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz * 0.88), sprigMat);
    plane.position.set(ox, oy, oz);
    plane.rotation.set((rng() - 0.5) * 0.42, (i / offsets.length) * Math.PI + rng() * 0.5, (rng() - 0.5) * 0.35);
    plane.castShadow = true;
    g.add(plane);
  });

  g.add(createContactShadow(h * 0.42, mats, 0.76));
  g.add(createCastShadowDecal(mats, h * 0.75, h * 0.42, 0.44));
  return g;
}

/**
 * Feathery multi-tier spruce/cypress silhouette using crisp alpha-cutout `pineBoughCutout`
 * across crossed planes tinted dusty powder-blue, pale cream, or sage!
 */
export function createLayeredPine(
  mats: PaperMaterialLibrary,
  opts: { height?: number; color?: string; width?: number } = {},
): THREE.Group {
  const g = new THREE.Group();
  const h = opts.height ?? 2.8;
  const w = opts.width ?? h * 0.58;
  const color = opts.color ?? PAPER_PALETTE.powderBlue;

  const mat = new THREE.MeshStandardMaterial({
    map: mats.bundle.pineBoughCutout,
    color: new THREE.Color(color),
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.92,
    metalness: 0,
  });

  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  p1.position.y = h * 0.5;
  p1.castShadow = true;
  const p2 = p1.clone();
  p2.rotation.y = Math.PI * 0.38;
  g.add(p1, p2);

  g.add(createCastShadowDecal(mats, h * 0.52, w * 0.65, 0.34));
  return g;
}

/**
 * Curved multi-tier village hillside terrace amphitheater lifting rear architecture!
 */
export function createAmphitheaterTerraces(mats: PaperMaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  const mid = createTerracePlatform(7.9, 3.85, 0.42, PAPER_PALETTE.cream, mats, 1.6);
  mid.position.set(0, 0, -0.78);
  g.add(mid);

  const rear = createTerracePlatform(6.6, 2.65, 0.88, PAPER_PALETTE.parchment, mats, 1.25);
  rear.position.set(-0.2, 0, -2.1);
  g.add(rear);

  return g;
}

/**
 * Delicate sculpted miniature citizen/disciple paper cutout with tapered cloak
 * silhouette and crisp directional cast shadow!
 */
export function createSculptedFigure(
  mats: PaperMaterialLibrary,
  opts: { height?: number; cloakHex?: string; hatHex?: string } = {},
): THREE.Group {
  const g = new THREE.Group();
  const h = opts.height ?? 0.84;
  const cloakHex = opts.cloakHex ?? PAPER_PALETTE.ivory;
  const hatHex = opts.hatHex ?? PAPER_PALETTE.umberEdge;

  const fig = new THREE.Shape();
  fig.moveTo(-h * 0.13, 0);
  fig.quadraticCurveTo(-h * 0.08, h * 0.34, -h * 0.14, h * 0.65);
  fig.quadraticCurveTo(0, h * 0.77, h * 0.14, h * 0.65);
  fig.quadraticCurveTo(h * 0.08, h * 0.34, h * 0.13, 0);
  fig.closePath();

  const bodyPivot = new THREE.Group();
  const body = createCardstockMesh(fig, 0.044, cloakHex, mats, { edgeLines: true });
  // Tiny layered folded paper shawl/collar accent
  const shawl = new THREE.Mesh(
    new THREE.ConeGeometry(h * 0.14, h * 0.18, 6),
    mats.paper(mixHex(cloakHex, '#FFF4E0', 0.35)),
  );
  shawl.scale.set(1.0, 1.0, 0.45);
  shawl.position.set(0, h * 0.62, 0.012);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(h * 0.082, 10, 8),
    mats.paper(hatHex),
  );
  head.scale.set(0.84, 1.0, 0.56);
  head.position.set(0, h * 0.8, 0);
  bodyPivot.add(body, shawl, head);
  g.add(bodyPivot);
  g.userData.puppet = { bodyPivot };

  g.add(createCastShadowDecal(mats, h * 0.82, h * 0.24, 0.42));
  g.add(createContactShadow(h * 0.2, mats, 0.72));
  return g;
}

/**
 * Low arched courtyard cloister wall with spindled roof balustrade & warm lantern recesses.
 */
export function createCloisterWing(
  mats: PaperMaterialLibrary,
  opts: { width?: number; height?: number; cols?: number; color?: string } = {},
): THREE.Group {
  const g = new THREE.Group();
  const w = opts.width ?? 1.9;
  const h = opts.height ?? 1.02;
  const col = opts.color ?? PAPER_PALETTE.ivory;

  const back = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, 0.56),
    stoneMat(mats, '#D8C9B0'),
  );
  back.position.y = h * 0.5;
  back.receiveShadow = true;
  back.castShadow = true;
  addEdgeLines(back, mats, 38, PAPER_PALETTE.deepCrease, 0.36);
  g.add(back);

  const front = createArchFacade(
    { width: w + 0.04, height: h, thickness: 0.05, cols: opts.cols ?? 3, rows: 1, color: col },
    mats,
  );
  front.position.set(0, 0, 0.31);
  g.add(front);

  const rail = createBalustrade(w, 0.26, PAPER_PALETTE.ivoryBright, mats);
  rail.position.set(0, h, 0.28);
  g.add(rail);

  g.add(createContactShadow(w * 0.62, mats, 0.68));
  g.add(createCastShadowDecal(mats, w * 1.15, 0.68, 0.42));
  return g;
}

/**
 * Lush low blossom shrub built from crossed alpha-cutout coral sprig cards.
 */
export function createBlossomShrub(
  mats: PaperMaterialLibrary,
  opts: { radius?: number; color?: string; seed?: number } = {},
): THREE.Group {
  const g = new THREE.Group();
  const r = opts.radius ?? 0.42;
  const sprigMat = new THREE.MeshStandardMaterial({
    map: mats.bundle.blossomSprigCutout,
    color: new THREE.Color(mixHex('#FFFFFF', opts.color ?? '#FFF0E6', 0.35)),
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.9,
  });

  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.1, r * 1.65), sprigMat);
    p.position.y = r * 0.56;
    p.rotation.y = (i * Math.PI) / 3 + ((opts.seed ?? 1) % 5) * 0.2;
    g.add(p);
  }
  g.add(createContactShadow(r * 1.2, mats, 0.65));
  return g;
}

/**
 * Iconic sweeping solid laser-cut ivory paper tree matching the striking right/top
 * silhouettes of `reference.jpeg`! Clean curved sinuous trunks + crisp scalloped cloud canopies.
 */
export function createSculptedIvoryTree(
  mats: PaperMaterialLibrary,
  opts: { height?: number; color?: string; seed?: number; flip?: boolean } = {},
): THREE.Group {
  const g = new THREE.Group();
  const h = opts.height ?? 5.1;
  const col = opts.color ?? '#FFF8EA';
  const rng = mulberry32(opts.seed ?? 409);
  const f = opts.flip ? -1 : 1;

  // Sweeping sculptural forked cardstock trunk
  const tShape = new THREE.Shape();
  tShape.moveTo(-0.18 * h * 0.14, 0);
  tShape.quadraticCurveTo(-0.08 * f * h * 0.18, h * 0.34, 0.04 * f * h * 0.25, h * 0.66);
  tShape.lineTo(0.28 * f * h * 0.22, h * 0.8);
  tShape.lineTo(0.2 * f * h * 0.2, h * 0.84);
  tShape.lineTo(-0.02 * f * h * 0.2, h * 0.72);
  tShape.lineTo(-0.24 * f * h * 0.22, h * 0.82);
  tShape.lineTo(-0.28 * f * h * 0.2, h * 0.77);
  tShape.lineTo(-0.05 * f * h * 0.15, h * 0.62);
  tShape.quadraticCurveTo(-0.02 * f * h * 0.14, h * 0.38, -0.3 * f * h * 0.2, h * 0.56);
  tShape.lineTo(-0.34 * f * h * 0.19, h * 0.51);
  tShape.quadraticCurveTo(-0.05 * f * h * 0.12, h * 0.32, 0.16 * h * 0.14, 0);
  tShape.closePath();

  const trunk = createCardstockMesh(tShape, 0.065, col, mats, {
    edgeLines: true,
    emissive: '#EAD8B6',
    emissiveIntensity: 0.12,
  });
  g.add(trunk);

  // Clean sculpted scalloped cloud canopy pads (matching reference.jpeg's iconic smooth clouds!)
  const clouds: Array<[number, number, number, number]> = [
    [0.06 * f * h * 0.26, h * 0.89, h * 0.22, h * 0.085],
    [-0.24 * f * h * 0.25, h * 0.78, h * 0.15, h * 0.065],
    [0.26 * f * h * 0.25, h * 0.76, h * 0.16, h * 0.068],
    [-0.28 * f * h * 0.24, h * 0.56, h * 0.12, h * 0.05],
  ];
  clouds.forEach(([cx, cy, rx, ry], idx) => {
    const c = new THREE.Shape();
    const lobes = 7 + (idx % 2);
    const segs = 36;
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * Math.PI * 2;
      const bump = 0.84 + 0.16 * Math.abs(Math.sin(a * lobes * 0.5 + rng() * 0.08));
      const x = Math.cos(a) * rx * bump;
      const y = Math.sin(a) * ry * bump;
      if (j === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.closePath();
    const pad = createCardstockMesh(
      c,
      0.062,
      idx === 0 ? mixHex(col, '#FFFFFF', 0.22) : mixHex(col, '#E6D4B2', 0.18 * idx),
      mats,
      { edgeLines: true, emissive: '#EAD8B6', emissiveIntensity: 0.12 },
    );
    pad.position.set(cx, cy, idx * 0.025);
    g.add(pad);
  });

  g.add(createCastShadowDecal(mats, h * 0.55, h * 0.28, 0.3));
  return g;
}

/**
 * Clean iconic solid laser-cut sky/powder-blue scalloped pine silhouette
 * popping vividly against black sky & warm cream towers (signature accent of `reference.jpeg`!).
 */
export function createSolidPowderBluePine(
  mats: PaperMaterialLibrary,
  opts: { height?: number; color?: string; width?: number } = {},
): THREE.Group {
  const g = new THREE.Group();
  const h = opts.height ?? 3.1;
  const w = opts.width ?? h * 0.48;
  const col = opts.color ?? '#8CC0D6';

  const shape = new THREE.Shape();
  const tiers = 5;
  const y0 = h * 0.12;
  const span = h * 0.86;
  shape.moveTo(-w * 0.075, 0);
  shape.lineTo(-w * 0.075, y0);
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const tNext = (i + 1) / tiers;
    const yb = y0 + t * span;
    const yt = y0 + tNext * span;
    const flare = w * (0.56 - t * 0.4);
    const pinch = w * (0.16 - t * 0.1);
    shape.lineTo(-flare, yb + 0.03);
    shape.quadraticCurveTo(-flare * 0.45, (yb + yt) * 0.42, -Math.max(0.025, pinch), yt - 0.02);
  }
  shape.lineTo(0, h);
  for (let i = tiers - 1; i >= 0; i--) {
    const t = i / tiers;
    const tNext = (i + 1) / tiers;
    const yb = y0 + t * span;
    const yt = y0 + tNext * span;
    const flare = w * (0.56 - t * 0.4);
    const pinch = w * (0.16 - t * 0.1);
    shape.lineTo(Math.max(0.025, pinch), yt - 0.02);
    shape.quadraticCurveTo(flare * 0.45, (yb + yt) * 0.42, flare, yb + 0.03);
  }
  shape.lineTo(w * 0.075, y0);
  shape.lineTo(w * 0.075, 0);
  shape.closePath();

  const main = createCardstockMesh(shape, 0.058, col, mats, {
    edgeLines: true,
    emissive: '#7FB7D1',
    emissiveIntensity: 0.14,
  });
  main.castShadow = true;
  g.add(main);
  g.add(createCastShadowDecal(mats, h * 0.48, w * 0.55, 0.28));
  return g;
}

/**
 * Tall slender cream-ivory central bell tower rising heroically into the black sky
 * right behind the village dome (directly inspired by `reference.jpeg`'s center tower!).
 */
export function createSlenderBellTower(
  mats: PaperMaterialLibrary,
  opts: { height?: number; width?: number } = {},
): THREE.Group {
  const g = new THREE.Group();
  const h = opts.height ?? 5.45;
  const w = opts.width ?? 0.92;

  // Multi-stage slender masonry shaft
  const shaftH = h * 0.68;
  const shaft = new THREE.Mesh(
    new THREE.BoxGeometry(w, shaftH, w * 0.9),
    mats.paper('#F5E8D0', { facade: 'ivory' }),
  );
  shaft.position.y = shaftH * 0.5;
  shaft.castShadow = true;
  addEdgeLines(shaft, mats, 38, PAPER_PALETTE.deepCrease, 0.34);
  g.add(shaft);

  // Two stacked pairs of crisp twin arched windows + warm subtle twilight glow
  for (let tier = 0; tier < 2; tier++) {
    const wy = shaftH * (0.56 + tier * 0.26);
    const winWall = createArchFacade(
      { width: w * 0.96, height: shaftH * 0.2, thickness: 0.032, cols: 2, rows: 1, color: '#FFF8EA', pointed: false },
      mats,
    );
    winWall.position.set(0, wy - shaftH * 0.1, w * 0.45 + 0.025);
    g.add(winWall);

    // Belt cornice ring
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.14, 0.06, w * 0.9 + 0.14),
      mats.paper('#FFFDF5'),
    );
    trim.position.y = wy + shaftH * 0.11;
    addEdgeLines(trim, mats, 40, PAPER_PALETTE.deepCrease, 0.3);
    g.add(trim);
  }

  // Soft warm amber light glow peeking inside top belfry
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.52, shaftH * 0.14),
    lanternGlowMat(),
  );
  glow.position.set(0, shaftH * 0.82, w * 0.45 + 0.015);
  g.add(glow);

  // Crisp flared pleated ivory spire roof + golden finial
  const roofH = h * 0.24;
  const eave = new THREE.Mesh(
    new THREE.ConeGeometry(w * 0.88, roofH * 0.45, 8, 1, false),
    mats.paper('#FFF9EC', { facade: 'pleat' }),
  );
  eave.position.y = shaftH + roofH * 0.18;
  eave.rotation.y = Math.PI / 8;
  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(w * 0.56, roofH, 8, 1, false),
    mats.paper('#FFFBF2', { facade: 'pleat' }),
  );
  spire.position.y = shaftH + roofH * 0.6;
  spire.rotation.y = Math.PI / 8;
  addEdgeLines(spire, mats, 26, PAPER_PALETTE.deepCrease, 0.32);

  const finial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.028, 0.36, 6),
    mats.paper(PAPER_PALETTE.goldRibbon),
  );
  finial.position.y = shaftH + roofH + 0.24;
  g.add(eave, spire, finial);

  g.add(createCastShadowDecal(mats, w * 1.9, w * 0.85, 0.48));
  return g;
}

/**
 * Dazzling bright sunlit alabaster mansion cluster with crisp white pitched roof,
 * dark arched ground-floor loggia, projecting corner turret, dormer & chimneys
 * (echoing the show-stopping right foreground white-roofed villa in `reference.jpeg`!).
 */
export function createSunlitVillaCluster(mats: PaperMaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  // Lower arched stone loggia base
  const loggia = createCloisterWing(mats, { width: 2.2, height: 0.92, cols: 4, color: '#FFF6E5' });
  loggia.position.set(0.15, 0, 0.22);
  g.add(loggia);

  // Main tall alabaster sunlit wing with crisp bright white roof!
  const mainWing = createClusteredHouse(mats, {
    width: 1.56,
    height: 1.85,
    depth: 1.18,
    wallColor: '#FFF8EA',
    roofColor: PAPER_PALETTE.ivoryBright,
    withBalcony: true,
    withDormer: true,
    cols: 3,
    rows: 2,
  });
  mainWing.position.set(-0.22, 0.9, -0.08);
  g.add(mainWing);

  // Side stepped sunlit coral-trimmed annex
  const annex = createClusteredHouse(mats, {
    width: 1.12,
    height: 1.28,
    depth: 0.92,
    wallColor: '#F3E5CA',
    roofColor: '#E59772',
    withBalcony: false,
    withDormer: false,
    cols: 2,
    rows: 2,
  });
  annex.position.set(0.84, 0.88, 0.14);
  annex.rotation.y = -0.18;
  g.add(annex);

  return g;
}

/**
 * Curved weathered ashlar stone cliff retaining rampart anchoring the center village
 * directly behind the arched tunnel gatehouse (iconic backdrop detail of `reference.jpeg`!).
 */
export function createHillsideRampartWall(mats: PaperMaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  const mainWall = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.35, 0.45),
    stoneMat(mats, '#A89782'),
  );
  mainWall.position.set(0, 0.68, 0);
  addEdgeLines(mainWall, mats, 38, PAPER_PALETTE.deepCrease, 0.4);
  g.add(mainWall);

  // Dramatic diagonal stepped stone stair ramp cutting across the dark ashlar cliff face
  const ramp = createPaperStairs(8, 0.56, 1.22, 1.48, mats);
  ramp.position.set(0.2, 0, 0.34);
  ramp.rotation.y = 0.25;
  g.add(ramp);

  // Crenelated ivory cap parapet running across the top
  const cap = createBalustrade(2.65, 0.24, '#F8EDD6', mats);
  cap.position.set(0, 1.35, 0.18);
  g.add(cap);

  return g;
}
