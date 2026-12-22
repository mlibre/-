import * as THREE from 'three';
import {
  PaperMaterialLibrary,
  createCardstockMesh,
  createContactShadow,
} from '../papercraft/geometry.ts';
import { PAPER_PALETTE } from '../papercraft/utils.ts';

/**
 * Respectful layered cardstock characters matching the miniature paper cutouts
 * of `reference.jpeg`. STRICT FIDELITY RULE: zero facial features on Jesus, Mary,
 * or the angel — rendered cleanly from behind, deeply veiled, or as luminous
 * folded ivory silhouettes.
 */

function createRobeShape(height: number, shoulderW: number, hemW: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-hemW * 0.5, 0);
  s.quadraticCurveTo(-hemW * 0.42, height * 0.48, -shoulderW * 0.48, height * 0.78);
  s.quadraticCurveTo(0, height * 0.85, shoulderW * 0.48, height * 0.78);
  s.quadraticCurveTo(hemW * 0.42, height * 0.48, hemW * 0.5, 0);
  s.closePath();
  return s;
}

function createHoodShape(height: number, width: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-width * 0.5, height * 0.72);
  s.quadraticCurveTo(-width * 0.58, height * 0.94, 0, height);
  s.quadraticCurveTo(width * 0.58, height * 0.94, width * 0.5, height * 0.72);
  s.quadraticCurveTo(0, height * 0.66, -width * 0.5, height * 0.72);
  return s;
}

export interface PuppetRefs {
  bodyPivot: THREE.Group;
  wingL?: THREE.Group;
  wingR?: THREE.Group;
  halo?: THREE.Mesh;
}

/**
 * Helper: attaches a foot-anchored bodyPivot (moves/leans/breathes) above a ground-locked
 * contact shadow so characters move like lively paper-theater puppets without detaching shadows.
 */
function attachPuppetRig(root: THREE.Group, shadowRadius: number, mats: PaperMaterialLibrary): THREE.Group {
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);
  root.add(createContactShadow(shadowRadius, mats));
  root.userData.puppet = { bodyPivot } satisfies PuppetRefs;
  return bodyPivot;
}

/**
 * Mary (مریم علیهاالسلام) — draped slate-blue & cream hooded paper mantle,
 * always viewed peacefully from behind/veil silhouette (no face).
 */
export function createMaryFigure(mats: PaperMaterialLibrary, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const h = 1.48;
  const body = attachPuppetRig(g, 0.36, mats);

  const innerRobe = createCardstockMesh(createRobeShape(h, 0.42, 0.62), 0.055, PAPER_PALETTE.linen, mats);
  const outerMantle = createCardstockMesh(createRobeShape(h * 0.97, 0.5, 0.68), 0.06, PAPER_PALETTE.marySlate, mats);
  outerMantle.position.z = -0.04;

  const hood = createCardstockMesh(createHoodShape(h * 1.02, 0.46), 0.065, PAPER_PALETTE.marySlate, mats);
  hood.position.z = -0.015;

  const veilTrim = createCardstockMesh(createHoodShape(h * 0.96, 0.34), 0.04, PAPER_PALETTE.ivoryBright, mats);
  veilTrim.position.z = 0.025;

  body.add(innerRobe, outerMantle, hood, veilTrim);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Jesus (عیسی بن مریم علیه‌السلام) — tall calm ivory/ochre/slate layered paper cloak,
 * always angled from behind or veiled silhouette (strictly no face).
 */
export function createJesusFigure(
  mats: PaperMaterialLibrary,
  scale = 1,
  cloakHex: string = PAPER_PALETTE.cloakSlate,
): THREE.Group {
  const g = new THREE.Group();
  const h = 1.66;
  const body = attachPuppetRig(g, 0.38, mats);

  // Inner tunic
  const tunic = createCardstockMesh(createRobeShape(h, 0.46, 0.58), 0.058, PAPER_PALETTE.ivoryBright, mats);
  // Diagonal outer mantle drape
  const mantleShape = new THREE.Shape();
  mantleShape.moveTo(-0.33, 0.06);
  mantleShape.lineTo(-0.26, h * 0.8);
  mantleShape.quadraticCurveTo(0, h * 0.86, 0.29, h * 0.78);
  mantleShape.lineTo(0.24, 0.14);
  mantleShape.closePath();
  const mantle = createCardstockMesh(mantleShape, 0.062, cloakHex, mats);
  mantle.position.z = 0.032;

  // Plain smooth hooded/shawl back silhouette (no facial detail)
  const head = createCardstockMesh(createHoodShape(h * 1.02, 0.34), 0.06, PAPER_PALETTE.ivory, mats);
  const shawl = createCardstockMesh(createHoodShape(h * 0.99, 0.39), 0.055, cloakHex, mats);
  shawl.position.z = -0.025;

  // Quiet wooden pilgrim staff resting cleanly on ground (not a cross!)
  const staff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.022, h * 1.06, 6),
    mats.paper(PAPER_PALETTE.umberEdge),
  );
  staff.position.set(0.36, h * 0.53, 0.04);
  staff.rotation.z = -0.04;
  staff.castShadow = true;

  body.add(tunic, mantle, head, shawl, staff);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Faceless angel of light (فرشتهٔ وحی) — ethereal folded ivory/cream pleated wing panels
 * standing taller in warm layered paper glow (no face, no neon), with articulated wing pivots!
 */
