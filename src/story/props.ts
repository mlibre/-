import * as THREE from 'three';
import {
  PaperMaterialLibrary,
  addEdgeLines,
  createCardstockMesh,
  createContactShadow,
} from '../papercraft/geometry.ts';
import { createCalligraphyTexture } from '../papercraft/textures.ts';
import { mulberry32, PAPER_PALETTE } from '../papercraft/utils.ts';
import { createNewbornBundle } from './cast.ts';

/**
 * Intricate layered papercraft story props honoring the Qur'anic narrative
 * and matching the warm ivory, powder-blue, and terracotta museum aesthetic.
 */

export function createCradle(mats: PaperMaterialLibrary, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const w = 0.92;
  const d = 0.56;

  // Curved rocking runners
  for (const side of [-1, 1]) {
    const rocker = new THREE.Shape();
    rocker.moveTo(-w * 0.52, 0.14);
    rocker.quadraticCurveTo(0, -0.05, w * 0.52, 0.14);
    rocker.lineTo(w * 0.48, 0.2);
    rocker.quadraticCurveTo(0, 0.02, -w * 0.48, 0.2);
    rocker.closePath();
    const rm = createCardstockMesh(rocker, 0.036, PAPER_PALETTE.umberEdge, mats);
    rm.position.z = side * d * 0.42;
    g.add(rm);
  }

  // Woven-style ivory side walls
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.34, d),
    mats.paper(PAPER_PALETTE.cream),
  );
  box.position.y = 0.28;
  box.castShadow = true;
  box.receiveShadow = true;
  addEdgeLines(box, mats, 38, PAPER_PALETTE.deepCrease, 0.35);
  g.add(box);

  // Scalloped headboard & footboard
  for (const end of [-1, 1]) {
    const head = new THREE.Shape();
    head.moveTo(-d * 0.5, 0);
    head.lineTo(d * 0.5, 0);
    head.lineTo(d * 0.48, 0.48);
    head.quadraticCurveTo(0, 0.68, -d * 0.48, 0.48);
    head.closePath();
    const hm = createCardstockMesh(head, 0.04, PAPER_PALETTE.ivoryBright, mats);
    hm.rotation.y = Math.PI / 2;
    hm.position.set(end * w * 0.5, 0.12, 0);
    g.add(hm);
  }

  // Soft gold ribbon accent strip
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.02, 0.045, d + 0.02),
    mats.paper(PAPER_PALETTE.goldRibbon),
  );
  band.position.y = 0.32;
  g.add(band);

  // Swaddled newborn resting warmly inside
  const baby = createNewbornBundle(mats, 0.92);
  baby.position.set(0, 0.46, 0);
  g.add(baby);

  g.add(createContactShadow(0.55, mats, 0.72));
  g.scale.setScalar(scale);
  return g;
}

/**
 * Crossed-plane layered papercraft date palm with sweeping lacy fronds & hanging terracotta dates.
 */
export function createDatePalm(mats: PaperMaterialLibrary, height = 4.1, seed = 42): THREE.Group {
  const g = new THREE.Group();
  const rng = mulberry32(seed);

  // Gently curving segmented trunk silhouette (crossed paper planes)
  const trunkShape = new THREE.Shape();
  trunkShape.moveTo(-0.18, 0);
  trunkShape.quadraticCurveTo(-0.12, height * 0.48, 0.08, height);
  trunkShape.lineTo(0.24, height);
  trunkShape.quadraticCurveTo(0.14, height * 0.48, 0.18, 0);
  trunkShape.closePath();

  const t1 = createCardstockMesh(trunkShape, 0.06, PAPER_PALETTE.parchment, mats);
  const t2 = t1.clone();
  t2.rotation.y = Math.PI * 0.5;
  g.add(t1, t2);

  // Crown group anchored near top of curved trunk
  const crown = new THREE.Group();
  crown.position.set(0.16, height - 0.05, 0);

  const frondCount = 9;
  for (let i = 0; i < frondCount; i++) {
    const a = (i / frondCount) * Math.PI * 2 + rng() * 0.2;
    const len = 1.65 + rng() * 0.45;
    const frond = new THREE.Shape();
    frond.moveTo(0, 0);
    frond.quadraticCurveTo(len * 0.45, 0.55, len, -0.45);
    frond.quadraticCurveTo(len * 0.72, -0.22, len * 0.65, -0.05);
    frond.quadraticCurveTo(len * 0.42, 0.22, 0, -0.08);
    frond.closePath();

    const color =
      i % 3 === 0
        ? PAPER_PALETTE.oliveSoft
        : i % 3 === 1
          ? PAPER_PALETTE.powderBlueLight
          : PAPER_PALETTE.ivoryBright;
    const fm = createCardstockMesh(frond, 0.028, color, mats, { edgeLines: true });
    fm.rotation.y = a;
    fm.rotation.z = 0.08 + (i % 2) * 0.14;
    crown.add(fm);
  }

  // Tucked rounded amber-terracotta date clusters (graceful organic clusters instead of big hanging cones!)
  for (let c = 0; c < 3; c++) {
    const ang = c * 2.1 + 0.4;
    const base = new THREE.Group();
    base.position.set(Math.cos(ang) * 0.24, -0.22, Math.sin(ang) * 0.24);
    for (let k = 0; k < 5; k++) {
      const berry = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 7, 7),
        mats.paper(k % 2 === 0 ? '#C45B3B' : '#963F26'),
      );
      berry.position.set((k - 2) * 0.04, -(k % 3) * 0.06, ((k % 2) - 0.5) * 0.05);
      base.add(berry);
    }
    crown.add(base);
  }

  g.add(crown, createContactShadow(0.65, mats));
  return g;
}

