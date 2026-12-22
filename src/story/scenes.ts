import * as THREE from 'three';
import {
  PaperMaterialLibrary,
  SpreadRegistry,
  createArchFacade,
  createCardstockMesh,
  createSpreadRegistry,
  createTerracePlatform,
} from '../papercraft/geometry.ts';
import { evaluatePuppetPose } from '../papercraft/motion.ts';
import { PAPER_PALETTE, smooth01 } from '../papercraft/utils.ts';
import {
  PuppetRefs,
  createAngelFigure,
  createElderFigure,
  createJesusFigure,
  createMaryFigure,
} from './cast.ts';
import {
  createAmphora,
  createBasket,
  createBookLectern,
  createCalligraphyPlaque,
  createClayBird,
  createCradle,
  createDatePalm,
  createMaidaTable,
  createSpringStream,
} from './props.ts';
import {
  createBlossomShrub,
  createBlossomTree,
  createClusteredHouse,
  createRibbedSanctuaryDome,
  createSculptedFigure,
  createSculptedIvoryTree,
  createSlenderBellTower,
  createSolidPowderBluePine,
  createTunnelGatehouse,
} from './villageKit.ts';

export interface SpreadController {
  id: string;
  group: THREE.Group;
  registry: SpreadRegistry;
  update: (foldProgress: number, localTime: number, globalTime: number) => void;
  dispose: () => void;
}

interface ActorTrack {
  object: THREE.Group;
  baseX: number;
  baseY: number;
  baseZ: number;
  baseRotY: number;
  baseScale: number;
  phase: number;
  walkRadiusX?: number;
  walkRadiusZ?: number;
  walkSpeed?: number;
  stepAmp?: number;
  swayAmp?: number;
  bowAmp?: number;
  bowBias?: number;
  turnAmp?: number;
  wingSpeed?: number;
  wingAmp?: number;
  hoverAmp?: number;
  hoverSpeed?: number;
}

/**
 * Animates a paper puppet using smooth, foot-anchored choreography:
 * gentle ground walk arc, non-negative step-bob, subtle breath scale,
 * bowing/nodding tilt, facing turn, and optional angel wing flap.
 */
function updateActors(actors: ActorTrack[], fold: number, time: number): void {
  const amp = Math.max(0, Math.min(1, (fold - 0.35) / 0.65));
  for (const a of actors) {
    const pose = evaluatePuppetPose(time, {
      phase: a.phase,
      walkRadiusX: a.walkRadiusX,
      walkRadiusZ: a.walkRadiusZ,
      walkSpeed: a.walkSpeed,
      stepAmp: a.stepAmp,
      swayAmp: a.swayAmp,
      bowAmp: a.bowAmp,
      bowBias: a.bowBias,
      turnAmp: a.turnAmp,
      wingSpeed: a.wingSpeed,
      wingAmp: a.wingAmp,
    });

    const hoverY = a.hoverAmp
      ? (Math.sin(time * (a.hoverSpeed ?? 0.9) + a.phase) * 0.5 + 0.5) * a.hoverAmp
      : 0;

    a.object.position.x = a.baseX + pose.offsetX * amp;
    a.object.position.z = a.baseZ + pose.offsetZ * amp;
    a.object.position.y = a.baseY + (pose.stepBob + hoverY) * amp;
    a.object.rotation.y = a.baseRotY + pose.turnY * amp;

    const puppet = a.object.userData.puppet as PuppetRefs | undefined;
    if (puppet) {
      puppet.bodyPivot.rotation.z = pose.swayZ * amp;
      puppet.bodyPivot.rotation.x = pose.bowX * amp;
      puppet.bodyPivot.scale.y = 1 + (pose.breathScaleY - 1) * amp;
      if (puppet.wingL && puppet.wingR) {
        const w = pose.wingFlap * amp;
        puppet.wingL.rotation.y = 0.14 + w * 0.85;
        puppet.wingR.rotation.y = -(0.14 + w * 0.85);
        puppet.wingL.rotation.z = w * 0.62;
        puppet.wingR.rotation.z = -w * 0.62;
      }
      if (puppet.halo) {
        const pulse = 1 + Math.sin(time * 1.4 + a.phase) * 0.055 * amp;
        puppet.halo.scale.setScalar(pulse);
      }
    }
  }
}

/**
 * Adds a clean, uncluttered curved rear terrace lifting the chapter's focal
 * moment above the foreground circular page rim so children read the scene effortlessly.
 */
function addSimpleTerrace(
  root: THREE.Group,
  reg: SpreadRegistry,
  mats: PaperMaterialLibrary,
  opts: { width?: number; depth?: number; height?: number; z?: number; color?: string } = {},
): void {
  const plat = createTerracePlatform(
    opts.width ?? 6.8,
    opts.depth ?? 3.3,
    opts.height ?? 0.38,
    opts.color ?? PAPER_PALETTE.cream,
    mats,
    1.2,
  );
  plat.position.set(0, 0, opts.z ?? -0.85);
  root.add(plat);
  reg.addFold(plat, 'lift', 0.04, 0.4, 0.45);
}

/**
 * Minimal poetic botanical frame (3–5 serene paper trees only) so every chapter
 * breathes openly against the dark museum void without distracting clutter!
 */
function addQuietFrame(
  root: THREE.Group,
  reg: SpreadRegistry,
  mats: PaperMaterialLibrary,
  specs: Array<{
    kind: 'ivory' | 'pine' | 'blossom' | 'shrub';
    x: number;
    y: number;
    z: number;
    h: number;
    col?: string;
    rot?: number;
    flip?: boolean;
    seed: number;
  }>,
): void {
  specs.forEach((sp, i) => {
    let obj: THREE.Group;
    if (sp.kind === 'ivory') {
      obj = createSculptedIvoryTree(mats, {
        height: sp.h,
        color: sp.col ?? '#FFF7E8',
        seed: sp.seed,
        flip: sp.flip,
      });
    } else if (sp.kind === 'pine') {
      obj = createSolidPowderBluePine(mats, {
        height: sp.h,
        color: sp.col ?? '#89BFD6',
      });
    } else if (sp.kind === 'blossom') {
      obj = createBlossomTree(mats, {
        height: sp.h,
        color: sp.col ?? '#E49372',
        seed: sp.seed,
      });
    } else {
      obj = createBlossomShrub(mats, {
        radius: sp.h,
        color: sp.col ?? '#DF8E6E',
        seed: sp.seed,
      });
    }
    obj.position.set(sp.x, sp.y, sp.z);
    if (sp.rot) obj.rotation.y = sp.rot;
    root.add(obj);
    reg.addFold(obj, sp.kind === 'shrub' || sp.kind === 'blossom' ? 'scaleY' : 'hingeX', 0.1 + i * 0.04, 0.46);
    if (sp.kind !== 'shrub') {
      reg.addSway(obj, sp.seed * 0.37, sp.kind === 'blossom' ? 0.018 : 0.012, 0.72, 'z');
    }
  });
}

