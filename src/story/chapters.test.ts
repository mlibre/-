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
  assert.ok(getCaptionForChapter(s5, 0).includes('شهر برگشت'));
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
      ch.narrationTtsFa,
      ...ch.captions.map((c) => c.text),
    ].join(' ');
    assert.equal(/دوازده|۱۲|صلیب/.test(blob), false, `unexpected restricted wording in ${ch.id}`);
  }
});

test('narrationTtsFa includes Persian/Arabic diacritics on all chapters and disambiguates homographs', () => {
  const harakatRe = /[\u064e\u064f\u0650\u0651\u0652]/;
  for (const ch of CHAPTERS) {
    assert.ok(ch.narrationTtsFa.length > 40, `missing narrationTtsFa in ${ch.id}`);
    assert.ok(harakatRe.test(ch.narrationTtsFa), `missing diacritics in ${ch.id}`);
  }
  assert.ok(CHAPTERS[0].narrationTtsFa.includes('عیسی پِسَرِ مَرْیَم'));
  assert.ok(CHAPTERS[10].narrationTtsFa.includes('عیسی پِسَرِ مَرْیَم'));
  assert.ok(CHAPTERS[0].narrationTtsFa.includes('پُرْسِتارِه'));
  assert.ok(CHAPTERS[2].narrationTtsFa.includes('پُرْسِتارِه'));
  assert.ok(CHAPTERS[6].narrationTtsFa.includes('گِلِ نَرْم'));
  assert.ok(CHAPTERS[6].narrationTtsFa.includes('پَر می‌کِشید'));
  assert.ok(CHAPTERS[8].narrationTtsFa.includes('سُفْرِه‌ای'));
  assert.ok(CHAPTERS[9].narrationTtsFa.includes('بالا بُرْد'));
  assert.ok(CHAPTERS[10].narrationTtsFa.includes('مِهْرِ'));
  assert.ok(CHAPTERS[10].narrationTtsFa.includes('پَرَنْدِهٔ کوچولویِ گِلی'));
  assert.ok(CHAPTERS[10].narrationTtsFa.includes('شَبِ شُما بِخَیْر و پُرْ اَز آرامِش'));
  for (const ch of CHAPTERS) {
    assert.equal(/بْنِ مَرْیَم|بن مریم/.test(ch.narrationTtsFa), false, `found بن مریم in ${ch.id}`);
    assert.equal(
      /دنباله‌دار|دُنْبالِه‌دار/.test(ch.narrationFa + ' ' + ch.narrationTtsFa),
      false,
      `found literal دنباله‌دار in ${ch.id}`,
    );
    assert.equal(
      /(?:^|[\s«(])(?:بِه|به)(?=$|[\s.,!؟؛»)])/.test(ch.narrationTtsFa),
      false,
      `found standalone بِه/به in ${ch.id} narrationTtsFa (use بِ instead)`,
    );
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