/**
 * Layered curved powder-blue paper stream pool.
 */
export function createSpringStream(mats: PaperMaterialLibrary, length = 4.4, width = 1.4): THREE.Group {
  const g = new THREE.Group();
  const layers = [
    { scale: 1.0, y: 0.025, color: PAPER_PALETTE.ivoryBright },
    { scale: 0.88, y: 0.045, color: PAPER_PALETTE.powderBlueLight },
    { scale: 0.7, y: 0.068, color: PAPER_PALETTE.powderBlue },
    { scale: 0.48, y: 0.09, color: PAPER_PALETTE.powderBlueDeep },
  ];

  for (const l of layers) {
    const shape = new THREE.Shape();
    const hl = length * 0.5 * l.scale;
    const hw = width * 0.5 * l.scale;
    shape.moveTo(-hl, 0);
    shape.quadraticCurveTo(-hl * 0.4, hw * 1.15, 0, hw * 0.65);
    shape.quadraticCurveTo(hl * 0.45, hw * 0.2, hl, -hw * 0.2);
    shape.quadraticCurveTo(hl * 0.4, -hw * 1.1, 0, -hw * 0.65);
    shape.quadraticCurveTo(-hl * 0.45, -hw * 0.9, -hl, 0);

    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false, curveSegments: 10 });
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mats.paper(l.color));
    mesh.position.y = l.y;
    mesh.receiveShadow = true;
    g.add(mesh);
  }
  return g;
}

/**
 * Crisp miniature origami/cardstock clay bird (used in Chapter 7 & Chapter 11 keepsake).
 */
export function createClayBird(mats: PaperMaterialLibrary, colorHex: string = PAPER_PALETTE.terracottaLight): {
  group: THREE.Group;
  wingL: THREE.Group;
  wingR: THREE.Group;
} {
  const g = new THREE.Group();

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-0.32, 0.08);
  bodyShape.quadraticCurveTo(-0.08, 0.14, 0.18, 0.12);
  bodyShape.lineTo(0.32, 0.2);
  bodyShape.lineTo(0.24, 0.08);
  bodyShape.quadraticCurveTo(0.0, -0.08, -0.26, 0.0);
  bodyShape.closePath();

  const body = createCardstockMesh(bodyShape, 0.06, colorHex, mats);
  g.add(body);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.quadraticCurveTo(-0.14, 0.26, -0.36, 0.34);
  wingShape.quadraticCurveTo(-0.2, 0.08, -0.04, -0.02);
  wingShape.closePath();

  const wingL = new THREE.Group();
  const wmL = createCardstockMesh(wingShape, 0.024, PAPER_PALETTE.ivoryBright, mats);
  wmL.rotation.x = -Math.PI * 0.42;
  wingL.position.set(0.04, 0.12, 0.03);
  wingL.add(wmL);

  const wingR = new THREE.Group();
  const wmR = createCardstockMesh(wingShape, 0.024, PAPER_PALETTE.ivoryBright, mats);
  wmR.rotation.x = Math.PI * 0.42;
  wingR.position.set(0.04, 0.12, -0.03);
  wingR.add(wmR);

  g.add(wingL, wingR);
  return { group: g, wingL, wingR };
}

