/**
 * Pure TypeScript chapter timeline, Persian narration scripts, Arabic Qur'anic
 * key phrases, cinematic Ken Burns camera shots, atmospheric particle moods,
 * and artwork paths for all 11 storybook film chapters.
 *
 * Kept free of image/Vite imports so node:test and server.ts can import directly.
 */

export const STORY_DURATION_SEC = 336;

export interface ChapterCaption {
  at: number; // local seconds inside chapter
  text: string;
}

export interface CameraKeyframe {
  scale: number;
  x: number; // percent pan offset (-8..8)
  y: number; // percent pan offset (-6..6)
}

export type AtmosphereKind = 'lanterns' | 'sunbeams' | 'stars' | 'oasis' | 'petals' | 'ascension';

export interface ChapterSpec {
  id: string;
  index: number; // 0..10
  start: number;
  end: number;
  duration: number;
  titleFa: string;
  subtitleFa: string;
  arabicPhrase: string;
  arabicMeaningFa: string;
  narrationFa: string;
  narrationTtsFa: string; // Full Persian & Arabic diacritics (اعراب) for accurate TTS pronunciation
  imageFile: string;
  atmosphere: AtmosphereKind;
  accentHex: string;
  shotStart: CameraKeyframe;
  shotEnd: CameraKeyframe;
  // Legacy lighting fields retained for compatibility
  keyColor: string;
  fillColor: string;
  keyIntensity: number;
  spotWarmth: number;
  captions: ChapterCaption[];
}