function finalizeSpread(
  id: string,
  group: THREE.Group,
  registry: SpreadRegistry,
  extraUpdate?: (fold: number, localTime: number, globalTime: number) => void,
): SpreadController {
  return {
    id,
    group,
    registry,
    update(foldProgress, localTime, globalTime) {
      registry.applyFold(foldProgress);
      if (foldProgress > 0.2) registry.applySway(globalTime);
      if (extraUpdate) extraUpdate(foldProgress, localTime, globalTime);
    },
    dispose() {
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) (obj as THREE.Mesh).geometry.dispose();
      });
      for (const tex of registry.textures) tex.dispose();
    },
  };
}

function makeCitizen(
  mats: PaperMaterialLibrary,
  height: number,
  cloakHex: string,
  hatHex = '#5B422C',
): THREE.Group {
  return createSculptedFigure(mats, { height, cloakHex, hatHex });
}

/**
 * Chapter 1 (0–20s): یک جمله، در گهواره
 * Calm, welcoming story opening: one arched doorway, rocking cradle, Mary tending it,
 * 2 townsfolk walking nearer in gentle wonder, and the key phrase front and clear.
 */
function buildS1(mats: PaperMaterialLibrary): SpreadController {
  const g = new THREE.Group();
  const reg = createSpreadRegistry();
  const actors: ActorTrack[] = [];

  addSimpleTerrace(g, reg, mats, { width: 6.6, depth: 3.1, height: 0.36, z: -0.95 });
  addQuietFrame(g, reg, mats, [
    { kind: 'ivory', x: -3.25, y: 0.36, z: -2.05, h: 4.35, rot: 0.14, seed: 101 },
    { kind: 'pine', x: 2.95, y: 0.36, z: -2.15, h: 3.05, col: '#8CC0D6', seed: 102 },
    { kind: 'blossom', x: 3.55, y: 0.0, z: 0.55, h: 2.15, col: '#E38E6D', seed: 103 },
    { kind: 'blossom', x: -3.55, y: 0.0, z: 0.65, h: 2.05, col: '#E9A282', seed: 104 },
  ]);

  // Single warm arched gatehouse framing the story (zero village clutter!)
  const gate = createTunnelGatehouse(mats, 3.15, 1.38);
  gate.position.set(0, 0.36, -1.35);
  g.add(gate);
  reg.addFold(gate, 'hingeX', 0.14, 0.48);

  // Clean clear foreground stage for the cradle & Mary (well forward of terrace front edge z=0.60)
  const cradle = createCradle(mats, 1.24);
  cradle.position.set(0.18, 0.02, 1.16);
  g.add(cradle);
  reg.addFold(cradle, 'lift', 0.34, 0.4, 0.45);

  const mary = createMaryFigure(mats, 1.12);
  mary.position.set(-0.96, 0.02, 1.12);
  mary.rotation.y = 0.48;
  g.add(mary);
  reg.addFold(mary, 'hingeX', 0.36, 0.4);
  actors.push({
    object: mary,
    baseX: -0.96,
    baseY: 0.02,
    baseZ: 1.12,
    baseRotY: 0.48,
    baseScale: 1.12,
    phase: 0.2,
    walkRadiusX: 0.18,
    walkRadiusZ: 0.08,
    walkSpeed: 0.52,
    stepAmp: 0.024,
    swayAmp: 0.065,
    bowBias: 0.08,
    bowAmp: 0.065,
    turnAmp: 0.2,
  });

  // Two friendly townsfolk slowly strolling toward the cradle & bowing in calm wonder
  const c1 = makeCitizen(mats, 0.94, '#D9C7A8', '#523B26');
  const c2 = makeCitizen(mats, 0.88, '#66879A', '#6E5037');
  g.add(c1, c2);
  reg.addFold(c1, 'hingeX', 0.44, 0.36);
  reg.addFold(c2, 'hingeX', 0.48, 0.36);
  actors.push(
    {
      object: c1,
      baseX: 1.68,
      baseY: 0.02,
      baseZ: 1.48,
      baseRotY: -0.7,
      baseScale: 1,
      phase: 1.1,
      walkRadiusX: 0.42,
      walkRadiusZ: 0.18,
      walkSpeed: 0.62,
      stepAmp: 0.044,
      swayAmp: 0.065,
      bowAmp: 0.08,
      turnAmp: 0.24,
    },
    {
      object: c2,
      baseX: 2.34,
      baseY: 0.02,
      baseZ: 1.82,
      baseRotY: -0.82,
      baseScale: 1,
      phase: 2.6,
      walkRadiusX: 0.32,
      walkRadiusZ: 0.14,
      walkSpeed: 0.55,
      stepAmp: 0.038,
      swayAmp: 0.06,
      bowAmp: 0.07,
      turnAmp: 0.22,
    },
  );

  // Iconic opening phrase floating cleanly on the upper terrace balustrade
  const plaque = createCalligraphyPlaque('إِنِّي عَبْدُ اللَّهِ', 'من بندهٔ خدایم', mats, reg.textures, 2.05);
  plaque.position.set(0, 2.08, -1.0);
  g.add(plaque);
  reg.addFold(plaque, 'hingeX', 0.46, 0.38);

  return finalizeSpread('s1', g, reg, (fold, _lt, gt) => {
    cradle.rotation.z = Math.sin(gt * 1.35) * 0.055 * fold;
    cradle.position.y = 0.02 + Math.abs(Math.sin(gt * 1.35)) * 0.015 * fold;
    updateActors(actors, fold, gt);
  });
}

/**
 * Chapter 2 (20–50s): مادری پاک، نذری بزرگ
 * Serene domed sanctuary (mihrab), Mary swaying gently in prayer beside provisions,
 * Zakariya walking slowly in from the right in quiet awe.
 */
function buildS2(mats: PaperMaterialLibrary): SpreadController {
  const g = new THREE.Group();
  const reg = createSpreadRegistry();
  const actors: ActorTrack[] = [];

  addSimpleTerrace(g, reg, mats, { width: 6.4, depth: 3.1, height: 0.36, z: -0.85 });
  addQuietFrame(g, reg, mats, [
    { kind: 'pine', x: -3.25, y: 0.36, z: -1.95, h: 3.2, col: '#84BBD3', seed: 201 },
    { kind: 'ivory', x: 3.15, y: 0.36, z: -2.0, h: 4.15, rot: -0.15, flip: true, seed: 202 },
    { kind: 'shrub', x: -2.85, y: 0.02, z: 1.25, h: 0.42, col: '#E39A79', seed: 203 },
    { kind: 'shrub', x: 2.85, y: 0.02, z: 1.25, h: 0.42, col: '#D98566', seed: 204 },
  ]);

  const sanctuary = createRibbedSanctuaryDome(mats, { width: 3.05, height: 2.25, depth: 1.7, domeTint: '#FFF8EA' });
  sanctuary.position.set(0, 0.36, -1.35);
  g.add(sanctuary);
  reg.addFold(sanctuary, 'hingeX', 0.14, 0.48);

  const basket = createBasket(mats, 0.96);
  basket.position.set(-0.98, 0.02, 1.05);
  g.add(basket);
  reg.addFold(basket, 'scaleY', 0.4, 0.34);

  const amp = createAmphora(mats, 0.9, PAPER_PALETTE.terracotta);
  amp.position.set(-2.15, 0.02, 1.02);
  g.add(amp);
  reg.addFold(amp, 'scaleY', 0.42, 0.34);

  const mary = createMaryFigure(mats, 1.12);
  mary.position.set(-1.58, 0.02, 1.15);
  mary.rotation.y = 0.42;
  g.add(mary);
  reg.addFold(mary, 'hingeX', 0.36, 0.4);
  actors.push({
    object: mary,
    baseX: -1.58,
    baseY: 0.02,
    baseZ: 1.15,
    baseRotY: 0.42,
    baseScale: 1.12,
    phase: 0.4,
    walkRadiusX: 0.18,
    walkRadiusZ: 0.08,
    walkSpeed: 0.45,
    stepAmp: 0.02,
    swayAmp: 0.06,
    bowBias: 0.06,
    bowAmp: 0.075,
    turnAmp: 0.2,
  });

  const zakariya = createElderFigure(mats, 1.1);
  zakariya.position.set(1.58, 0.02, 1.15);
  zakariya.rotation.y = -0.52;
  g.add(zakariya);
  reg.addFold(zakariya, 'hingeX', 0.38, 0.4);
  actors.push({
    object: zakariya,
    baseX: 1.58,
    baseY: 0.02,
    baseZ: 1.15,
    baseRotY: -0.52,
    baseScale: 1.1,
    phase: 1.8,
    walkRadiusX: 0.32,
    walkRadiusZ: 0.14,
    walkSpeed: 0.56,
    stepAmp: 0.038,
    swayAmp: 0.06,
    bowBias: 0.04,
    bowAmp: 0.08,
    turnAmp: 0.22,
  });

  const plaque = createCalligraphyPlaque('تَقَبَّلْ مِنِّي', 'این نذر را از من بپذیر', mats, reg.textures, 1.85);
  plaque.position.set(0, 0.04, 1.48);
  g.add(plaque);
  reg.addFold(plaque, 'hingeX', 0.48, 0.36);

  return finalizeSpread('s2', g, reg, (fold, _lt, gt) => {
    updateActors(actors, fold, gt);
  });
}

