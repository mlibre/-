import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  checkContinuity,
  elementFoldFactor,
  evaluatePageTurn,
  evaluatePuppetPose,
  pageLeafArcPoint,
  paperPopEase,
  Spring,
} from './motion.ts';
import { validateOutline } from './utils.ts';

test('evaluatePageTurn starts fully upright and ends on incoming spread', () => {
  const start = evaluatePageTurn(0, 1);
  assert.equal(start.outgoingFold, 1);
  assert.equal(start.incomingFold, 0);
  assert.equal(start.showIncoming, false);
  assert.equal(start.leafVisible, 0);

  const end = evaluatePageTurn(1, 1);
  assert.equal(end.outgoingFold, 0);
  assert.equal(end.incomingFold, 1);
  assert.equal(end.showIncoming, true);
  assert.equal(end.leafVisible, 0);
});

test('evaluatePageTurn prevents outgoing/incoming overlap at spine swap', () => {
  // Right before and at mid-turn, outgoing fold must be completely flattened
  const preSwap = evaluatePageTurn(0.46, 1);
  assert.equal(preSwap.outgoingFold, 0, 'outgoing spread should be flat before leaf crosses center');
  assert.equal(preSwap.incomingFold, 0, 'incoming spread should stay flat until leaf passes center');
  assert.ok(preSwap.leafCurl > 0.85, 'leaf should arch cleanly mid-flight');
  assert.equal(preSwap.leafVisible, 1);
});

test('evaluatePageTurn reverses leaf sweep for backward turn', () => {
  const fwdStart = evaluatePageTurn(0.15, 1);
  const bwdStart = evaluatePageTurn(0.15, -1);
  assert.ok(fwdStart.leafAngle < 0.2);
  assert.ok(bwdStart.leafAngle > Math.PI - 0.2);
});

test('evaluatePageTurn leaf angle is continuous without sudden jumps', () => {
  const samples: number[] = [];
  for (let i = 0; i <= 100; i++) {
    samples.push(evaluatePageTurn(i / 100, 1).leafAngle);
  }
  const res = checkContinuity(samples, 0.12);
  assert.equal(res.ok, true, `unexpected angle jump ${res.maxDelta} at index ${res.index}`);
});

test('elementFoldFactor cascades staggered delays cleanly within [0,1]', () => {
  assert.equal(elementFoldFactor(0, 0.4), 0);
  assert.equal(elementFoldFactor(1, 0.4), 1);
  const back = elementFoldFactor(0.4, 0.0, 0.5);
  const front = elementFoldFactor(0.4, 0.6, 0.5);
  assert.ok(back > front, 'earlier delayed elements should unfold before later foreground elements');
});

test('paperPopEase hits exact endpoints and stays bounded', () => {
  assert.equal(paperPopEase(0), 0);
  assert.equal(paperPopEase(1), 1);
  for (let i = 0; i <= 50; i++) {
    const v = paperPopEase(i / 50);
    assert.ok(v >= 0 && v <= 1.05, `out of range ease value: ${v}`);
  }
});

test('pageLeafArcPoint anchors cleanly at the book spine (u = 0)', () => {
  const p = pageLeafArcPoint(0, 5, Math.PI * 0.4, 0.9);
  assert.equal(p.x, 0);
  assert.equal(p.y, 0);
  const mid = pageLeafArcPoint(0.5, 5, Math.PI * 0.5, 1);
  assert.ok(mid.y > 2.5, 'mid-page should arch gracefully above spine');
});

test('Spring converges smoothly to target', () => {
  const s = new Spring(0, 90, 16);
  for (let i = 0; i < 120; i++) {
    s.step(1, 1 / 60);
  }
  assert.ok(Math.abs(s.value - 1) < 0.01);
});

test('validateOutline catches degenerate shapes and accepts valid contours', () => {
  assert.equal(validateOutline([{ x: 0, y: 0 }, { x: 1, y: 1 }]).valid, false);
  assert.equal(validateOutline([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }]).valid, false);
  const ok = validateOutline([
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 2, y: 3 },
    { x: 0, y: 3 },
  ]);
  assert.equal(ok.valid, true);
  assert.equal(ok.area, 6);
});

test('evaluatePuppetPose stays grounded, finite, and animated over time', () => {
  const p0 = evaluatePuppetPose(0, { walkRadiusX: 0.4, phase: 0.2, bowAmp: 0.08 });
  const p1 = evaluatePuppetPose(1.5, { walkRadiusX: 0.4, phase: 0.2, bowAmp: 0.08 });
  assert.ok(p0.stepBob >= 0 && p1.stepBob >= 0, 'stepBob must keep character grounded');
  assert.ok(Math.abs(p1.offsetX - p0.offsetX) > 0.05, 'walking character should move visibly');
  assert.ok(p1.breathScaleY > 0.95 && p1.breathScaleY < 1.05, 'breathing scale must stay subtle');
  assert.ok(Number.isFinite(p1.wingFlap) && Number.isFinite(p1.swayZ));

  const samples: number[] = [];
  for (let i = 0; i <= 100; i++) {
    samples.push(evaluatePuppetPose(i * 0.08, { walkRadiusX: 0.5 }).offsetX);
  }
  assert.equal(checkContinuity(samples, 0.05).ok, true, 'walk path must be smooth without jumps');
});

