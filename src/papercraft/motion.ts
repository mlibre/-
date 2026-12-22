import { clamp, lerp, smooth01, smootherstep } from './utils.ts';

/**
 * Pure pop-up book folding, page-turn kinematics, and tactile paper spring dynamics.
 * Decoupled from Three.js so it can be unit-tested directly with node:test.
 */

export interface PageTurnState {
  /** Normalized transition progress [0, 1] */
  progress: number;
  /** Outgoing spread erectness [0, 1] (collapses before leaf sweeps past center) */
  outgoingFold: number;
  /** Incoming spread erectness [0, 1] (springs open as leaf finishes settling) */
  incomingFold: number;
  /** Page leaf hinge rotation in radians [0 = flat right, PI = flat left] */
  leafAngle: number;
  /** Page leaf vertical bow/curl amount [0, 1] peaking at mid-turn */
  leafCurl: number;
  /** Visibility weight of the sweeping turning leaf [0, 1] */
  leafVisible: number;
  /** True once past the center crease where the displayed spread swaps */
  showIncoming: boolean;
}

/**
 * Evaluates seamless pop-up page-turn coupling for a forward turn (direction = 1)
 * or backward turn (direction = -1).
 *
 * Outgoing pop-ups fold completely flat into the base plate BEFORE the sweeping
 * curved cardstock leaf crosses the spine crease, preventing ugly clipping.
 * Once the leaf passes PI/2, the incoming spread unfolds cleanly with a crisp
 * staggered paper spring settle.
 */
export function evaluatePageTurn(rawProgress: number, direction: 1 | -1 = 1): PageTurnState {
  const p = clamp(rawProgress, 0, 1);

  // Outgoing spread collapses cleanly during [0.02, 0.44]
  const outCollapse = smootherstep((p - 0.02) / 0.42);
  const outgoingFold = 1 - outCollapse;

  // Incoming spread rises cleanly during [0.50, 0.96]
  const inRise = smootherstep((p - 0.50) / 0.46);
  const incomingFold = inRise;

  // Turning rag-paper leaf arcs across the spine during [0.14, 0.86]
  const leafT = smootherstep((p - 0.14) / 0.72);
  const forwardAngle = leafT * Math.PI;
  const leafAngle = direction === 1 ? forwardAngle : Math.PI - forwardAngle;

  // Natural paper arch/curl peaks mid-flight when bending over the gutter
  const leafCurl = Math.sin(leafT * Math.PI);

  // Smooth fade-in/out right as the leaf lifts from and settles onto the page stack
  const leafIn = smooth01((p - 0.08) / 0.10);
  const leafOut = 1 - smooth01((p - 0.84) / 0.12);
  const leafVisible = clamp(leafIn * leafOut, 0, 1);

  return {
    progress: p,
    outgoingFold,
    incomingFold,
    leafAngle,
    leafCurl,
    leafVisible,
    showIncoming: p >= 0.5,
  };
}

/**
 * Computes staggered erectness [0, 1] for an individual pop-up element so that
 * terraces, walls, towers, filigree trees, and figures cascade open smoothly
 * instead of popping flat-to-vertical in unison.
 */
export function elementFoldFactor(globalFold: number, delay: number, span = 0.55): number {
  const f = clamp(globalFold, 0, 1);
  if (f <= 0) return 0;
  if (f >= 1) return 1;
  const safeSpan = Math.max(0.05, span);
  const local = clamp((f - delay * (1 - safeSpan)) / safeSpan, 0, 1);
  return smootherstep(local);
}

/**
 * Tactile spring response simulating crisp cardstock settling upright with a
 * subtle damped bounce — zero rubbery overshoot.
 */
export function paperPopEase(t: number): number {
  const x = clamp(t, 0, 1);
  if (x === 0 || x === 1) return x;
  const base = smootherstep(x);
  const bounce = Math.sin(x * Math.PI * 2.2) * Math.exp(-5.2 * x) * 0.065;
  return clamp(base + bounce, 0, 1.045);
}

/**
 * Gentle ambient breath/sway for paper fronds, hanging ribbons, and filigree canopies.
 */
export function windSway(time: number, phase: number, amp = 0.025, speed = 0.9): number {
  return (
    Math.sin(time * speed + phase) * amp * 0.68 +
    Math.sin(time * speed * 1.93 + phase * 1.7) * amp * 0.32
  );
}

/**
 * Computes polar camera coordinates relative to a target anchor.
 */
export function polarCameraPos(
  target: { x: number; y: number; z: number },
  radius: number,
  azimuthRad: number,
  elevationRad: number,
): { x: number; y: number; z: number } {
  const cosE = Math.cos(elevationRad);
  return {
    x: target.x + radius * cosE * Math.sin(azimuthRad),
    y: target.y + radius * Math.sin(elevationRad),
    z: target.z + radius * cosE * Math.cos(azimuthRad),
  };
}