/**
 * Chapter 3 (50–78s): بشارت فرزندی پاک
 * Pure quiet luminous archway — zero distracting village! Angel floats softly with
 * flapping pleated origami wings while Mary leans & nods in peaceful awe.
 */
function buildS3(mats: PaperMaterialLibrary): SpreadController {
  const g = new THREE.Group();
  const reg = createSpreadRegistry();
  const actors: ActorTrack[] = [];

  addSimpleTerrace(g, reg, mats, { width: 5.8, depth: 2.9, height: 0.32, z: -0.65, color: '#F5ECDA' });
  addQuietFrame(g, reg, mats, [
    { kind: 'ivory', x: -3.05, y: 0.32, z: -1.6, h: 4.15, rot: 0.12, seed: 301 },
    { kind: 'ivory', x: 3.15, y: 0.32, z: -1.75, h: 3.9, rot: -0.14, flip: true, seed: 302 },
    { kind: 'blossom', x: -3.45, y: 0.0, z: 0.85, h: 2.0, col: '#E8A484', seed: 303 },
  ]);

  const arch = createArchFacade(
    {
      width: 3.15,
      height: 3.35,
      cols: 1,
      color: PAPER_PALETTE.ivoryBright,
      hasPortal: true,
      pointed: true,
      recessColor: PAPER_PALETTE.lightGlow,
    },
    mats,
  );
  arch.position.set(0.35, 0.32, -1.05);
  g.add(arch);
  reg.addFold(arch, 'hingeX', 0.16, 0.48);

  const mary = createMaryFigure(mats, 1.12);
  mary.position.set(-1.35, 0.02, 1.15);
  mary.rotation.y = 0.62;
  g.add(mary);
  reg.addFold(mary, 'hingeX', 0.36, 0.4);
  actors.push({
    object: mary,
    baseX: -1.35,
    baseY: 0.02,
    baseZ: 1.15,
    baseRotY: 0.62,
    baseScale: 1.12,
    phase: 0.3,
    walkRadiusX: 0.18,
    walkRadiusZ: 0.08,
    walkSpeed: 0.48,
    stepAmp: 0.02,
    swayAmp: 0.06,
    bowBias: -0.04,
    bowAmp: 0.07,
    turnAmp: 0.2,
  });

  const angel = createAngelFigure(mats, 1.05);
  angel.position.set(0.68, 0.32, -0.05);
  angel.rotation.y = -0.35;
  g.add(angel);
  reg.addFold(angel, 'lift', 0.4, 0.42, 0.72);
  actors.push({
    object: angel,
    baseX: 0.68,
    baseY: 0.34,
    baseZ: -0.05,
    baseRotY: -0.35,
    baseScale: 1.05,
    phase: 0,
    walkRadiusX: 0.36,
    walkRadiusZ: 0.22,
    walkSpeed: 0.62,
    stepAmp: 0.01,
    swayAmp: 0.075,
    bowAmp: 0.05,
    turnAmp: 0.26,
    wingSpeed: 2.55,
    wingAmp: 0.42,
    hoverAmp: 0.24,
    hoverSpeed: 1.2,
  });

  const plaque = createCalligraphyPlaque('هُوَ عَلَيَّ هَيِّنٌ', 'این کار بر من آسان است', mats, reg.textures, 2.08);
  plaque.position.set(0.35, 3.02, -0.82);
  g.add(plaque);
  reg.addFold(plaque, 'hingeX', 0.48, 0.36);

  return finalizeSpread('s3', g, reg, (fold, _lt, gt) => {
    updateActors(actors, fold, gt);
  });
}

/**
 * Chapter 4 (78–108s): تولدی در تنهایی
 * Pure tranquil desert oasis: rolling parchment hill, 2 swaying date palms, shimmering
 * spring stream, Mary tending the rocking cradle, warm terracotta dates falling smoothly.
 */
