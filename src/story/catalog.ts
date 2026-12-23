import { CHAPTER_ARTWORK } from './artwork.ts';
import { CHAPTERS } from './chapters.ts';

export type StoryStatus = 'ready' | 'coming_soon';

export interface StoryEntry {
  id: string;
  titleFa: string;
  subtitleFa: string;
  arabicPhrase: string;
  status: StoryStatus;
  chapterCount: number;
  durationLabelFa: string;
  coverImage?: string;
  offlineNoteFa?: string;
  accentHex: string;
}

export const STORIES: StoryEntry[] = [
  {
    id: 'isa',
    titleFa: 'حضرت عیسی پسرِ مریم',
    subtitleFa: 'از گهواره‌ای که سخن گفت تا پرندهٔ گِلی و مهربانی با همه',
    arabicPhrase: '«سَلَامٌ عَلَيَّ يَوْمَ وُلِدْتُ»',
    status: 'ready',
    chapterCount: CHAPTERS.length,
    durationLabelFa: 'حدود ۵ دقیقه',
    coverImage: CHAPTER_ARTWORK.s1,
    offlineNoteFa: 'آماده و آفلاین (صوت ۹ از ۱۱ فصل ذخیره شده)',
    accentHex: '#F3C87B',
  },
  {
    id: 'younus',
    titleFa: 'حضرت یونس و دریای آرام',
    subtitleFa: 'قصهٔ دعا در تاریکی شب و بازگشت به نور',
    arabicPhrase: '«لَا إِلَٰهَ إِلَّا أَنْتَ»',
    status: 'coming_soon',
    chapterCount: 0,
    durationLabelFa: 'به‌زودی',
    accentHex: '#6BC2C8',
  },
  {
    id: 'nooh',
    titleFa: 'حضرت نوح و کشتیِ امید',
    subtitleFa: 'قصهٔ صبر، باران و شروع دوبارهٔ زندگی',
    arabicPhrase: '«سَلَامٌ عَلَىٰ نُوحٍ»',
    status: 'coming_soon',
    chapterCount: 0,
    durationLabelFa: 'به‌زودی',
    accentHex: '#8FB0C2',
  },
  {
    id: 'yousef',
    titleFa: 'حضرت یوسف و خوابِ ستاره‌ها',
    subtitleFa: 'قصهٔ بخشش، صبر و پیوندِ دوبارهٔ خانواده',
    arabicPhrase: '«إِنَّ رَبِّي لَطِيفٌ»',
    status: 'coming_soon',
    chapterCount: 0,
    durationLabelFa: 'به‌زودی',
    accentHex: '#E9956A',
  },
];