/**
 * Simple critically-damped 1D spring for interactive fold sliders and UI damping.
 */
export class Spring {
  value: number;
  velocity = 0;
  private readonly stiffness: number;
  private readonly damping: number;

  constructor(initial = 0, stiffness = 95, damping = 16) {
    this.value = initial;
    this.stiffness = stiffness;
    this.damping = damping;
  }

  step(target: number, dt: number): number {
    const safeDt = clamp(dt, 0, 0.05);
    const force = (target - this.value) * this.stiffness;
    const dampForce = -this.velocity * this.damping;
    this.velocity += (force + dampForce) * safeDt;
    this.value += this.velocity * safeDt;
    return this.value;
  }

  snap(val: number): void {
    this.value = val;
    this.velocity = 0;
  }
}

/**
 * Checks continuity across a sequence of numeric samples to guard against camera/fold pops.
 */
export function checkContinuity(samples: number[], maxJump: number): { ok: boolean; maxDelta: number; index: number } {
  let maxDelta = 0;
  let badIndex = -1;
  for (let i = 1; i < samples.length; i++) {
    const delta = Math.abs(samples[i] - samples[i - 1]);
    if (delta > maxDelta) {
      maxDelta = delta;
      badIndex = i;
    }
  }
  return {
    ok: maxDelta <= maxJump,
    maxDelta,
    index: badIndex,
  };
}

/**
 * Computes vertex height & horizontal curl for a curved turning book page leaf
 * across normalized span u ∈ [0, 1] from spine (0) to outer deckle edge (1).
 */
export function pageLeafArcPoint(
  u: number,
  radius: number,
  angleRad: number,
  curl: number,
): { x: number; y: number } {
  const s = clamp(u, 0, 1);
  // Subtle natural bend trailing behind the hinge direction
  const bendAngle = angleRad - Math.sin(s * Math.PI) * curl * 0.34;
  const dist = s * radius;
  // Gentle bow lifted upward slightly when curving over the spread
  const archLift = Math.sin(s * Math.PI) * curl * radius * 0.14;
  return {
    x: Math.cos(bendAngle) * dist,
    y: Math.sin(bendAngle) * dist + archLift,
  };
}

export function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return lerp(a, a + diff, t);
}

export interface PuppetPose {
  /** Horizontal offset along local walk axis (meters) */
  offsetX: number;
  /** Depth offset along local walk axis (meters) */
  offsetZ: number;
  /** Non-negative vertical step-bob keeping feet grounded at minimum */
  stepBob: number;
  /** Gentle breathing vertical scale multiplier near 1.0 */
  breathScaleY: number;
  /** Gentle lateral sway tilt around Z axis (radians) */
  swayZ: number;
  /** Forward/back lean or bow tilt around X axis (radians) */
  bowX: number;
  /** Smooth facing yaw turn around Y axis (radians) */
  turnY: number;
  /** Articulated wing flap rotation (radians) */
  wingFlap: number;
}

/**
 * Pure storybook paper-puppet motion evaluator. Produces continuous, organic,
 * gentle movement suitable for children's pop-up theater (gliding walks,
 * step-bobbing, breathing, nodding/bowing tilts, warm turns, and wing beats).
 */
export function evaluatePuppetPose(
  time: number,
  opts: {
    phase?: number;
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
  } = {},
): PuppetPose {
  const phase = opts.phase ?? 0;
  const walkSpeed = opts.walkSpeed ?? 0.55;
  const rx = opts.walkRadiusX ?? 0;
  const rz = opts.walkRadiusZ ?? 0;
  const isWalking = Math.abs(rx) > 0.001 || Math.abs(rz) > 0.001;

  const walkAngle = time * walkSpeed + phase;
  const offsetX = Math.sin(walkAngle) * rx;
  const offsetZ = (Math.cos(walkAngle * 0.8) - 1) * rz * 0.5;
  const stepFreq = isWalking ? 3.2 : 1.3;
  const stepAmp = opts.stepAmp ?? (isWalking ? 0.045 : 0.012);
  const stepBob = Math.abs(Math.sin(time * stepFreq + phase * 1.3)) * stepAmp;

  const breathScaleY = 1 + Math.sin(time * 1.65 + phase) * 0.016;
  const swayZ = Math.sin(time * 1.15 + phase * 1.1) * (opts.swayAmp ?? 0.055);
  const bowX =
    (opts.bowBias ?? 0) +
    Math.sin(time * 0.92 + phase * 0.7 + 0.5) * (opts.bowAmp ?? 0.05);
  const turnY = Math.sin(time * 0.68 + phase * 0.9) * (opts.turnAmp ?? 0.16);
  const wingFlap =
    Math.sin(time * (opts.wingSpeed ?? 2.3) + phase) * (opts.wingAmp ?? 0.24);

  return {
    offsetX,
    offsetZ,
    stepBob,
    breathScaleY,
    swayZ,
    bowX,
    turnY,
    wingFlap,
  };
}