function buildS4(mats: PaperMaterialLibrary): SpreadController {
  const g = new THREE.Group();
  const reg = createSpreadRegistry();
  const actors: ActorTrack[] = [];

  addSimpleTerrace(g, reg, mats, { width: 6.8, depth: 2.9, height: 0.28, z: -0.85, color: '#EFE0C4' });
  addQuietFrame(g, reg, mats, [
    { kind: 'shrub', x: -2.85, y: 0.04, z: 1.15, h: 0.42, col: '#D68964', seed: 401 },
    { kind: 'shrub', x: 3.15, y: 0.04, z: 0.95, h: 0.38, col: '#E29E7A', seed: 402 },
  ]);

  const hillShape = (w: number, peak: number) => {
    const s = new THREE.Shape();
    s.moveTo(-w, 0);
    s.quadraticCurveTo(-w * 0.45, peak * 1.12, 0, peak * 0.72);
    s.quadraticCurveTo(w * 0.45, peak * 1.2, w, 0);
    s.closePath();
    return s;
  };
  const h1 = createCardstockMesh(hillShape(4.6, 2.05), 0.1, PAPER_PALETTE.parchment, mats);
  h1.position.set(0, 0.28, -1.75);
  g.add(h1);
  reg.addFold(h1, 'hingeX', 0.1, 0.48);

  const palm = createDatePalm(mats, 4.35, 77);
  palm.position.set(-1.55, 0.28, -0.35);
  g.add(palm);
  reg.addFold(palm, 'hingeX', 0.22, 0.48);
  reg.addSway(palm, 1.2, 0.032, 0.85, 'z');

  const palm2 = createDatePalm(mats, 3.15, 19);
  palm2.position.set(2.55, 0.28, -1.05);
  palm2.rotation.y = 0.85;
  g.add(palm2);
  reg.addFold(palm2, 'hingeX', 0.28, 0.46);
  reg.addSway(palm2, 2.4, 0.025, 0.72, 'z');

  const stream = createSpringStream(mats, 5.4, 1.38);
  stream.position.set(0.25, 0.03, 1.45);
  stream.rotation.y = -0.08;
  g.add(stream);
  reg.addFold(stream, 'scaleY', 0.34, 0.38);

  const mary = createMaryFigure(mats, 1.12);
  mary.position.set(-0.62, 0.04, 0.92);
  mary.rotation.y = 0.4;
  g.add(mary);
  reg.addFold(mary, 'hingeX', 0.38, 0.4);
  actors.push({
    object: mary,
    baseX: -0.62,
    baseY: 0.04,
    baseZ: 0.92,
    baseRotY: 0.4,
    baseScale: 1.12,
    phase: 0.25,
    walkRadiusX: 0.24,
    walkRadiusZ: 0.14,
    walkSpeed: 0.5,
    stepAmp: 0.024,
    swayAmp: 0.065,
    bowBias: 0.08,
    bowAmp: 0.075,
    turnAmp: 0.24,
  });

  const cradle = createCradle(mats, 1.1);
  cradle.position.set(0.55, 0.04, 0.92);
  g.add(cradle);
  reg.addFold(cradle, 'lift', 0.42, 0.36, 0.4);

  const dates: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const d = new THREE.Mesh(
      new THREE.SphereGeometry(0.062, 8, 8),
      mats.paper(PAPER_PALETTE.terracotta),
    );
    d.position.set(-1.55 + (i - 1.5) * 0.24, 3.6 - i * 0.28, -0.15 + (i % 2) * 0.14);
    g.add(d);
    dates.push(d);
  }

  const plaque = createCalligraphyPlaque('لَا تَحْزَنِي', 'اندوه مخور', mats, reg.textures, 2.08);
  plaque.position.set(2.05, 0.28, 0.42);
  plaque.rotation.y = -0.22;
  g.add(plaque);
  reg.addFold(plaque, 'hingeX', 0.48, 0.36);

  return finalizeSpread('s4', g, reg, (fold, _lt, gt) => {
    cradle.rotation.z = Math.sin(gt * 1.25) * 0.05 * fold;
    dates.forEach((d, idx) => {
      const cycle = (gt * 0.42 + idx * 0.25) % 1;
      d.visible = fold > 0.65;
      d.position.y = 3.65 - cycle * 3.15;
    });
    updateActors(actors, fold, gt);
  });
}

/**
 * Chapter 5 (108–144s): سخن در گهواره
 * Wide-open village square with just 2 cozy cottages framing the far edges.
 * Mary turns gently from the cradle toward 5 strolling townsfolk as 3 plaques appear!
 */
function buildS5(mats: PaperMaterialLibrary): SpreadController {
  const g = new THREE.Group();
  const reg = createSpreadRegistry();
  const actors: ActorTrack[] = [];

  addSimpleTerrace(g, reg, mats, { width: 7.2, depth: 3.1, height: 0.34, z: -1.0 });
  addQuietFrame(g, reg, mats, [
    { kind: 'ivory', x: -3.55, y: 0.34, z: -2.05, h: 4.1, rot: 0.12, seed: 501 },
    { kind: 'pine', x: 3.35, y: 0.34, z: -2.1, h: 3.1, col: '#86BCD4', seed: 502 },
  ]);

  // Just 2 warm cozy cottages tucked cleanly at far corners to evoke a gentle village
  const leftHome = createClusteredHouse(mats, {
    width: 1.55,
    height: 1.65,
    depth: 1.05,
    wallColor: '#F5E7CE',
    roofColor: '#CE6B4D',
    withBalcony: false,
    withDormer: false,
    cols: 2,
    rows: 2,
  });
  leftHome.position.set(-2.55, 0.34, -1.45);
  leftHome.rotation.y = 0.28;
  g.add(leftHome);
  reg.addFold(leftHome, 'hingeX', 0.14, 0.46);

  const rightHome = createClusteredHouse(mats, {
    width: 1.5,
    height: 1.55,
    depth: 1.0,
    wallColor: '#FFF7E8',
    roofColor: '#E1936E',
    withBalcony: false,
    withDormer: false,
    cols: 2,
    rows: 2,
  });
  rightHome.position.set(2.55, 0.34, -1.45);
  rightHome.rotation.y = -0.28;
  g.add(rightHome);
  reg.addFold(rightHome, 'hingeX', 0.18, 0.46);

  const dais = createTerracePlatform(2.9, 1.55, 0.24, PAPER_PALETTE.ivoryBright, mats, 0.52);
  dais.position.set(0, 0.02, 0.25);
  g.add(dais);
  reg.addFold(dais, 'lift', 0.24, 0.38, 0.24);

  const cradle = createCradle(mats, 1.18);
  cradle.position.set(0.32, 0.26, 0.28);
  g.add(cradle);
  reg.addFold(cradle, 'lift', 0.34, 0.38, 0.42);

  const mary = createMaryFigure(mats, 1.08);
  mary.position.set(-0.72, 0.26, 0.22);
  mary.rotation.y = 0.38;
  g.add(mary);
  reg.addFold(mary, 'hingeX', 0.36, 0.38);
  actors.push({
    object: mary,
    baseX: -0.72,
    baseY: 0.26,
    baseZ: 0.22,
    baseRotY: 0.38,
    baseScale: 1.08,
    phase: 0.1,
    walkRadiusX: 0.12,
    walkSpeed: 0.48,
    stepAmp: 0.015,
    swayAmp: 0.055,
    bowBias: 0.04,
    bowAmp: 0.06,
    turnAmp: 0.3,
  });

  // 3 progressive Qur'anic lesson plaques with clear breathing space
  const p1 = createCalligraphyPlaque('إِنِّي عَبْدُ اللَّهِ', 'من بندهٔ خدایم', mats, reg.textures, 1.72);
  p1.position.set(-2.15, 0.34, -0.15);
  p1.rotation.y = 0.2;
  g.add(p1);

  const p2 = createCalligraphyPlaque('وَجَعَلَنِي نَبِيّاً', 'و مرا پیامبر قرار داد', mats, reg.textures, 1.98);
  p2.position.set(0, 1.48, -1.15);
  g.add(p2);

  const p3 = createCalligraphyPlaque('وَبَرّاً بِوَالِدَتِي', 'و نیکوکار به مادرم', mats, reg.textures, 1.72);
  p3.position.set(2.15, 0.34, -0.15);
  p3.rotation.y = -0.2;
  g.add(p3);

  // 5 townsfolk walking peacefully in semi-circle around the cradle dais
  const citizenDefs: Array<[number, number, string, number]> = [
    [-2.05, 1.35, '#D2C0A0', 0.65],
    [-1.08, 1.82, '#5F7E91', 0.35],
    [0.0, 2.02, '#ECE0C6', 0.0],
    [1.08, 1.82, '#B9644A', -0.35],
    [2.05, 1.35, '#91806B', -0.65],
  ];
  citizenDefs.forEach(([x, z, col, ry], i) => {
    const f = makeCitizen(mats, 0.88 + (i % 2) * 0.08, col);
    g.add(f);
    reg.addFold(f, 'hingeX', 0.44 + i * 0.03, 0.34);
    actors.push({
      object: f,
      baseX: x,
      baseY: 0.02,
      baseZ: z,
      baseRotY: ry,
      baseScale: 1,
      phase: i * 1.15,
      walkRadiusX: 0.24,
      walkRadiusZ: 0.16,
      walkSpeed: 0.56 + (i % 3) * 0.08,
      stepAmp: 0.038,
      swayAmp: 0.06,
      bowAmp: 0.075,
      turnAmp: 0.22,
    });
  });

  return finalizeSpread('s5', g, reg, (fold, localTime, gt) => {
    const r1 = smooth01(localTime / 2.2) * fold;
    const r2 = smooth01((localTime - 9) / 2.4) * fold;
    const r3 = smooth01((localTime - 20) / 2.4) * fold;
    p1.scale.setScalar(Math.max(0.8, 0.8 + 0.2 * r1) * Math.min(1, fold * 1.3));
    p2.scale.setScalar(Math.max(0.8, 0.8 + 0.2 * r2) * Math.min(1, fold * 1.3));
    p3.scale.setScalar(Math.max(0.8, 0.8 + 0.2 * r3) * Math.min(1, fold * 1.3));
    p1.visible = fold > 0.2;
    p2.visible = fold > 0.2;
    p3.visible = fold > 0.2;

    cradle.rotation.z = Math.sin(gt * 1.35) * 0.055 * fold;
    updateActors(actors, fold, gt);
  });
}