/**
 * Tiny open Gospel book (انجیل) resting on a slender folded paper lectern.
 */
export function createBookLectern(mats: PaperMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.08, 0.36),
    mats.paper(PAPER_PALETTE.parchment),
  );
  base.position.y = 0.04;
  base.castShadow = true;
  g.add(base);

  const post = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.88, 0.12),
    mats.paper(PAPER_PALETTE.umberEdge),
  );
  post.position.y = 0.48;
  post.castShadow = true;
  g.add(post);

  const desk = new THREE.Group();
  desk.position.set(0, 0.94, 0);
  desk.rotation.x = 0.42;

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.04, 0.46),
    mats.paper(PAPER_PALETTE.umberEdge),
  );
  desk.add(board);

  // Two open ivory paper pages
  for (const side of [-1, 1]) {
    const page = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.035, 0.38),
      mats.paper(PAPER_PALETTE.ivoryBright),
    );
    page.position.set(side * 0.15, 0.035, 0);
    page.rotation.z = side * -0.14;
    page.castShadow = true;
    desk.add(page);
  }
  g.add(desk, createContactShadow(0.32, mats));
  return g;
}

/**
 * Terracotta amphora vessel & woven basket props.
 */
export function createAmphora(mats: PaperMaterialLibrary, scale = 1, hex: string = PAPER_PALETTE.terracotta): THREE.Group {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.0, 0),
    new THREE.Vector2(0.1, 0),
    new THREE.Vector2(0.22, 0.24),
    new THREE.Vector2(0.19, 0.44),
    new THREE.Vector2(0.08, 0.56),
    new THREE.Vector2(0.12, 0.68),
    new THREE.Vector2(0.09, 0.68),
  ];
  const geo = new THREE.LatheGeometry(pts, 12);
  const mesh = new THREE.Mesh(geo, mats.paper(hex));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh, createContactShadow(0.22, mats));
  g.scale.setScalar(scale);
  return g;
}

export function createBasket(mats: PaperMaterialLibrary, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.18, 0.26, 10),
    mats.paper(PAPER_PALETTE.cloakOchre),
  );
  body.position.y = 0.13;
  body.castShadow = true;
  addEdgeLines(body, mats, 35, PAPER_PALETTE.deepCrease, 0.35);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.03, 6, 12),
    mats.paper(PAPER_PALETTE.parchment),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.26;
  g.add(body, rim, createContactShadow(0.26, mats));
  g.scale.setScalar(scale);
  return g;
}

/**
 * Draped horizontal paper table for Chapter 9 (سفرهٔ آسمانی) — strictly horizontal
 * framing (never cross-like) with simple unmarked cream vessels (no named foods).
 */
export function createMaidaTable(mats: PaperMaterialLibrary): {
  group: THREE.Group;
  descendingSpread: THREE.Group;
} {
  const g = new THREE.Group();

  // Horizontal base table with draped scalloped cloth edge
  const tableTop = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.14, 1.55),
    mats.paper(PAPER_PALETTE.ivoryBright),
  );
  tableTop.position.y = 0.86;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  addEdgeLines(tableTop, mats, 40, PAPER_PALETTE.deepCrease, 0.3);
  g.add(tableTop);

  for (const lx of [-1.55, 1.55]) {
    for (const lz of [-0.55, 0.55]) {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.86, 0.14),
        mats.paper(PAPER_PALETTE.parchment),
      );
      leg.position.set(lx, 0.43, lz);
      leg.castShadow = true;
      g.add(leg);
    }
  }

  // Descending layered cloth & plain abstract bowls on slender folded paper ribbons
  const descendingSpread = new THREE.Group();
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(3.55, 0.05, 1.38),
    mats.paper(PAPER_PALETTE.linen, { emissive: PAPER_PALETTE.lightGlow, emissiveIntensity: 0.12 }),
  );
  cloth.position.y = 0.96;
  cloth.castShadow = true;
  descendingSpread.add(cloth);

  const ribbonStrip = new THREE.Mesh(
    new THREE.BoxGeometry(3.58, 0.02, 0.22),
    mats.paper(PAPER_PALETTE.goldRibbon),
  );
  ribbonStrip.position.y = 0.99;
  descendingSpread.add(ribbonStrip);

  // Simple unmarked ivory/terracotta bowls & pitcher
  for (const bx of [-1.15, -0.42, 0.42, 1.15]) {
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.13, 0.14, 12),
      mats.paper(Math.abs(bx) > 0.8 ? PAPER_PALETTE.ivoryBright : PAPER_PALETTE.terracottaLight),
    );
    bowl.position.set(bx, 1.06, 0);
    bowl.castShadow = true;
    descendingSpread.add(bowl);
  }
  const pitcher = createAmphora(mats, 0.65, PAPER_PALETTE.ivoryBright);
  pitcher.position.set(0, 0.99, -0.2);
  descendingSpread.add(pitcher);

  // Slender paper suspension ribbons ascending gently above the descending cloth
  for (const rx of [-1.4, 1.4]) {
    const cord = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 2.8, 0.015),
      mats.paper(PAPER_PALETTE.ivoryBright, { emissive: PAPER_PALETTE.lightGlow, emissiveIntensity: 0.16 }),
    );
    cord.position.set(rx, 2.35, 0);
    descendingSpread.add(cord);
  }

  g.add(descendingSpread, createContactShadow(1.9, mats, 0.52));
  return { group: g, descendingSpread };
}

