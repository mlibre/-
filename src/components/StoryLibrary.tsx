import { useEffect, useState } from 'react';
import { BookOpen, Check, ChevronLeft, ChevronRight, Clock, ExternalLink, Play, Settings, Sparkles, X } from 'lucide-react';
import { CHAPTER_ARTWORK } from '../story/artwork.ts';
import { STORIES, StoryEntry } from '../story/catalog.ts';
import { toPersianDigits } from '../story/format.ts';
import { VOICE_OPTIONS, VoiceId } from '../story/narrator.ts';

const AUTHORITATIVE_SOURCES: { titleFa: string; url?: string; domain?: string }[] = [
  {
    titleFa: 'پایگاه جامع قرآن مکارم شیرازی',
    url: 'https://quran.makarem.ir',
    domain: 'quran.makarem.ir',
  },
  {
    titleFa: 'دفتر حفظ و نشر آثار مقام معظم رهبری',
    url: 'https://farsi.khamenei.ir',
    domain: 'farsi.khamenei.ir',
  },
  {
    titleFa: 'ویکی‌فقه',
    url: 'https://fa.wikifeqh.ir/',
    domain: 'fa.wikifeqh.ir',
  },
  {
    titleFa: 'ویکی‌شیعه',
    url: 'https://fa.wikishia.net',
    domain: 'fa.wikishia.net',
  },
];

interface StoryLibraryProps {
  voiceId: VoiceId;
  onChangeVoice: (voice: VoiceId) => void;
  onSelectStory: (storyId: string) => void;
}