/**
 * Chapter 6 (144–174s): آغاز پیامبری
 * Open teaching portico with 1 slender bell tower, Gospel lectern (`انجیل`),
 * Jesus strolling warmly as he teaches 3 attentive townsfolk.
 */
function buildS6(mats: PaperMaterialLibrary): SpreadController {
  const g = new THREE.Group();
  const reg = createSpreadRegistry();
  const actors: ActorTrack[] = [];

  addSimpleTerrace(g, reg, mats, { width: 6.4, depth: 3.0, height: 0.34, z: -0.9 });
  addQuietFrame(g, reg, mats, [
    { kind: 'pine', x: -3.2, y: 0.34, z: -1.9, h: 3.15, col: '#84BAD2', seed: 601 },
    { kind: 'pine', x: 3.2, y: 0.34, z: -1.9, h: 2.85, col: '#9CC8DD', seed: 602 },
    { kind: 'blossom', x: -3.4, y: 0.0, z: 0.9, h: 2.05, col: '#E59675', seed: 603 },
  ]);

  // Single slender ivory tower behind an open teaching colonnade
  const tower = createSlenderBellTower(mats, { height: 4.55, width: 0.88 });
  tower.position.set(1.55, 0.34, -1.75);
  g.add(tower);
  reg.addFold(tower, 'hingeX', 0.14, 0.48);

  const portico = createArchFacade(
    { width: 3.55, height: 2.15, cols: 3, rows: 1, color: PAPER_PALETTE.ivoryBright, parapet: true },
    mats,
  );
  portico.position.set(-0.25, 0.34, -1.15);
  g.add(portico);
  reg.addFold(portico, 'hingeX', 0.18, 0.46);

  const lectern = createBookLectern(mats);
  lectern.position.set(0.28, 0.02, 0.96);
  g.add(lectern);
  reg.addFold(lectern, 'scaleY', 0.36, 0.36);

  const jesus = createJesusFigure(mats, 1.16, PAPER_PALETTE.cloakOchre);
  g.add(jesus);
  reg.addFold(jesus, 'hingeX', 0.38, 0.4);
  actors.push({
    object: jesus,
    baseX: -0.68,
    baseY: 0.02,
    baseZ: 0.92,
    baseRotY: 0.38,
    baseScale: 1.16,
    phase: 0,
    walkRadiusX: 0.34,
    walkRadiusZ: 0.14,
    walkSpeed: 0.56,
    stepAmp: 0.036,
    swayAmp: 0.06,
    bowBias: 0.05,
    bowAmp: 0.06,
    turnAmp: 0.34,
  });

  const plaque = createCalligraphyPlaque('اسْمُهُ أَحْمَدُ', 'بشارت پیامبر پسین', mats, reg.textures, 2.08, PAPER_PALETTE.terracotta);
  plaque.position.set(1.98, 0.04, 0.96);
  plaque.rotation.y = -0.22;
  g.add(plaque);
  reg.addFold(plaque, 'hingeX', 0.48, 0.36);

  const listeners: Array<[number, number, string, number]> = [
    [-1.65, 1.82, '#628194', 0.45],
    [-0.25, 2.02, '#ECE0C6', 0.05],
    [1.15, 1.82, '#A98A69', -0.45],
  ];
  listeners.forEach(([x, z, col, ry], i) => {
    const f = makeCitizen(mats, 0.9, col);
    g.add(f);
    reg.addFold(f, 'hingeX', 0.44 + i * 0.04, 0.34);
    actors.push({
      object: f,
      baseX: x,
      baseY: 0.02,
      baseZ: z,
      baseRotY: ry,
      baseScale: 1,
      phase: 1.2 + i * 1.4,
      walkRadiusX: 0.2,
      walkRadiusZ: 0.12,
      walkSpeed: 0.5,
      stepAmp: 0.03,
      swayAmp: 0.06,
      bowAmp: 0.08,
      turnAmp: 0.24,
    });
  });

  return finalizeSpread('s6', g, reg, (fold, _lt, gt) => {
    updateActors(actors, fold, gt);
  });
}

/**
 * Chapter 7 (174–224s): معجزات به اذن خدا
 * Open courtyard with 3 luminous wonder arches, Jesus walking & leaning softly toward
 * the soaring terracotta clay bird flapping its wings overhead, 3 amazed townsfolk.
 */