/**
 * Framed die-cut calligraphy plaque standing cleanly inside the pop-up spread.
 */
export function createCalligraphyPlaque(
  arabicText: string,
  subtitle: string | undefined,
  mats: PaperMaterialLibrary,
  registryTextures: THREE.Texture[],
  width = 2.2,
  accentHex: string = PAPER_PALETTE.goldRibbon,
): THREE.Group {
  const g = new THREE.Group();
  const h = subtitle ? width * 0.34 : width * 0.25;
  const tex = createCalligraphyTexture(arabicText, subtitle, accentHex);
  registryTextures.push(tex);

  // Sleek stepped parchment backing frame with crisp gilded border
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.12, h + 0.12, 0.05),
    mats.paper('#FFF9EC'),
  );
  slab.position.y = h * 0.5 + 0.06;
  slab.castShadow = true;
  slab.receiveShadow = true;
  addEdgeLines(slab, mats, 38, PAPER_PALETTE.goldRibbon, 0.72);

  // Delicate antique-gold side scroll finials giving heirloom miniature folio elegance
  for (const side of [-1, 1]) {
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, h + 0.22, 8),
      mats.paper(accentHex, { roughness: 0.48 }),
    );
    rod.position.set(side * (width * 0.5 + 0.08), h * 0.5 + 0.06, 0.012);
    g.add(rod);
  }

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(width, h),
    new THREE.MeshStandardMaterial({
      map: tex,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0,
    }),
  );
  face.position.set(0, h * 0.5 + 0.06, 0.03);

  const foot = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.38, 0.05, 0.3),
    mats.paper(PAPER_PALETTE.parchment),
  );
  foot.position.set(0, 0.025, -0.05);

  g.add(slab, face, foot);
  return g;
}

/**
 * Delicate gold/terracotta bookmark ribbon draping gracefully across the base plate.
 */
export function createBookmarkRibbon(mats: PaperMaterialLibrary, length = 3.2): THREE.Group {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-0.14, 0);
  s.lineTo(0.14, 0);
  s.lineTo(0.14, length - 0.26);
  s.lineTo(0, length - 0.05);
  s.lineTo(-0.14, length - 0.26);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mats.paper(PAPER_PALETTE.goldRibbon));
  mesh.position.y = 0.025;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

/**
 * Stylized delicate ivory paper hands framing the opening & closing keepsake chapters
 * (s1 and s11), gently echoing the human scale of holding an heirloom pop-up book!
 */
export function createPaperHands(mats: PaperMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  for (const side of [-1, 1]) {
    // Refined resting open book-corner ivory scroll medallion framing the cradle stage
    const group = new THREE.Group();
    const scroll = new THREE.Shape();
    scroll.moveTo(-0.42, 0);
    scroll.lineTo(0.42, 0);
    scroll.quadraticCurveTo(0.48, 0.16, 0.3, 0.28);
    scroll.quadraticCurveTo(0, 0.42, -0.3, 0.28);
    scroll.quadraticCurveTo(-0.48, 0.16, -0.42, 0);
    scroll.closePath();

    const base = createCardstockMesh(scroll, 0.04, PAPER_PALETTE.ivoryBright, mats, { edgeLines: true });
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.055, 0.065),
      mats.paper(PAPER_PALETTE.goldRibbon),
    );
    trim.position.y = 0.05;

    group.add(base, trim);
    group.position.set(side * 3.05, 0.02, 2.32);
    group.rotation.y = side * -0.42;
    g.add(group);
  }
  return g;
}