export function createAngelFigure(mats: PaperMaterialLibrary, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const h = 2.08;
  const body = attachPuppetRig(g, 0.46, mats);

  // Center luminous folded column
  const robe = createCardstockMesh(
    createRobeShape(h, 0.42, 0.78),
    0.055,
    PAPER_PALETTE.ivoryBright,
    mats,
    { emissive: PAPER_PALETTE.lightGlow, emissiveIntensity: 0.24 },
  );

  // Articulated left/right origami light wing pivot groups
  const wingL = new THREE.Group();
  wingL.position.set(-0.08, h * 0.52, -0.06);
  const wingR = new THREE.Group();
  wingR.position.set(0.08, h * 0.52, -0.06);

  for (const side of [-1, 1]) {
    const pivot = side === -1 ? wingL : wingR;
    for (let layer = 0; layer < 2; layer++) {
      const ws = new THREE.Shape();
      const spread = 0.86 + layer * 0.26;
      const topY = h * (0.48 - layer * 0.1);
      ws.moveTo(0, -h * 0.14);
      ws.quadraticCurveTo(side * spread * 0.55, -h * 0.06, side * spread, topY * 0.82);
      ws.quadraticCurveTo(side * spread * 0.65, topY * 1.12, 0, h * 0.24);
      ws.closePath();

      const wing = createCardstockMesh(
        ws,
        0.032,
        layer === 0 ? PAPER_PALETTE.lightGlow : PAPER_PALETTE.ivory,
        mats,
        { emissive: PAPER_PALETTE.lightGlow, emissiveIntensity: layer === 0 ? 0.32 : 0.14 },
      );
      wing.position.set(0, 0, -layer * 0.06);
      wing.rotation.y = side * (0.18 + layer * 0.14);
      pivot.add(wing);
    }
  }

  // Smooth abstract veiled crown silhouette (zero face)
  const haloDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 24),
    mats.paper(PAPER_PALETTE.ivoryBright, {
      doubleSide: true,
      emissive: PAPER_PALETTE.lightGlow,
      emissiveIntensity: 0.34,
    }),
  );
  haloDisc.position.set(0, h * 0.86, -0.09);

  const hood = createCardstockMesh(createHoodShape(h * 1.02, 0.36), 0.05, PAPER_PALETTE.lightGlow, mats, {
    emissive: PAPER_PALETTE.lightGlow,
    emissiveIntensity: 0.22,
  });

  body.add(robe, hood, haloDisc, wingL, wingR);
  const refs = g.userData.puppet as PuppetRefs;
  refs.wingL = wingL;
  refs.wingR = wingR;
  refs.halo = haloDisc;

  g.scale.setScalar(scale);
  return g;
}

/**
 * Elder figure (e.g., Zakariya in the sanctuary) — warm parchment & ochre folded silhouette.
 */
export function createElderFigure(mats: PaperMaterialLibrary, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const h = 1.56;
  const body = attachPuppetRig(g, 0.32, mats);

  const robe = createCardstockMesh(createRobeShape(h, 0.44, 0.6), 0.055, PAPER_PALETTE.parchment, mats);
  const shawl = createCardstockMesh(createRobeShape(h * 0.85, 0.48, 0.64), 0.045, PAPER_PALETTE.umberEdge, mats);
  shawl.position.z = -0.03;
  const turban = createCardstockMesh(createHoodShape(h * 1.0, 0.38), 0.06, PAPER_PALETTE.ivoryBright, mats);

  body.add(robe, shawl, turban);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Miniature anonymous paper citizen/disciple/onlooker silhouette.
 */
export function createPaperPerson(
  mats: PaperMaterialLibrary,
  opts: { height?: number; cloakHex?: string; hatHex?: string } = {},
): THREE.Group {
  const g = new THREE.Group();
  const h = opts.height ?? 0.92;
  const cloakHex = opts.cloakHex ?? PAPER_PALETTE.ivory;
  const hatHex = opts.hatHex ?? PAPER_PALETTE.umberEdge;
  const bodyPivot = attachPuppetRig(g, h * 0.22, mats);

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-h * 0.16, 0);
  bodyShape.lineTo(-h * 0.14, h * 0.68);
  bodyShape.quadraticCurveTo(0, h * 0.74, h * 0.14, h * 0.68);
  bodyShape.lineTo(h * 0.16, 0);
  bodyShape.closePath();

  const body = createCardstockMesh(bodyShape, 0.04, cloakHex, mats, { edgeLines: true });
  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(h * 0.08, h * 0.08, 0.045, 10),
    mats.paper(hatHex),
  );
  head.rotation.x = Math.PI / 2;
  head.position.set(0, h * 0.83, 0);
  head.castShadow = true;

  bodyPivot.add(body, head);
  return g;
}

/**
 * Peaceful swaddled newborn paper bundle resting in cradle or Mary's arms.
 */
export function createNewbornBundle(mats: PaperMaterialLibrary, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const wrap = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.11, 0.28, 6, 10),
    mats.paper(PAPER_PALETTE.linen),
  );
  wrap.rotation.z = Math.PI / 2;
  wrap.castShadow = true;

  const ribbon = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.015, 6, 12),
    mats.paper(PAPER_PALETTE.goldRibbon),
  );
  ribbon.rotation.y = Math.PI / 2;
  ribbon.position.x = 0.04;

  g.add(wrap, ribbon);
  g.scale.setScalar(scale);
  return g;
}