function buildS7(mats: PaperMaterialLibrary): SpreadController {
  const g = new THREE.Group();
  const reg = createSpreadRegistry();
  const actors: ActorTrack[] = [];

  addSimpleTerrace(g, reg, mats, { width: 6.4, depth: 2.9, height: 0.32, z: -0.95 });
  addQuietFrame(g, reg, mats, [
    { kind: 'ivory', x: -3.2, y: 0.32, z: -1.95, h: 4.05, rot: 0.12, seed: 701 },
    { kind: 'blossom', x: 3.35, y: 0.0, z: 0.55, h: 2.1, col: '#DC8261', seed: 702 },
    { kind: 'blossom', x: -3.35, y: 0.0, z: 0.65, h: 1.95, col: '#E8A080', seed: 703 },
  ]);

  const archDefs = [
    { x: -1.75, z: -1.05, rot: 0.28 },
    { x: 0, z: -1.45, rot: 0 },
    { x: 1.75, z: -1.05, rot: -0.28 },
  ];
  archDefs.forEach((a, i) => {
    const facade = createArchFacade(
      {
        width: 1.56,
        height: 2.25,
        cols: 1,
        hasPortal: true,
        color: i === 1 ? PAPER_PALETTE.ivoryBright : PAPER_PALETTE.ivory,
        recessColor: i === 1 ? PAPER_PALETTE.lightGlow : '#33251B',
        parapet: true,
      },
      mats,
    );
    facade.position.set(a.x, 0.32, a.z);
    facade.rotation.y = a.rot;
    g.add(facade);
    reg.addFold(facade, 'hingeX', 0.16 + i * 0.05, 0.46);
  });

  const jesus = createJesusFigure(mats, 1.15, PAPER_PALETTE.cloakSlate);
  g.add(jesus);
  reg.addFold(jesus, 'hingeX', 0.38, 0.38);
  actors.push({
    object: jesus,
    baseX: -0.25,
    baseY: 0.02,
    baseZ: 0.92,
    baseRotY: 0.12,
    baseScale: 1.15,
    phase: 0.2,
    walkRadiusX: 0.52,
    walkRadiusZ: 0.18,
    walkSpeed: 0.6,
    stepAmp: 0.038,
    swayAmp: 0.06,
    bowBias: -0.06,
    bowAmp: 0.065,
    turnAmp: 0.36,
  });

  const birdObj = createClayBird(mats, PAPER_PALETTE.terracottaLight);
  birdObj.group.position.set(-0.6, 2.85, 0.5);
  birdObj.group.scale.setScalar(1.68);
  g.add(birdObj.group);

  const plaque = createCalligraphyPlaque('بِإِذْنِ اللَّهِ', 'همه به اذنِ خدا', mats, reg.textures, 2.08);
  plaque.position.set(1.98, 0.04, 1.15);
  plaque.rotation.y = -0.22;
  g.add(plaque);
  reg.addFold(plaque, 'hingeX', 0.48, 0.36);

  const watchers: Array<[number, number, string, number]> = [
    [-2.05, 1.38, '#F0E3CA', 0.52],
    [-1.18, 1.72, '#B9644A', 0.26],
    [-0.25, 1.88, '#66879A', 0.02],
  ];
  watchers.forEach(([x, z, col, ry], i) => {
    const f = makeCitizen(mats, 0.88 + (i % 2) * 0.07, col);
    g.add(f);
    reg.addFold(f, 'hingeX', 0.44 + i * 0.04, 0.34);
    actors.push({
      object: f,
      baseX: x,
      baseY: 0.02,
      baseZ: z,
      baseRotY: ry,
      baseScale: 1,
      phase: 1.0 + i * 1.3,
      walkRadiusX: 0.22,
      walkRadiusZ: 0.14,
      walkSpeed: 0.54,
      stepAmp: 0.032,
      swayAmp: 0.06,
      bowBias: -0.09, // looking upward at the soaring bird!
      bowAmp: 0.06,
      turnAmp: 0.28,
    });
  });

  return finalizeSpread('s7', g, reg, (fold, _lt, gt) => {
    birdObj.group.visible = fold > 0.3;
    // Wide graceful looping figure-8 soaring arc across the open sky
    birdObj.group.position.x = Math.sin(gt * 0.72) * 1.45;
    birdObj.group.position.y = 2.95 + Math.sin(gt * 1.44) * 0.42;
    birdObj.group.position.z = 0.28 + Math.cos(gt * 0.72) * 0.36;
    birdObj.group.rotation.y = Math.cos(gt * 0.72) * 0.65;
    const flap = Math.sin(gt * 5.8) * 0.48;
    birdObj.wingL.rotation.x = flap;
    birdObj.wingR.rotation.x = -flap;
    updateActors(actors, fold, gt);
  });
}

/**
 * Chapter 8 (224–250s): یاوران راه خدا
 * Calm garden colonnade; Jesus turns warmly left and right in the center while
 * the unnumbered circle of disciples gently step inward and sway/bow in harmony!
 */
function buildS8(mats: PaperMaterialLibrary): SpreadController {
  const g = new THREE.Group();
  const reg = createSpreadRegistry();
  const actors: ActorTrack[] = [];

  addSimpleTerrace(g, reg, mats, { width: 6.4, depth: 2.9, height: 0.32, z: -0.95 });
  addQuietFrame(g, reg, mats, [
    { kind: 'pine', x: -3.25, y: 0.32, z: -1.85, h: 3.1, col: '#84BAD2', seed: 801 },
    { kind: 'pine', x: 3.25, y: 0.32, z: -1.85, h: 3.1, col: '#95C4DA', seed: 802 },
    { kind: 'blossom', x: -3.55, y: 0.0, z: 0.72, h: 1.95, col: '#E59A79', seed: 803 },
    { kind: 'blossom', x: 3.55, y: 0.0, z: 0.72, h: 1.95, col: '#DA8666', seed: 804 },
  ]);

  const colonnade = createArchFacade(
    { width: 4.9, height: 1.68, cols: 5, rows: 1, color: PAPER_PALETTE.ivoryBright, parapet: true },
    mats,
  );
  colonnade.position.set(0, 0.32, -1.48);
  g.add(colonnade);
  reg.addFold(colonnade, 'hingeX', 0.14, 0.48);

  const jesus = createJesusFigure(mats, 1.16, PAPER_PALETTE.cloakSlate);
  g.add(jesus);
  reg.addFold(jesus, 'hingeX', 0.36, 0.4);
  actors.push({
    object: jesus,
    baseX: 0,
    baseY: 0.32,
    baseZ: -0.25,
    baseRotY: 0,
    baseScale: 1.16,
    phase: 0,
    walkRadiusX: 0.32,
    walkSpeed: 0.52,
    stepAmp: 0.026,
    swayAmp: 0.055,
    bowBias: 0.04,
    bowAmp: 0.055,
    turnAmp: 0.48,
  });

  // Unnumbered gentle semicircle of disciples (respecting Qur'anic open count)
  const spots: Array<[number, number, string]> = [
    [-2.15, 0.52, PAPER_PALETTE.ivory],
    [-1.25, 0.88, PAPER_PALETTE.cloakSlate],
    [-0.42, 1.12, PAPER_PALETTE.parchment],
    [0.52, 1.12, PAPER_PALETTE.ivoryBright],
    [1.35, 0.85, PAPER_PALETTE.oliveSoft],
    [2.15, 0.52, PAPER_PALETTE.cloakOchre],
  ];
  spots.forEach(([x, z, col], i) => {
    const p = createSculptedFigure(mats, {
      height: 1.05 + (i % 2) * 0.07,
      cloakHex: col,
      hatHex: PAPER_PALETTE.umberEdge,
    });
    g.add(p);
    reg.addFold(p, 'hingeX', 0.42 + i * 0.03, 0.36);
    actors.push({
      object: p,
      baseX: x,
      baseY: 0.02,
      baseZ: z,
      baseRotY: Math.atan2(-x, -0.25 - z),
      baseScale: 1,
      phase: i * 0.9,
      walkRadiusX: 0.18,
      walkRadiusZ: 0.22,
      walkSpeed: 0.58,
      stepAmp: 0.035,
      swayAmp: 0.06,
      bowBias: 0.06,
      bowAmp: 0.08,
      turnAmp: 0.18,
    });
  });

  const plaque = createCalligraphyPlaque('نَحْنُ أَنْصَارُ اللَّهِ', 'ما یاورانِ خداییم', mats, reg.textures, 2.28);
  plaque.position.set(0, 2.08, -1.32);
  g.add(plaque);
  reg.addFold(plaque, 'hingeX', 0.5, 0.36);

  return finalizeSpread('s8', g, reg, (fold, _lt, gt) => {
    updateActors(actors, fold, gt);
  });
}