export function StoryLibrary({ voiceId, onChangeVoice, onSelectStory }: StoryLibraryProps) {
  const [showSettings, setShowSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'main' | 'sources'>('main');
  const featured = STORIES.find((s) => s.status === 'ready') ?? STORIES[0];
  const upcoming = STORIES.filter((s) => s.status === 'coming_soon');

  const openSettings = () => {
    if (window.history.state?.screen !== 'settings') {
      window.history.pushState({ screen: 'settings' }, '');
    }
    setSettingsTab('main');
    setShowSettings(true);
  };

  const openSources = () => {
    if (window.history.state?.screen !== 'sources') {
      window.history.pushState({ screen: 'sources' }, '');
    }
    setSettingsTab('sources');
  };

  const closeSources = () => {
    if (window.history.state?.screen === 'sources') {
      window.history.back();
    } else {
      setSettingsTab('main');
    }
  };

  const closeSettings = () => {
    const screen = window.history.state?.screen;
    if (screen === 'sources') {
      window.history.go(-2);
    } else if (screen === 'settings') {
      window.history.back();
    } else {
      setShowSettings(false);
      setSettingsTab('main');
    }
  };

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const screen = (e.state as { screen?: string } | null)?.screen;
      if (screen === 'sources') {
        setShowSettings(true);
        setSettingsTab('sources');
      } else if (screen === 'settings') {
        setShowSettings(true);
        setSettingsTab('main');
      } else {
        setShowSettings(false);
        setSettingsTab('main');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!showSettings) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (settingsTab === 'sources') {
          closeSources();
        } else {
          closeSettings();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showSettings, settingsTab]);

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
        {/* Header with subtle app settings button */}
        <header className="animate-fade-in-up relative flex flex-col items-center gap-2 text-center">
          <div className="flex w-full justify-end sm:pointer-events-none sm:absolute sm:inset-x-0 sm:top-0">
            <button
              type="button"
              onClick={openSettings}
              aria-label="تنظیمات"
              title="تنظیمات"
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[#f3d89f]/28 bg-[#120d13]/78 px-3.5 py-2 text-xs font-medium text-[#f5e8cf] transition-colors hover:border-[#f3c87b]/65 hover:bg-[#1e151d]/90 cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5 text-[#f3c87b]" />
              <span>تنظیمات</span>
            </button>
          </div>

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
              </div>

              <div className="flex items-center">
                <span className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-l from-[#d9a24a] via-[#f1c772] to-[#e4b35d] px-7 py-3 text-sm font-semibold text-[#1a1207] shadow-[0_10px_28px_rgba(241,199,114,0.32)] transition-transform duration-200 group-hover:scale-[1.03]">
                  <Play className="h-4 w-4 fill-[#1a1207]" />
                  <span>دیدن داستان</span>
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
          طراحی‌شده برای تماشا و شنیدن، بدون تبلیغ و بدون موسیقی پس‌زمینه
        </footer>
      </div>

      {/* App Settings Modal — voice choice lives ONLY here */}
      {showSettings && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050307]/78 p-4 backdrop-blur-md"
          onClick={closeSettings}
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-title"
        >
          <div
            className="animate-fade-in-up w-full max-w-md rounded-2xl border border-[#f3d89f]/30 bg-[#120d13] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.82)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#f3d89f]/15 pb-3">
              <div className="flex items-center gap-2">
                {settingsTab === 'sources' && (
                  <button
                    type="button"
                    onClick={closeSources}
                    aria-label="بازگشت به تنظیمات"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#f3c87b] hover:bg-white/10 cursor-pointer"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                )}
                <div>
                  <h2 id="settings-title" className="text-base font-semibold text-[#fff4de]">
                    {settingsTab === 'sources' ? 'منابع داستان‌ها' : 'تنظیمات اپلیکیشن'}
                  </h2>
                  <p className="text-xs text-[#e7d7ba]/68">
                    {settingsTab === 'sources'
                      ? 'منابع معتبر محتوای قرآنی و تاریخی داستان‌ها'
                      : 'انتخاب صدای گویندهٔ داستان‌ها'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeSettings}
                aria-label="بستن تنظیمات"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#f3e6cb] hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {settingsTab === 'main' ? (
              <>
                <div className="flex flex-col gap-2.5">
                  {VOICE_OPTIONS.map((option) => {
                    const selected = option.id === voiceId;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => onChangeVoice(option.id)}
                        className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-right transition-all cursor-pointer ${
                          selected
                            ? 'border-[#f3c87b] bg-[#f3c87b]/12 shadow-[0_0_20px_rgba(243,200,123,0.14)]'
                            : 'border-white/12 bg-white/[0.03] hover:border-[#f3d89f]/45'
                        }`}
                      >
                        <div className="flex flex-col gap-1">
                          <span className="text-sm font-semibold text-[#fff4de]">{option.labelFa}</span>
                          <span className="text-xs text-[#e7d7ba]/74">{option.descriptionFa}</span>
                        </div>
                        <span
                          className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            selected
                              ? 'border-[#f3c87b] bg-[#f3c87b] text-[#1a1207]'
                              : 'border-white/25 bg-transparent'
                          }`}
                        >
                          {selected && <Check className="h-3.5 w-3.5 stroke-[2.8]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={openSources}
                  className="mt-4 flex w-full items-center justify-between rounded-xl border border-white/12 bg-white/[0.03] px-3.5 py-3 text-right transition-colors hover:border-[#f3d89f]/45 hover:bg-white/[0.05] cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-[#f5e8cf]">
                    <BookOpen className="h-4 w-4 text-[#f3c87b]" />
                    <span>منابع</span>
                  </span>
                  <ChevronLeft className="h-4 w-4 text-[#e7d7ba]/70" />
                </button>
              </>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {AUTHORITATIVE_SOURCES.map((src) => (
                  <li key={src.titleFa}>
                    {src.url ? (
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/12 bg-white/[0.03] px-3.5 py-3 text-right transition-colors hover:border-[#f3d89f]/45 hover:bg-white/[0.05]"
                      >
                        <div className="flex flex-col gap-0.5">
                          <span className="text-sm font-medium text-[#fff4de]">{src.titleFa}</span>
                          <span dir="ltr" className="text-right text-xs text-[#f3c87b]/80">
                            {src.domain}
                          </span>
                        </div>
                        <ExternalLink className="h-4 w-4 shrink-0 text-[#e7d7ba]/60" />
                      </a>
                    ) : (
                      <div className="rounded-xl border border-white/12 bg-white/[0.03] px-3.5 py-3 text-sm font-medium text-[#fff4de]">
                        {src.titleFa}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <p className="mt-4 border-t border-[#f3d89f]/12 pt-3 text-center text-[11px] text-[#e7d7ba]/55">
              نسخه {toPersianDigits(__APP_VERSION__)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