export const CHAPTERS: ChapterSpec[] = [
  {
    id: 's1',
    index: 0,
    start: 0,
    end: 20,
    duration: 20,
    titleFa: 'یک جمله، در گهواره',
    subtitleFa: 'آغازِ قصهٔ پیامبر مهربانی',
    arabicPhrase: 'إِنِّي عَبْدُ اللَّهِ',
    arabicMeaningFa: 'من بندهٔ خدایم',
    narrationFa:
      'سلام بچه‌های عزیز. قصهٔ امشبِ ما، قصهٔ پیامبر مهربانی و صلح است؛ حضرت عیسی بن مریم علیه‌السلام. داستان از یک شبِ آرام و پرستاره آغاز می‌شود؛ از جمله‌ای شیرین که هنوز در گهواره بر زبان آمد: «إِنِّي عَبْدُ اللَّهِ»؛ من بندهٔ خدایم.',
    narrationTtsFa:
      'سَلام بَچِّه‌هایِ عَزیز. قِصِّهٔ اِمْشَبِ ما، قِصِّهٔ پَیامْبَرِ مِهْرَبانی و صُلْح اَسْت؛ حَضْرَتِ عیسایِ بْنِ مَرْیَم عَلَیْهِ‌السَّلام. داسْتان اَز یِک شَبِ آرام و پُرْسِتارِه آغاز می‌شَوَد؛ اَز جُمْلِه‌ای شیرین کِه هَنوز دَر گَهْوارِه بَر زَبان آمَد: «إِنِّي عَبْدُ اللَّهِ»؛ مَن بَنْدِهٔ خُدایَم.',
    imageFile: 'ch01_cradle_covered_1797892883081.jpg',
    atmosphere: 'lanterns',
    accentHex: '#F3C87B',
    shotStart: { scale: 1.04, x: -1.5, y: 0.6 },
    shotEnd: { scale: 1.16, x: 2.2, y: -1.2 },
    keyColor: '#FFF0D4',
    fillColor: '#7C9CAE',
    keyIntensity: 2.35,
    spotWarmth: 1.0,
    captions: [
      { at: 0, text: 'قصهٔ امشبِ ما، قصهٔ پیامبر مهربانی و صلح است؛ حضرت عیسی بن مریم علیه‌السلام.' },
      { at: 9, text: 'از جمله‌ای آرام در گهواره آغاز می‌شود: «إِنِّي عَبْدُ اللَّهِ» — من بندهٔ خدایم.' },
    ],
  },
  {
    id: 's2',
    index: 1,
    start: 20,
    end: 50,
    duration: 30,
    titleFa: 'مادری پاک، نذری بزرگ',
    subtitleFa: 'محراب و آرامشِ عبادت',
    arabicPhrase: 'تَقَبَّلْ مِنِّي',
    arabicMeaningFa: 'این نذر را از من بپذیر',
    narrationFa:
      'سال‌ها پیش، مادری پاک به نام مریم در سایهٔ محراب با عشق و بندگی بزرگ می‌شد. مادرش از تهِ دل دعا کرده بود: خدایا، این نذر را از من بپذیر. هر بار که زکریا به محراب می‌آمد، نزد مریم سبدی از میوه‌های تازه و نورانی می‌دید و با لبخند از رحمتِ خدا شگفت‌زده می‌شد.',
    narrationTtsFa:
      'سالْها پیش، مادَری پاک بِه نامِ مَرْیَم دَر سایِهٔ مِحْراب با عِشْق و بَنْدِگی بُزُرْگ می‌شُد. مادَرَش اَز تَهِ دِل دُعا کَرْدِه بود: خُدایا، این نَذْر را اَز مَن بِپَذیر. هَر بار کِه زَکَرِیّا بِه مِحْراب می‌آمَد، نَزْدِ مَرْیَم سَبَدی اَز میوِه‌هایِ تازِه و نورانی می‌دید و با لَبْخَنْد اَز رَحْمَتِ خُدا شِگِفْت‌زَدِه می‌شُد.',
    imageFile: 'ch02_sanctuary_covered_1797892881917.jpg',
    atmosphere: 'sunbeams',
    accentHex: '#6BC2C8',
    shotStart: { scale: 1.03, x: -2.0, y: 0.5 },
    shotEnd: { scale: 1.14, x: 1.8, y: -0.8 },
    keyColor: '#FFECCE',
    fillColor: '#7596A8',
    keyIntensity: 2.3,
    spotWarmth: 0.96,
    captions: [
      { at: 0, text: 'مریم به نذرِ مادرش، در سایهٔ محراب با پاکی و عبادت پرورش یافت.' },
      { at: 13, text: 'هر بار که زکریا به محراب می‌آمد، نزد او روزیِ آماده و تازه می‌دید.' },
    ],
  },
  {
    id: 's3',
    index: 2,
    start: 50,
    end: 78,
    duration: 28,
    titleFa: 'بشارت فرزندی پاک',
    subtitleFa: 'پیکِ نور در شبِ پرستاره',
    arabicPhrase: 'هُوَ عَلَيَّ هَيِّنٌ',
    arabicMeaningFa: 'این کار بر من آسان است',
    narrationFa:
      'در یک شبِ ساکت و پرستاره، فرشته‌ای از نور پاک به سوی مریم آمد. مژده داد که خداوند به او فرزندی پاک و مبارک خواهد بخشید. مریم آرام پرسید: چگونه؟ و پاسخِ مهربان آمد: «هُوَ عَلَيَّ هَيِّنٌ»؛ برای خدایی که ستاره‌ها را آفرید، این کار بسیار آسان است.',
    narrationTtsFa:
      'دَر یِک شَبِ ساکِت و پُرْسِتارِه، فِرِشْتِه‌ای اَز نورِ پاک بِه سویِ مَرْیَم آمَد. مُژْدِه داد کِه خُداوَنْد بِه او فَرْزَنْدی پاک و مُبارَک خواهَد بَخْشید. مَرْیَم آرام پُرْسید: چِگونِه؟ و پاسُخِ مِهْرَبان آمَد: «هُوَ عَلَيَّ هَيِّنٌ»؛ بَرایِ خُدایی کِه سِتارِه‌ها را آفَرید، این کار بِسْیار آسان اَسْت.',
    imageFile: 'ch03_annunciation_covered_1797892883678.jpg',
    atmosphere: 'stars',
    accentHex: '#FFE4A3',
    shotStart: { scale: 1.12, x: -2.4, y: 0.4 },
    shotEnd: { scale: 1.2, x: 2.0, y: -0.6 },
    keyColor: '#FFF3DA',
    fillColor: '#86A8BA',
    keyIntensity: 2.45,
    spotWarmth: 1.05,
    captions: [
      { at: 0, text: 'در شبی آرام و پرستاره، فرشته‌ای از نور بشارتِ فرزندی پاک را به مریم رساند.' },
      { at: 13, text: 'پاسخ آمد: «هُوَ عَلَيَّ هَيِّنٌ» — این کار بر پروردگار آسان است.' },
    ],
  },
  {
    id: 's4',
    index: 3,
    start: 78,
    end: 108,
    duration: 30,
    titleFa: 'تولدی در تنهایی',
    subtitleFa: 'نخلِ مهربان و چشمهٔ زلال',
    arabicPhrase: 'لَا تَحْزَنِي',
    arabicMeaningFa: 'اندوه مخور',
    narrationFa:
      'مریم تنها زیرِ یک نخلِ بلند استراحت می‌کرد و دلش کمی غمگین بود. درست همان‌جا، صدای آرامشی از سوی خدا پیچید: «لَا تَحْزَنِي»؛ غم نخور مریم! چشمهٔ آبی زلال کنارِ پایش جوشید و نخلِ مهربان شاخه‌هایش را آرام تکان داد تا خرمای تازه و شیرین برای او بریزد.',
    narrationTtsFa:
      'مَرْیَم تَنْها زیرِ یِک نَخْلِ بُلَنْد اِسْتِراحَت می‌کَرْد و دِلَش کَمی غَمْگین بود. دُرُسْت هَمانْجا، صِدایِ آرامِشی اَز سویِ خُدا پیچید: «لَا تَحْزَنِي»؛ غَم نَخُور مَرْیَم! چِشْمِهٔ آبی زُلال کِنارِ پایَش جوشید و نَخْلِ مِهْرَبان شاخِه‌هایَش را آرام تِکان داد تا خُرْمایِ تازِه و شیرین بَرایِ او بِریزَد.',
    imageFile: 'ch04_oasis_covered_v2_1797892900404.jpg',
    atmosphere: 'oasis',
    accentHex: '#F29B72',
    shotStart: { scale: 1.04, x: -2.0, y: -1.0 },
    shotEnd: { scale: 1.15, x: 2.4, y: 1.0 },
    keyColor: '#FFE9C6',
    fillColor: '#789BAE',
    keyIntensity: 2.28,
    spotWarmth: 0.94,
    captions: [
      { at: 0, text: 'در تنهاییِ زیرِ نخل، آرامشی از سوی خدا فرود آمد: «لَا تَحْزَنِي» — اندوه مخور.' },
      { at: 14, text: 'چشمه‌ای زلال جوشید و نخلِ مهربان رطبِ تازه و شیرین فروریخت.' },
    ],
  },
  {
    id: 's5',
    index: 4,
    start: 108,
    end: 144,
    duration: 36,
    titleFa: 'سخن در گهواره',
    subtitleFa: 'معجزهٔ نخستینِ مهربانی',
    arabicPhrase: 'وَجَعَلَنِي نَبِيّاً',
    arabicMeaningFa: 'و مرا پیامبر قرار داد',
    narrationFa:
      'وقتی مریم با نوزادِ کوچکش به میانِ مردم بازگشت، همه متعجب شدند. مریم با آرامش به گهواره اشاره کرد. ناگهان نوزاد با اذنِ خدا لب به سخن گشود و گفت: من بندهٔ خدایم؛ خدا به من کتاب داده و مرا پیامبر و مهربان به مادرم قرار داده است.',
    narrationTtsFa:
      'وَقْتی مَرْیَم با نُوْزادِ کوچَکَش بِه مِیانِ مَرْدُم بازْگَشْت، هَمِه مُتِعَجِّب شُدَند. مَرْیَم با آرامِش بِه گَهْوارِه اِشارِه کَرْد. ناگَهان نُوْزاد با اِذْنِ خُدا لَب بِه سُخَن گُشود و گُفْت: مَن بَنْدِهٔ خُدایَم؛ خُدا بِه مَن کِتاب دادِه و مَرا پَیامْبَر و مِهْرَبان بِه مادَرَم قَرار دادِه اَسْت.',
    imageFile: 'ch05_cradle_covered_1797892886429.jpg',
    atmosphere: 'petals',
    accentHex: '#F4C97A',
    shotStart: { scale: 1.03, x: 1.8, y: 0.6 },
    shotEnd: { scale: 1.16, x: -1.2, y: -0.6 },
    keyColor: '#FFF1D6',
    fillColor: '#7696A8',
    keyIntensity: 2.38,
    spotWarmth: 1.02,
    captions: [
      { at: 0, text: 'مریم با نوزاد به میان مردم بازگشت و با آرامش به گهواره اشاره کرد.' },
      { at: 11, text: 'نوزاد به اذن خدا سخن گفت: «إِنِّي عَبْدُ اللَّهِ» — من بندهٔ خدایم.' },
      { at: 22, text: '«وَجَعَلَنِي نَبِيّاً، وَبَرّاً بِوَالِدَتِي» — مرا پیامبر و نیکوکار به مادرم قرار داد.' },
    ],
  },
  {
    id: 's6',
    index: 5,
    start: 144,
    end: 174,
    duration: 30,
    titleFa: 'آغاز پیامبری',
    subtitleFa: 'انجیل و پیامِ روشنایی',
    arabicPhrase: 'اسْمُهُ أَحْمَدُ',
    arabicMeaningFa: 'بشارت پیامبر پسین',
    narrationFa:
      'وقتی عیسی بزرگ شد، با کتابِ نورانیِ انجیل مردم را به مهربانی، بخشش و پرستشِ خدای یگانه دعوت کرد. بچه‌ها و بزرگ‌ترها کنارِ درختانِ زیتون می‌نشستند و با شوق به سخنانِ آرامش‌بخشی گوش می‌دادند. او همچنین مژده داد که پس از خودش، پیامبری مهربان به نامِ احمد خواهد آمد.',
    narrationTtsFa:
      'وَقْتی عیسی بُزُرْگ شُد، با کِتابِ نورانیِ اِنْجیل، مَرْدُم را بِه مِهْرَبانی، بَخْشِش و پَرَسْتِشِ خُدایِ یِگانِه دَعْوَت کَرْد. بَچِّه‌ها و بُزُرْگْتَرها کِنارِ دِرَخْتانِ زَیْتون می‌نِشَسْتَند و با شَوْق بِه سُخَنانِ آرامِش‌بَخْشی گوش می‌دادَند. او هَمْچِنین مُژْدِه داد کِه پَس اَز خُودَش، پَیامْبَری مِهْرَبان بِه نامِ اَحْمَد خواهَد آمَد.',
    imageFile: 'ch06_prophetic_teaching_1797881573793.jpg',
    atmosphere: 'sunbeams',
    accentHex: '#F2C36B',
    shotStart: { scale: 1.04, x: -2.2, y: 0.3 },
    shotEnd: { scale: 1.15, x: 2.0, y: -0.5 },
    keyColor: '#FFEFD1',
    fillColor: '#7391A4',
    keyIntensity: 2.32,
    spotWarmth: 0.98,
    captions: [
      { at: 0, text: 'عیسی علیه‌السلام رسالت را با کتابِ هدایت و نور آغاز کرد: انجیل.' },
      { at: 14, text: 'مردم را به بندگیِ خدای یگانه فراخواند و به پیامبری پس از خود، احمد، بشارت داد.' },
    ],
  },
  {
    id: 's7',
    index: 6,
    start: 174,
    end: 224,
    duration: 50,
    titleFa: 'معجزات به اذن خدا',
    subtitleFa: 'پرندهٔ گِلی و رحمتِ بی‌کران',
    arabicPhrase: 'بِإِذْنِ اللَّهِ',
    arabicMeaningFa: 'همه به اذنِ خدا',
    narrationFa:
      'عیسی از گِلِ نرم، شکلِ یک پرندهٔ کوچک می‌ساخت و به اذنِ خدا در آن می‌دمید؛ پرنده جان می‌گرفت و جلوی چشمانِ شادِ بچه‌ها به سوی آسمان پر می‌کشید! او بیماران و نابینایان را با لطف و رحمت شفا می‌داد و همیشه با فروتنی می‌گفت: همهٔ این‌ها فقط به اذنِ خداست.',
    narrationTtsFa:
      'عیسی اَز گِلِ نَرْم، شِکْلِ یِک پَرَنْدِهٔ کوچَک می‌ساخْت و بِه اِذْنِ خُدا دَر آن می‌دَمید؛ پَرَنْدِه جان می‌گِرِفْت و جِلُویِ چَشْمانِ شادِ بَچِّه‌ها بِه سویِ آسِمان پَر می‌کِشید! او بیماران و نابینایان را با لُطْف و رَحْمَت شِفا می‌داد و هَمیشِه با فُروتَنی می‌گُفْت: هَمِهٔ این‌ها فَقَط بِه اِذْنِ خُداسْت.',
    imageFile: 'ch07_clay_bird_miracle_1797881593895.jpg',
    atmosphere: 'petals',
    accentHex: '#E9956A',
    shotStart: { scale: 1.04, x: -2.0, y: 1.0 },
    shotEnd: { scale: 1.17, x: 2.2, y: -1.6 },
    keyColor: '#FFF2D8',
    fillColor: '#81A3B5',
    keyIntensity: 2.42,
    spotWarmth: 1.04,
    captions: [
      { at: 0, text: 'پرنده‌ای از گِل می‌ساخت و به اذنِ خدا جان می‌گرفت و شادمان پر می‌کشید.' },
      { at: 16, text: 'بیماران و نابینایان را با رحمت شفا می‌داد و می‌گفت: همه «بِإِذْنِ اللَّهِ» است.' },
      { at: 33, text: 'همهٔ نشانه‌ها برای این بود که دل‌ها به خدای مهربان نزدیک‌تر شوند.' },
    ],
  },
  {
    id: 's8',
    index: 7,
    start: 224,
    end: 250,
    duration: 26,
    titleFa: 'یاوران راه خدا',
    subtitleFa: 'حواریونِ همدل و مهربان',
    arabicPhrase: 'نَحْنُ أَنْصَارُ اللَّهِ',
    arabicMeaningFa: 'ما یاورانِ خداییم',
    narrationFa:
      'یک عصرِ روشن زیرِ طاق‌های زیتون، عیسی با مهربانی پرسید: چه کسانی در راهِ خدا یاورِ من‌اند؟ گروهی از دوست‌دارانش دست بر دل گذاشتند و یک‌صدا گفتند: «نَحْنُ أَنْصَارُ اللَّهِ»؛ ما یاورانِ خداییم و در راهِ نیکی کنارِ تو می‌مانیم.',
    narrationTtsFa:
      'یِک عَصْرِ رَوْشَن زیرِ طاقْهایِ زَیْتون، عیسی با مِهْرَبانی پُرْسید: چِه کَسانی دَر راهِ خُدا یاوَرِ مَن‌اَند؟ گُروهی اَز دوستْدارانَش دَسْت بَر دِل گُذاشْتَند و یِک‌صِدا گُفْتَند: «نَحْنُ أَنْصَارُ اللَّهِ»؛ ما یاوَرانِ خُداییم و دَر راهِ نیکی کِنارِ تُو می‌مانیم.',
    imageFile: 'ch08_faithful_disciples_1797881595316.jpg',
    atmosphere: 'lanterns',
    accentHex: '#EFC27B',
    shotStart: { scale: 1.06, x: -1.6, y: 0.4 },
    shotEnd: { scale: 1.15, x: 1.6, y: -0.4 },
    keyColor: '#FFECD0',
    fillColor: '#7596A8',
    keyIntensity: 2.28,
    spotWarmth: 0.96,
    captions: [
      { at: 0, text: 'عیسی پرسید: چه کسانی در راهِ خدا یاورِ من‌اند؟' },
      { at: 12, text: 'همه دست بر دل نهادند: «نَحْنُ أَنْصَارُ اللَّهِ» — ما یاورانِ خداییم.' },
    ],
  },
  {
    id: 's9',
    index: 8,
    start: 250,
    end: 276,
    duration: 26,
    titleFa: 'سفرهٔ آسمانی',
    subtitleFa: 'نشانهٔ آرامش و شکرگزاری',
    arabicPhrase: 'مَائِدَةً مِنَ السَّمَاءِ',
    arabicMeaningFa: 'سفره‌ای از آسمان',
    narrationFa:
      'یارانش برای آرامشِ بیشترِ دل‌هایشان، از او خواستند دعا کند سفره‌ای از آسمان فرود آید. عیسی دست به دعا برداشت و در دلِ شبِ پرستاره، میانِ نورِ طلایی و سکوت، سفره‌ای آرام از آسمان فرود آمد تا نشانهٔ شکر، ایمان و برکت باشد.',
    narrationTtsFa:
      'یارانَش بَرایِ آرامِشِ بیشْتَرِ دِلْهایِشان، اَز او خواستَند دُعا کُنَد سُفْرِه‌ای اَز آسِمان فُرود آیَد. عیسی دَسْت بِه دُعا بَرْداشْت و دَر دِلِ شَبِ پُرْسِتارِه، مِیانِ نورِ طَلایی و سُکوت، سُفْرِه‌ای آرام اَز آسِمان فُرود آمَد تا نِشانِهٔ شُکْر، ایمان و بَرَکَت باشَد.',
    imageFile: 'ch09_heavenly_table_1797881596841.jpg',
    atmosphere: 'stars',
    accentHex: '#F3D492',
    shotStart: { scale: 1.04, x: 0, y: -2.0 },
    shotEnd: { scale: 1.16, x: 0, y: 1.2 },
    keyColor: '#FFF1D7',
    fillColor: '#7F9FB2',
    keyIntensity: 2.34,
    spotWarmth: 1.0,
    captions: [
      { at: 0, text: 'یارانش برای اطمینانِ دل، خواهانِ سفره‌ای از آسمان شدند.' },
      { at: 12, text: 'سفره در سکوت و نور فرود آمد تا مایهٔ شکر، ایمان و آرامشِ دل‌ها باشد.' },
    ],
  },
  {
    id: 's10',
    index: 9,
    start: 276,
    end: 306,
    duration: 30,
    titleFa: 'خدا او را بالا برد',
    subtitleFa: 'عروجِ آرام در میانِ نور',
    arabicPhrase: 'بَلْ رَفَعَهُ اللَّهُ',
    arabicMeaningFa: 'بلکه خدا او را به سوی خود بالا برد',
    narrationFa:
      'وقتی عده‌ای می‌خواستند به او آسیب برسانند، خدای مهربان پیامبرش را تنها نگذاشت. بی‌هیچ ترس و هراسی، پرتوهای طلایی ابرها را شکافت و قرآن با آرامش به ما می‌گوید: «بَلْ رَفَعَهُ اللَّهُ إِلَيْهِ»؛ بلکه خدا او را با عزت به سوی خود بالا برد.',
    narrationTtsFa:
      'وَقْتی عِدِّه‌ای می‌خواستَند بِه او آسیب بِرِسانَند، خُدایِ مِهْرَبان پَیامْبَرَش را تَنْها نَگُذاشْت. بی‌هیچ تَرْس و هَراسی، پَرْتُوهایِ طَلایی اَبْرها را شِکافْت و قُرْآن با آرامِش بِه ما می‌گویَد: «بَلْ رَفَعَهُ اللَّهُ إِلَيْهِ»؛ بَلْکِه خُدا او را با عِزَّت بِه سویِ خُود بالا بُرْد.',
    imageFile: 'ch10_peaceful_ascension_1797881596111.jpg',
    atmosphere: 'ascension',
    accentHex: '#FFE8AD',
    shotStart: { scale: 1.04, x: 0, y: 1.8 },
    shotEnd: { scale: 1.16, x: 0, y: -2.2 },
    keyColor: '#FFF5E0',
    fillColor: '#8FB0C2',
    keyIntensity: 2.52,
    spotWarmth: 1.08,
    captions: [
      { at: 0, text: 'بر فرازِ تپه‌ای آرام، بی‌هیچ هراسی، نورِ آسمان بر او گسترده شد.' },
      { at: 14, text: 'قرآن می‌فرماید: «بَلْ رَفَعَهُ اللَّهُ إِلَيْهِ» — بلکه خدا او را به سوی خود بالا برد.' },
    ],
  },
  {
    id: 's11',
    index: 10,
    start: 306,
    end: 336,
    duration: 30,
    titleFa: 'آنچه به یاد می‌ماند',
    subtitleFa: 'بندگی، مهرِ مادر، پرندهٔ گِلی',
    arabicPhrase: 'سَلَامٌ عَلَيَّ',
    arabicMeaningFa: 'سلام بر او روزی که زاده شد',
    narrationFa:
      'کتابِ قصهٔ ما آرام بسته می‌شود، اما سه یادگاریِ قشنگ همیشه در دلِ ما می‌ماند: بندگیِ خدای یگانه، مهرِ بی‌اندازه به مادر، و پرندهٔ کوچکِ گِلی که با اذنِ خدا پرواز کرد. سلام و درود بر حضرت عیسی بن مریم علیه‌السلام. شبِ شما به‌خیر و پر از آرامش.',
    narrationTtsFa:
      'کِتابِ قِصِّهٔ ما آرام بَسْتِه می‌شَوَد، اَمّا سِه یادِگاریِ قَشَنگ هَمیشِه دَر دِلِ ما می‌مانَد: بَنْدِگیِ خُدایِ یِگانِه، مِهْرِ بی‌اَنْدازِه بِه مادَر، و پَرَنْدِهٔ کوچَکِ گِلی کِه با اِذْنِ خُدا پَرْواز کَرْد. سَلام و دُرود بَر حَضْرَتِ عیسایِ بْنِ مَرْیَم عَلَیْهِ‌السَّلام. شَبِ شُما بِخَیْر و پُرْ اَز آرامِش.',
    imageFile: 'ch11_lasting_memories_1797881598595.jpg',
    atmosphere: 'lanterns',
    accentHex: '#F5CB7F',
    shotStart: { scale: 1.03, x: -1.4, y: 0.4 },
    shotEnd: { scale: 1.12, x: 1.4, y: -0.6 },
    keyColor: '#FFEED0',
    fillColor: '#7C9CAE',
    keyIntensity: 2.26,
    spotWarmth: 0.98,
    captions: [
      { at: 0, text: 'سه یادگاری همیشه در دل می‌ماند: بندگیِ خدا، مهرِ مادر، و پرندهٔ گِلی.' },
      { at: 14, text: 'سلام و درود بر حضرت عیسی بن مریم علیه‌السلام: «سَلَامٌ عَلَيَّ».' },
    ],
  },
];