/**
 * Chapter 9 (250–276s): سفرهٔ آسمانی
 * Serene open twilight garden centered purely on the wide horizontal draped Ma'ida table
 * descending smoothly while Jesus & 4 companions step gently closer & bow in gratitude.
 */
function buildS9(mats: PaperMaterialLibrary): SpreadController {
  const g = new THREE.Group();
  const reg = createSpreadRegistry();
  const actors: ActorTrack[] = [];

  addSimpleTerrace(g, reg, mats, { width: 6.4, depth: 2.9, height: 0.32, z: -0.9 });
  addQuietFrame(g, reg, mats, [
    { kind: 'ivory', x: -3.25, y: 0.32, z: -1.85, h: 4.1, rot: 0.1, seed: 901 },
    { kind: 'ivory', x: 3.25, y: 0.32, z: -1.85, h: 3.95, rot: -0.1, flip: true, seed: 902 },
    { kind: 'shrub', x: -2.95, y: 0.02, z: 1.05, h: 0.42, col: '#DF9170', seed: 903 },
    { kind: 'shrub', x: 2.95, y: 0.02, z: 1.05, h: 0.42, col: '#E8A484', seed: 904 },
  ]);

  const maida = createMaidaTable(mats);
  maida.group.position.set(0, 0.04, 0.45);
  g.add(maida.group);
  reg.addFold(maida.group, 'lift', 0.3, 0.4, 0.42);

  const plaque = createCalligraphyPlaque('مَائِدَةً مِنَ السَّمَاءِ', 'سفره‌ای از آسمان', mats, reg.textures, 2.38);
  plaque.position.set(0, 2.45, -1.25);
  g.add(plaque);
  reg.addFold(plaque, 'hingeX', 0.46, 0.36);

  const jesus = createJesusFigure(mats, 1.12, PAPER_PALETTE.cloakOchre);
  g.add(jesus);
  reg.addFold(jesus, 'hingeX', 0.36, 0.38);
  actors.push({
    object: jesus,
    baseX: 0,
    baseY: 0.32,
    baseZ: -0.45,
    baseRotY: 0,
    baseScale: 1.12,
    phase: 0.2,
    walkRadiusX: 0.18,
    walkSpeed: 0.46,
    stepAmp: 0.02,
    swayAmp: 0.048,
    bowBias: 0.07,
    bowAmp: 0.07,
    turnAmp: 0.22,
  });

  const companions: Array<[number, number, string, number]> = [
    [-2.05, 0.92, '#628194', 0.65],
    [-1.25, 1.52, '#ECE0C6', 0.42],
    [1.25, 1.52, '#B9644A', -0.42],
    [2.05, 0.92, '#91806B', -0.65],
  ];
  companions.forEach(([x, z, col, ry], i) => {
    const f = makeCitizen(mats, 0.92, col);
    g.add(f);
    reg.addFold(f, 'hingeX', 0.42 + i * 0.04, 0.34);
    actors.push({
      object: f,
      baseX: x,
      baseY: 0.02,
      baseZ: z,
      baseRotY: ry,
      baseScale: 1,
      phase: 1.0 + i * 1.15,
      walkRadiusX: 0.18,
      walkRadiusZ: 0.16,
      walkSpeed: 0.5,
      stepAmp: 0.03,
      swayAmp: 0.055,
      bowBias: 0.08,
      bowAmp: 0.08,
      turnAmp: 0.18,
    });
  });

  return finalizeSpread('s9', g, reg, (fold, _lt, gt) => {
    maida.descendingSpread.position.y = (Math.sin(gt * 0.85) * 0.5 + 0.5) * 0.38 * fold;
    updateActors(actors, fold, gt);
  });
}

/**
 * Chapter 10 (276–306s): خدا او را بالا برد
 * Pure hilltop concentric nested tunnel-book light arches; Jesus rises gently on the
 * luminous stepped cloud plinth while 4 calm observers sway softly gazing upward.
 */
function buildS10(mats: PaperMaterialLibrary): SpreadController {
  const g = new THREE.Group();
  const reg = createSpreadRegistry();
  const actors: ActorTrack[] = [];

  addSimpleTerrace(g, reg, mats, { width: 6.2, depth: 2.9, height: 0.32, z: -0.95 });
  addQuietFrame(g, reg, mats, [
    { kind: 'pine', x: -3.2, y: 0.32, z: -1.75, h: 3.1, col: '#84BAD2', seed: 1001 },
    { kind: 'pine', x: 3.2, y: 0.32, z: -1.75, h: 3.1, col: '#97C6DC', seed: 1002 },
    { kind: 'ivory', x: -3.95, y: 0.0, z: -0.5, h: 3.85, rot: 0.18, seed: 1003 },
    { kind: 'ivory', x: 3.95, y: 0.0, z: -0.5, h: 3.85, rot: -0.18, flip: true, seed: 1004 },
  ]);

  // Nested concentric tunnel-book light arches creating calm radiant sky depth
  const lightGroup = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const outerW = 3.55 - i * 0.38;
    const outerH = 4.35 - i * 0.22;
    const arch = new THREE.Shape();
    arch.moveTo(-outerW * 0.5, 0);
    arch.lineTo(-outerW * 0.5, outerH * 0.62);
    arch.absarc(0, outerH * 0.62, outerW * 0.5, Math.PI, 0, true);
    arch.lineTo(outerW * 0.5, 0);
    arch.closePath();

    if (i < 4) {
      const iw = outerW * 0.78;
      const ih = outerH * 0.84;
      const hole = new THREE.Path();
      hole.moveTo(-iw * 0.5, 0.08);
      hole.lineTo(-iw * 0.5, ih * 0.62);
      hole.absarc(0, ih * 0.62, iw * 0.5, Math.PI, 0, true);
      hole.lineTo(iw * 0.5, 0.08);
      hole.closePath();
      arch.holes.push(hole);
    }

    const col = i === 4 ? PAPER_PALETTE.lightGlow : i % 2 === 0 ? PAPER_PALETTE.ivoryBright : '#EFE0C1';
    const card = createCardstockMesh(arch, 0.055, col, mats, {
      emissive: i >= 2 ? PAPER_PALETTE.lightGlow : PAPER_PALETTE.ivory,
      emissiveIntensity: i === 4 ? 0.4 : 0.07 + i * 0.06,
      edgeLines: true,
    });
    card.position.set(0, 0.32, -0.45 - i * 0.22);
    lightGroup.add(card);
  }
  g.add(lightGroup);
  reg.addFold(lightGroup, 'scaleY', 0.24, 0.5);

  const cloudPlinth = createTerracePlatform(1.38, 0.72, 0.16, '#FFF5DC', mats, 0.35);
  cloudPlinth.position.set(0, 1.15, 0.05);
  g.add(cloudPlinth);

  const jesus = createJesusFigure(mats, 1.15, PAPER_PALETTE.ivoryBright);
  g.add(jesus);
  actors.push({
    object: jesus,
    baseX: 0,
    baseY: 1.31,
    baseZ: 0.05,
    baseRotY: Math.PI,
    baseScale: 1.15,
    phase: 0,
    stepAmp: 0,
    swayAmp: 0.04,
    bowAmp: 0.03,
    turnAmp: 0.14,
  });

  const plaque = createCalligraphyPlaque('بَلْ رَفَعَهُ اللَّهُ', 'بلکه خدا او را بالا برد', mats, reg.textures, 2.22);
  plaque.position.set(0, 0.04, 1.28);
  g.add(plaque);
  reg.addFold(plaque, 'hingeX', 0.48, 0.36);

  const observers: Array<[number, number, string, number]> = [
    [-2.15, 1.35, '#D2C0A0', 0.6],
    [-1.42, 1.65, '#66879A', 0.38],
    [1.42, 1.65, '#ECE0C6', -0.38],
    [2.15, 1.35, '#91806B', -0.6],
  ];
  observers.forEach(([x, z, col, ry], i) => {
    const f = makeCitizen(mats, 0.88, col);
    g.add(f);
    reg.addFold(f, 'hingeX', 0.44 + i * 0.04, 0.34);
    actors.push({
      object: f,
      baseX: x,
      baseY: 0.02,
      baseZ: z,
      baseRotY: ry,
      baseScale: 1,
      phase: 0.8 + i * 1.2,
      walkRadiusX: 0.14,
      walkRadiusZ: 0.1,
      walkSpeed: 0.45,
      stepAmp: 0.018,
      swayAmp: 0.05,
      bowBias: -0.1, // gently looking upward into the light
      bowAmp: 0.05,
      turnAmp: 0.18,
    });
  });

  return finalizeSpread('s10', g, reg, (fold, _lt, gt) => {
    const hover = (Math.sin(gt * 0.72) * 0.5 + 0.5) * 0.68 * fold;
    cloudPlinth.visible = fold > 0.3;
    cloudPlinth.position.y = 1.1 + hover;
    jesus.visible = fold > 0.3;
    actors[0].baseY = 1.26 + hover;
    updateActors(actors, fold, gt);
  });
}

