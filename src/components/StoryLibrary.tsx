import { BookOpen, Clock, Play, Sparkles, WifiOff } from 'lucide-react';
import { CHAPTER_ARTWORK } from '../story/artwork.ts';
import { STORIES, StoryEntry } from '../story/catalog.ts';

interface StoryLibraryProps {
  onSelectStory: (storyId: string) => void;
}

function toPersianDigits(val: number | string): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(val).replace(/\d/g, (d) => digits[Number(d)] ?? d);
}

export function StoryLibrary({ onSelectStory }: StoryLibraryProps) {
  const featured = STORIES.find((s) => s.status === 'ready') ?? STORIES[0];
  const upcoming = STORIES.filter((s) => s.status === 'coming_soon');

  return (
    <div
      dir="rtl"
      className="relative flex h-screen w-screen flex-col overflow-y-auto bg-[#07050a] font-persian text-[#f6ecd7]"
    >
      {/* Atmospheric softly dimmed backdrop from the featured hand-painted artwork */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <img
          src={featured.coverImage || CHAPTER_ARTWORK.s1}
          alt=""
          className="h-full w-full scale-105 object-cover opacity-26"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 90% 80% at 50% 22%, rgba(20,14,24,0.62) 0%, rgba(7,5,10,0.92) 68%, rgba(5,4,8,0.98) 100%)',
          }}
        />
      </div>

      {/* Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-between gap-6 px-5 py-7 sm:px-8 sm:py-10">
        {/* Header */}
        <header className="animate-fade-in-up flex flex-col items-center gap-2 text-center">
          <div className="flex items-center gap-2.5 text-xs font-medium text-[#f7dca2]/90">
            <BookOpen className="h-4 w-4 text-[#f3c87b]" />
            <span>مجموعهٔ قصه‌های شبانه برای کودکان و خانواده‌ها</span>
          </div>
          <h1
            className="font-arabic text-4xl font-bold leading-tight text-[#fff7e6] sm:text-5xl"
            style={{ textShadow: '0 4px 24px rgba(0,0,0,0.85)' }}
          >
            داستان‌های پیامبران
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[#f2e5cb]/82 sm:text-base">
            قصه‌های قرآنیِ مهربانی و نور، با نقاشی‌های دست‌ساز و صدای گرم گویندهٔ فارسی
          </p>
        </header>

        {/* Featured Story Card */}
        <main className="animate-fade-in-up flex flex-col gap-6">
          <button
            type="button"
            onClick={() => onSelectStory(featured.id)}
            className="group relative grid w-full overflow-hidden rounded-3xl border border-[#f3d89f]/35 bg-[#120d13]/82 text-right shadow-[0_24px_70px_rgba(0,0,0,0.68)] transition-all duration-300 hover:border-[#f3c87b]/70 hover:shadow-[0_24px_80px_rgba(243,200,123,0.18)] md:grid-cols-12 cursor-pointer"
          >
            {/* Cover painting */}
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-black md:col-span-7 md:aspect-auto md:min-h-[300px]">
              <img
                src={featured.coverImage}
                alt={featured.titleFa}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(to left, rgba(18,13,19,0.72) 0%, rgba(18,13,19,0.12) 45%, rgba(18,13,19,0) 100%)',
                }}
              />
              <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-[#120d10]/82 px-3 py-1 text-xs font-medium text-[#f8e1a9] border border-[#f3c87b]/40">
                <Sparkles className="h-3.5 w-3.5 text-[#f3c87b]" />
                <span>آمادهٔ پخش</span>
              </span>
            </div>

            {/* Info column */}
            <div className="flex flex-col justify-between gap-4 p-6 md:col-span-5 md:p-7">
              <div className="flex flex-col gap-2.5">
                <span className="font-arabic text-xl text-[#f7dca2]">{featured.arabicPhrase}</span>
                <h2 className="font-arabic text-3xl font-bold text-[#fff7e6] sm:text-[34px] leading-snug">
                  {featured.titleFa}
                </h2>
                <p className="text-sm leading-relaxed text-[#f2e5cb]/82">{featured.subtitleFa}</p>

                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#ecdab8]/80">
                  <span>{toPersianDigits(featured.chapterCount)} فصل مصور</span>
                  <span className="h-1 w-1 rounded-full bg-[#f3c87b]/60" />
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#f3c87b]/80" />
                    {featured.durationLabelFa}
                  </span>
                </div>

                {featured.offlineNoteFa && (
                  <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#6bc2c8]/30 bg-[#132226]/70 px-3 py-1 text-[11px] text-[#bfe8eb]">
                    <WifiOff className="h-3 w-3" />
                    <span>{featured.offlineNoteFa}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center">
                <span className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-l from-[#d9a24a] via-[#f1c772] to-[#e4b35d] px-7 py-3 text-sm font-semibold text-[#1a1207] shadow-[0_10px_28px_rgba(241,199,114,0.32)] transition-transform duration-200 group-hover:scale-[1.03]">
                  <Play className="h-4 w-4 fill-[#1a1207]" />
                  <span>شروع داستان با گوینده</span>
                </span>
              </div>
            </div>
          </button>

          {/* Upcoming Stories Row */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <span className="h-px flex-1 bg-gradient-to-l from-[#f3c87b]/30 to-transparent" />
              <span className="text-xs font-medium text-[#f3d89f]/80">قصه‌های بعدی در راه</span>
              <span className="h-px flex-1 bg-gradient-to-r from-[#f3c87b]/30 to-transparent" />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {upcoming.map((story: StoryEntry) => (
                <div
                  key={story.id}
                  aria-disabled="true"
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-[#f3d89f]/16 bg-[#110c12]/66 p-4 text-right opacity-85"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-arabic text-base"
                        style={{ color: story.accentHex }}
                      >
                        {story.arabicPhrase}
                      </span>
                      <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] text-[#e7d7ba]/80">
                        به‌زودی
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#fff3dc]">{story.titleFa}</h3>
                    <p className="text-xs leading-relaxed text-[#e7d7ba]/68">{story.subtitleFa}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>

        {/* Quiet footer */}
        <footer className="text-center text-[11px] text-[#e7d7ba]/55">
          طراحی‌شده برای تماشا و شنیدن آرام، بدون تبلیغ و بدون موسیقی پس‌زمینه
        </footer>
      </div>
    </div>
  );
}
