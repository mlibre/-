import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CHAPTERS,
  STORY_DURATION_SEC,
  evaluateShotFrame,
  findChapterAtTime,
  getCaptionForChapter,
} from './chapters.ts';

test('chapters form a contiguous 0..336s timeline with unique IDs', () => {
  assert.equal(CHAPTERS.length, 11);
  assert.equal(CHAPTERS[0].start, 0);
  assert.equal(CHAPTERS[CHAPTERS.length - 1].end, STORY_DURATION_SEC);

  const ids = new Set<string>();
  for (let i = 0; i < CHAPTERS.length; i++) {
    const ch = CHAPTERS[i];
    assert.equal(ch.index, i);
    assert.equal(ids.has(ch.id), false);
    ids.add(ch.id);
    assert.equal(ch.duration, ch.end - ch.start);
    assert.ok(ch.duration > 0);
    if (i > 0) {
      assert.equal(ch.start, CHAPTERS[i - 1].end, `gap between ${CHAPTERS[i - 1].id} and ${ch.id}`);
    }
  }
});

test('findChapterAtTime maps boundary timestamps accurately', () => {
  assert.equal(findChapterAtTime(0).chapter.id, 's1');
  assert.equal(findChapterAtTime(19.99).chapter.id, 's1');
  assert.equal(findChapterAtTime(20).chapter.id, 's2');
  assert.equal(findChapterAtTime(336).chapter.id, 's11');
  assert.equal(findChapterAtTime(-5).chapter.id, 's1');
});

test('getCaptionForChapter selects active caption cue cleanly', () => {
  const s5 = CHAPTERS[4];
  assert.ok(getCaptionForChapter(s5, 0).includes('گهواره'));
  assert.ok(getCaptionForChapter(s5, 13).includes('إِنِّي عَبْدُ اللَّهِ'));
  assert.ok(getCaptionForChapter(s5, 28).includes('وَبَرّاً'));
});

test('religious fidelity copy guards: no fixed disciple count or cross references in captions or narration', () => {
  for (const ch of CHAPTERS) {
    const blob = [
      ch.titleFa,
      ch.subtitleFa,
      ch.arabicPhrase,
      ch.arabicMeaningFa,
      ch.narrationFa,
      ...ch.captions.map((c) => c.text),
    ].join(' ');
    assert.equal(/دوازده|۱۲|صلیب/.test(blob), false, `unexpected restricted wording in ${ch.id}`);
  }
});

test('evaluateShotFrame interpolates smoothly and clamps progress between 0 and 1', () => {
  const ch3 = CHAPTERS[2];
  const atStart = evaluateShotFrame(ch3, 0);
  const atMid = evaluateShotFrame(ch3, 0.5);
  const atEnd = evaluateShotFrame(ch3, 1);
  const underflow = evaluateShotFrame(ch3, -2);
  const overflow = evaluateShotFrame(ch3, 5);

  assert.equal(atStart.scale, ch3.shotStart.scale);
  assert.equal(atStart.x, ch3.shotStart.x);
  assert.equal(atEnd.scale, ch3.shotEnd.scale);
  assert.equal(atEnd.y, ch3.shotEnd.y);
  assert.equal(underflow.scale, atStart.scale);
  assert.equal(overflow.scale, atEnd.scale);
  assert.ok(atMid.scale > atStart.scale && atMid.scale < atEnd.scale);
});