/**
 * Chapter 11 (306–336s): آنچه به یاد می‌ماند
 * Airy closing keepsake garden framing the 3 memorable gifts clearly:
 * 1) «إِنِّي عَبْدُ اللَّهِ»  2) Mary gently tending the cradle  3) Clay bird on pedestal
 */
function buildS11(mats: PaperMaterialLibrary): SpreadController {
  const g = new THREE.Group();
  const reg = createSpreadRegistry();
  const actors: ActorTrack[] = [];

  addSimpleTerrace(g, reg, mats, { width: 6.8, depth: 2.9, height: 0.32, z: -0.95 });
  addQuietFrame(g, reg, mats, [
    { kind: 'ivory', x: -3.55, y: 0.32, z: -1.75, h: 3.9, rot: 0.15, seed: 1101 },
    { kind: 'ivory', x: 3.55, y: 0.32, z: -1.75, h: 3.9, rot: -0.15, flip: true, seed: 1102 },
    { kind: 'blossom', x: -3.35, y: 0.0, z: 0.9, h: 1.9, col: '#E8A484', seed: 1103 },
    { kind: 'blossom', x: 3.35, y: 0.0, z: 0.9, h: 1.9, col: '#DC8261', seed: 1104 },
  ]);

  const keepSpecs = [
    { x: -2.2, z: -0.68, rot: 0.28 },
    { x: 0, z: -1.08, rot: 0 },
    { x: 2.2, z: -0.68, rot: -0.28 },
  ];
  keepSpecs.forEach((k, i) => {
    const a = createArchFacade(
      {
        width: 1.72,
        height: i === 1 ? 2.55 : 2.05,
        cols: 1,
        hasPortal: true,
        color: PAPER_PALETTE.ivoryBright,
        recessColor: i === 1 ? PAPER_PALETTE.lightGlow : '#4E3926',
        parapet: true,
      },
      mats,
    );
    a.position.set(k.x, 0.32, k.z);
    a.rotation.y = k.rot;
    g.add(a);
    reg.addFold(a, 'hingeX', 0.14 + i * 0.05, 0.46);
  });

  // Keepsake 1: Key opening phrase
  const phrase = createCalligraphyPlaque('إِنِّي عَبْدُ اللَّهِ', 'من بندهٔ خدایم', mats, reg.textures, 1.72);
  phrase.position.set(-2.05, 0.04, 0.72);
  phrase.rotation.y = 0.24;
  g.add(phrase);
  reg.addFold(phrase, 'hingeX', 0.42, 0.36);

  // Keepsake 2: Mary tending the rocking cradle (well forward of terrace edge z=0.50)
  const mary = createMaryFigure(mats, 1.04);
  g.add(mary);
  reg.addFold(mary, 'hingeX', 0.38, 0.36);
  actors.push({
    object: mary,
    baseX: -0.46,
    baseY: 0.02,
    baseZ: 0.88,
    baseRotY: 0.4,
    baseScale: 1.04,
    phase: 0.3,
    walkRadiusX: 0.16,
    walkSpeed: 0.48,
    stepAmp: 0.02,
    swayAmp: 0.06,
    bowBias: 0.07,
    bowAmp: 0.065,
    turnAmp: 0.22,
  });

  const cradle = createCradle(mats, 0.96);
  cradle.position.set(0.35, 0.02, 0.92);
  g.add(cradle);
  reg.addFold(cradle, 'lift', 0.44, 0.36, 0.42);

  // Keepsake 3: Clay bird floating above clear pedestal
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.48, 0.56, 12),
    mats.paper(PAPER_PALETTE.parchment),
  );
  ped.position.set(2.12, 0.28, 0.82);
  g.add(ped);
  reg.addFold(ped, 'scaleY', 0.36, 0.36);

  const bird = createClayBird(mats, PAPER_PALETTE.terracottaLight);
  bird.group.position.set(2.12, 1.15, 0.82);
  bird.group.scale.setScalar(1.38);
  bird.group.rotation.y = -0.45;
  g.add(bird.group);

  // Crowning peace title centered above the middle arch
  const closingPlaque = createCalligraphyPlaque('سَلَامٌ عَلَيَّ', 'آنچه به یاد می‌ماند', mats, reg.textures, 2.08);
  closingPlaque.position.set(0, 1.85, -0.82);
  g.add(closingPlaque);
  reg.addFold(closingPlaque, 'hingeX', 0.5, 0.36);

  return finalizeSpread('s11', g, reg, (fold, _lt, gt) => {
    cradle.rotation.z = Math.sin(gt * 1.3) * 0.052 * fold;
    bird.group.visible = fold > 0.35;
    bird.group.position.y = 1.18 + Math.sin(gt * 1.7) * 0.16;
    bird.group.rotation.y = -0.45 + Math.sin(gt * 0.9) * 0.35;
    const flap = Math.sin(gt * 4.4) * 0.34;
    bird.wingL.rotation.x = flap;
    bird.wingR.rotation.x = -flap;
    updateActors(actors, fold, gt);
  });
}

export function buildAllSpreads(mats: PaperMaterialLibrary): SpreadController[] {
  return [
    buildS1(mats),
    buildS2(mats),
    buildS3(mats),
    buildS4(mats),
    buildS5(mats),
    buildS6(mats),
    buildS7(mats),
    buildS8(mats),
    buildS9(mats),
    buildS10(mats),
    buildS11(mats),
  ];
}