export type CameraPresetId = 'hero' | 'close' | 'aerial' | 'reading';

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'hero', label: 'Hero', position: [0.55, 5.15, 19.2], target: [0.0, 1.95, -0.15] },
  { id: 'close', label: 'Stage', position: [1.15, 2.95, 10.6], target: [0.0, 1.5, 0.1] },
  { id: 'aerial', label: 'Overview', position: [0.0, 12.6, 13.8], target: [0.0, 0.9, -0.15] },
  { id: 'reading', label: 'Side', position: [-11.5, 4.75, 13.5], target: [0.0, 1.75, -0.1] },
];

export function findChapterAtTime(timeSec: number): { chapter: ChapterSpec; localTime: number } {
  const clamped = Math.max(0, Math.min(STORY_DURATION_SEC - 0.001, timeSec));
  for (const ch of CHAPTERS) {
    if (clamped >= ch.start && clamped < ch.end) {
      return { chapter: ch, localTime: clamped - ch.start };
    }
  }
  const last = CHAPTERS[CHAPTERS.length - 1];
  return { chapter: last, localTime: last.duration };
}

export function getCaptionForChapter(chapter: ChapterSpec, localTime: number): string {
  let chosen = chapter.captions[0]?.text ?? '';
  for (const cap of chapter.captions) {
    if (localTime >= cap.at) {
      chosen = cap.text;
    }
  }
  return chosen;
}

/**
 * Pure smooth camera pan/zoom interpolation for each chapter's Ken Burns film shot.
 */
export function evaluateShotFrame(
  chapter: ChapterSpec,
  progress: number,
): CameraKeyframe {
  const t = Math.max(0, Math.min(1, progress));
  // Smooth cinematic ease-in-out
  const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  return {
    scale: chapter.shotStart.scale + (chapter.shotEnd.scale - chapter.shotStart.scale) * eased,
    x: chapter.shotStart.x + (chapter.shotEnd.x - chapter.shotStart.x) * eased,
    y: chapter.shotStart.y + (chapter.shotEnd.y - chapter.shotStart.y) * eased,
  };
}
