import ch01 from '../assets/images/ch01_cradle_covered_1797892883081.jpg';
import ch02 from '../assets/images/ch02_sanctum_garden.jpg';
import ch02Intro from '../assets/images/ch02_intro_twilight.jpg';
import ch03 from '../assets/images/ch03_annunciation_covered_1797892883678.jpg';
import ch04 from '../assets/images/ch04_oasis_covered_v2_1797892900404.jpg';
import ch05 from '../assets/images/ch05_cradle_covered_1797892886429.jpg';
import ch06 from '../assets/images/ch06_prophetic_teaching_1797881573793.jpg';
import ch07 from '../assets/images/ch07_clay_bird_miracle_1797881593895.jpg';
import ch08 from '../assets/images/ch08_disciples_covered_1798023688727.jpg';
import ch09 from '../assets/images/ch09_heavenly_table_1797881596841.jpg';
import ch10 from '../assets/images/ch10_peaceful_ascension_1797881596111.jpg';
import ch11 from '../assets/images/ch11_lasting_memories_1797881598595.jpg';
import type { AtmosphereKind } from './chapters.ts';

/**
 * Static ES imports for all bespoke hand-painted storybook illustrations.
 * Bundled reliably by Vite for both development and production builds.
 */
export const CHAPTER_ARTWORK: Record<string, string> = {
  s1: ch01,
  s2: ch02,
  s3: ch03,
  s4: ch04,
  s5: ch05,
  s6: ch06,
  s7: ch07,
  s8: ch08,
  s9: ch09,
  s10: ch10,
  s11: ch11,
};

export interface ChapterSceneCue {
  key: string;
  src: string;
  fromProgress: number; // 0..1 inside chapter
  atmosphere?: AtmosphereKind;
}

/**
 * Multi-shot scene cues inside chapters where narration shifts clearly from one
 * setting or character moment to another (e.g. s2 twilight intro -> Zakariya entering).
 */
export const CHAPTER_SCENES: Record<string, ChapterSceneCue[]> = {
  s2: [
    { key: 's2:intro', src: ch02Intro, fromProgress: 0, atmosphere: 'stars' },
    { key: 's2:sanctum', src: ch02, fromProgress: 0.71, atmosphere: 'sunbeams' },
  ],
};

export function resolveChapterArtwork(
  chapterId: string,
  progress: number,
  fallbackAtmosphere: AtmosphereKind,
): { key: string; src: string; atmosphere: AtmosphereKind } {
  const cues = CHAPTER_SCENES[chapterId];
  if (!cues || cues.length === 0) {
    return { key: chapterId, src: CHAPTER_ARTWORK[chapterId], atmosphere: fallbackAtmosphere };
  }
  const p = Math.max(0, Math.min(1, progress));
  let active = cues[0];
  for (const cue of cues) {
    if (p >= cue.fromProgress) {
      active = cue;
    }
  }
  return {
    key: active.key,
    src: active.src,
    atmosphere: active.atmosphere ?? fallbackAtmosphere,
  };
}

