import { useCallback, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Grid,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CHAPTER_ARTWORK } from '../story/artwork.ts';
import { ChapterSpec, CHAPTERS, getCaptionForChapter } from '../story/chapters.ts';
import { formatTimeFa, toPersianDigits } from '../story/format.ts';
import { NarratorStatus } from '../story/narrator.ts';

interface CinemaOverlayProps {
  chapter: ChapterSpec;
  chapterIndex: number;
  progress: number; // 0..1 inside chapter
  effectiveDuration: number;
  hasStarted: boolean;
  hasEnded: boolean;
  isPlaying: boolean;
  uiVisible: boolean;
  showDrawer: boolean;
  isFullscreen: boolean;
  narratorEnabled: boolean;
  narratorStatus: NarratorStatus;
  narratorError: string | null;
  onStart: () => void;
  onReplay: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSelectChapter: (index: number) => void;
  onSeek: (progress: number) => void;
  onToggleNarrator: () => void;
  onToggleDrawer: () => void;
  onToggleFullscreen: () => void;
  onRetryNarrator: () => void;
  onBackToLibrary?: () => void;
}

export function CinemaOverlay({
  chapter,
  chapterIndex,
  progress,
  effectiveDuration,
  hasStarted,
  hasEnded,
  isPlaying,
  uiVisible,
  showDrawer,
  isFullscreen,
  narratorEnabled,
  narratorStatus,
  narratorError,
  onStart,
  onReplay,
  onTogglePlay,
  onPrev,
  onNext,
  onSelectChapter,
  onSeek,
  onToggleNarrator,
  onToggleDrawer,
  onToggleFullscreen,
  onRetryNarrator,
  onBackToLibrary,
}: CinemaOverlayProps) {
  const localCaptionTime = progress * chapter.duration;
  const activeCaption = getCaptionForChapter(chapter, localCaptionTime);
  const elapsedDisplay = progress * effectiveDuration;

  // Opening title experience: keeps Mary, the glowing cradle, and lanterns completely unobstructed
  // while presenting the title like a theatrical storybook film poster along the calm lower twilight band
  if (!hasStarted) {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-between px-6 py-7 text-center sm:px-10 sm:py-9">
        {/* Soft feathered backdrop over the lower twilight band for crisp text legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%]"
          style={{
            background:
              'linear-gradient(to top, rgba(6, 5, 11, 0.9) 0%, rgba(7, 6, 12, 0.62) 52%, rgba(7, 6, 12, 0) 100%)',
          }}
        />

        {/* Top delicate verse badge & optional back button */}
        <div className="relative flex w-full flex-col items-center gap-3 sm:gap-0">
          {onBackToLibrary && (
            <div className="flex w-full justify-start sm:pointer-events-none sm:absolute sm:inset-x-0 sm:top-0">
              <button
                type="button"
                onClick={onBackToLibrary}
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[#f3d89f]/35 bg-[#120d10]/72 px-3.5 py-2 text-xs font-medium text-[#f8e9cb] transition-colors hover:border-[#f3c87b]/70 hover:bg-[#1e1518]/85 cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#f3c87b]" />
                <span>داستان‌ها</span>
              </button>
            </div>
          )}
          <div className="animate-fade-in-up flex flex-col items-center gap-1">
            <span
              className="font-arabic text-2xl tracking-wide text-[#f8e0a8] drop-shadow-[0_2px_18px_rgba(0,0,0,0.85)] sm:text-3xl"
              dir="rtl"
            >
              «سَلَامٌ عَلَيَّ يَوْمَ وُلِدْتُ»
            </span>
            <span className="text-xs font-normal text-[#f5ead4]/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
              داستانی قرآنی دربارهٔ پیامبر مهربانی و نور
            </span>
          </div>
        </div>

        {/* Lower theatrical poster title block — never covers Mary or the sunbeam */}
        <div className="relative animate-fade-in-up flex max-w-2xl flex-col items-center gap-3.5 pb-1">
          <div className="flex items-center gap-3">
            <span className="h-px w-10 bg-gradient-to-l from-[#f3c87b]/90 to-transparent" />
            <span className="text-xs font-medium tracking-[0.14em] text-[#f7dca2] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
              قصه‌های شبانه برای کودکان و خانواده‌ها
            </span>
            <span className="h-px w-10 bg-gradient-to-r from-[#f3c87b]/90 to-transparent" />
          </div>

          <h1
            className="font-arabic text-4xl font-bold leading-tight text-[#fff7e6] sm:text-6xl"
            style={{
              textShadow: '0 4px 28px rgba(0, 0, 0, 0.92), 0 2px 6px rgba(0, 0, 0, 0.95)',
            }}
          >
            قصهٔ حضرت عیسی پسرِ مریم
          </h1>

          <div className="pointer-events-auto mt-1.5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStart}
              className="group flex items-center gap-2.5 rounded-full bg-gradient-to-l from-[#d9a24a] via-[#f1c772] to-[#e4b35d] px-8 py-3.5 text-base font-semibold text-[#1a1207] shadow-[0_12px_36px_rgba(241,199,114,0.4)] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
            >
              <Play className="h-5 w-5 fill-[#1a1207] transition-transform group-hover:scale-110" />
              <span>دیدن داستان</span>
            </button>

            <button
              type="button"
              onClick={onToggleDrawer}
              className="flex items-center gap-2 rounded-full border border-[#f3d89f]/45 bg-[#120d10]/72 px-5 py-3 text-sm font-medium text-[#f9efd9] backdrop-blur-md transition-colors hover:border-[#f3d89f]/75 hover:bg-[#1e1518]/85 cursor-pointer"
            >
              <Grid className="h-4 w-4 text-[#f3c87b]" />
              <span>انتخاب فصل‌ها</span>
            </button>
          </div>

          <span className="mt-1 text-[11px] text-[#efe0c4]/75 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
            مدت زمان: حدود ۵ دقیقه · {toPersianDigits(CHAPTERS.length)} فصل پیوسته
          </span>
        </div>

        {/* Chapter Drawer available even from title screen */}
        {showDrawer && (
          <ChapterDrawer
            currentIndex={chapterIndex}
            onSelect={(idx) => {
              onSelectChapter(idx);
            }}
            onClose={onToggleDrawer}
          />
        )}
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between">
      {/* Top Cinema Header — Balanced Single-Line */}
      <header
        className={`header-scrim flex items-center justify-between gap-3 px-4 pb-6 pt-3.5 transition-opacity duration-500 sm:px-8 sm:pb-8 sm:pt-5 ${
          uiVisible || showDrawer || hasEnded ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* Right (RTL start): Compact circular back button (or spacer for symmetry) */}
        <div className="flex w-16 shrink-0 justify-start sm:w-20">
          {onBackToLibrary && (
            <button
              type="button"
              onClick={onBackToLibrary}
              aria-label="بازگشت به فهرست داستان‌ها"
              title="بازگشت به فهرست داستان‌ها"
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-[#f3d89f]/35 bg-[#120d10]/62 text-[#fff3da] transition-colors hover:border-[#f3c87b]/75 hover:bg-[#1e1518]/80 cursor-pointer"
            >
              <ChevronRight className="h-5 w-5 text-[#f3c87b]" />
            </button>
          )}
        </div>

        {/* Center: Clean single-line chapter title */}
        <h2
          className="min-w-0 truncate text-center text-sm font-semibold text-[#fff7e6] sm:text-lg"
          style={{ textShadow: '0 2px 12px rgba(0,0,0,0.92), 0 1px 3px rgba(0,0,0,0.95)' }}
        >
          {chapter.titleFa}
        </h2>

        {/* Left (RTL end): Clickable chapter counter opening chapter list */}
        <div className="flex w-16 shrink-0 justify-end sm:w-20">
          <button
            type="button"
            dir="ltr"
            onClick={onToggleDrawer}
            aria-label="فهرست فصل‌ها"
            title="فهرست فصل‌ها"
            className="pointer-events-auto whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium tabular-nums text-[#f6d58e] transition-colors hover:bg-[#1e1518]/75 hover:text-[#fff3da] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3c87b]/60 sm:px-2.5 sm:text-sm cursor-pointer"
            style={{ textShadow: '0 2px 10px rgba(0,0,0,0.92)' }}
          >
            {toPersianDigits(chapterIndex + 1)} / {toPersianDigits(CHAPTERS.length)}
          </button>
        </div>
      </header>

      {/* Center Closing Card when the story finishes naturally */}
      {hasEnded && (
        <div className="pointer-events-auto animate-fade-in-up mx-auto flex max-w-md flex-col items-center gap-4 rounded-2xl border border-[#f3d89f]/30 bg-[#100b0c]/75 px-8 py-7 text-center shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-xl">
          <span className="font-arabic text-3xl text-[#f6d99a]">«سَلَامٌ عَلَيَّ»</span>
          <h3 className="text-xl font-semibold text-[#fff4de]">پایان قصهٔ امشب</h3>
          <p className="text-sm leading-relaxed text-[#f2e5cb]/85">
            امیدواریم از قصهٔ مهربانی حضرت عیسی پسرِ مریم علیه‌السلام لذت برده باشید. شبِ شما آرام و پر از لبخند.
          </p>
          <div className="mt-1 flex items-center gap-3">
            <button
              type="button"
              onClick={onReplay}
              className="flex items-center gap-2 rounded-full bg-gradient-to-l from-[#d9a24a] to-[#f1c772] px-6 py-2.5 text-sm font-semibold text-[#1a1207] shadow-[0_8px_24px_rgba(241,199,114,0.35)] transition-transform hover:scale-[1.03] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>پخش دوباره</span>
            </button>
            <button
              type="button"
              onClick={onToggleDrawer}
              className="rounded-full border border-[#f3d89f]/35 bg-[#1b1412]/70 px-5 py-2.5 text-sm text-[#f5e8cf] hover:border-[#f3d89f]/65 cursor-pointer"
            >
              انتخاب فصل
            </button>
          </div>
        </div>
      )}

      {/* Narrator real-time status feedback (only shown when loading or on error) */}
      {!hasEnded && narratorEnabled && (narratorStatus === 'loading' || narratorStatus === 'error') && (
        <div className="pointer-events-auto mx-auto mb-2 flex items-center gap-2.5 rounded-full border border-[#f3d89f]/30 bg-[#140e0b]/78 px-4 py-1.5 text-xs text-[#f8e9cb] shadow-lg backdrop-blur-md">
          {narratorStatus === 'loading' ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#f3c87b]" />
              <span>در حال بارگذاری صدای فصل…</span>
            </>
          ) : (
            <>
              <span className="text-[#f7b29e]">{narratorError || 'خطا در پخش صدای گوینده'}</span>
              <button
                type="button"
                onClick={onRetryNarrator}
                className="rounded-full bg-[#f3c87b]/20 px-2.5 py-0.5 text-[#f7dca2] hover:bg-[#f3c87b]/35 cursor-pointer"
              >
                تلاش دوباره
              </button>
            </>
          )}
        </div>
      )}

      {/* Bottom Subtitle + Cinema Controls Dock */}
      <div className="flex flex-col items-center gap-3 px-4 pb-4 sm:px-8 sm:pb-6">
        {/* Crisp Persian cinema subtitle */}
        {!hasEnded && activeCaption && (
          <p
            key={`${chapter.id}-${activeCaption}`}
            className="animate-fade-in-up max-w-3xl text-center text-base font-medium leading-relaxed text-[#fff9ed] sm:text-xl"
            style={{
              textShadow: '0 2px 10px rgba(0,0,0,0.92), 0 1px 3px rgba(0,0,0,0.95)',
            }}
          >
            {activeCaption}
          </p>
        )}

        {/* Translucent control bar */}
        <div
          className={`pointer-events-auto w-full max-w-4xl rounded-2xl border border-[#f3d89f]/24 bg-[#0d090e]/84 px-4 py-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.58)] transition-all duration-500 ${
            uiVisible || showDrawer || !isPlaying ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
          }`}
        >
          {/* Touch-friendly scrubber bar with large hit target */}
          <div dir="ltr" className="mb-1.5 flex items-center gap-2.5 sm:gap-3">
            <span className="tabular-nums w-10 text-left text-xs text-[#f3e6cb]/85">
              {formatTimeFa(elapsedDisplay)}
            </span>
            <TouchProgressBar progress={progress} onSeek={onSeek} />
            <span className="tabular-nums w-10 text-right text-xs text-[#f3e6cb]/85">
              {formatTimeFa(effectiveDuration)}
            </span>
          </div>

          {/* Controls row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Transport buttons — LTR order: left arrow = previous, right arrow = next */}
            <div dir="ltr" className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onPrev}
                disabled={chapterIndex === 0}
                aria-label="فصل قبلی"
                title="فصل قبلی"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#f3e6cb] transition-colors hover:bg-[#f3d89f]/15 disabled:opacity-30 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'توقف' : 'پخش'}
                title={isPlaying ? 'توقف (Space)' : 'پخش (Space)'}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-l from-[#d9a24a] to-[#f1c772] text-[#1a1207] shadow-[0_4px_14px_rgba(241,199,114,0.35)] transition-transform hover:scale-105 cursor-pointer"
              >
                {isPlaying ? <Pause className="h-4 w-4 fill-[#1a1207]" /> : <Play className="h-4 w-4 fill-[#1a1207]" />}
              </button>

              <button
                type="button"
                onClick={onNext}
                disabled={chapterIndex >= CHAPTERS.length - 1}
                aria-label="فصل بعدی"
                title="فصل بعدی"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#f3e6cb] transition-colors hover:bg-[#f3d89f]/15 disabled:opacity-30 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* 10 chapter dot indicators */}
            <div className="hidden items-center gap-1.5 sm:flex" role="tablist" aria-label="فصل‌های داستان">
              {CHAPTERS.map((ch, idx) => {
                const active = idx === chapterIndex;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    title={`فصل ${toPersianDigits(idx + 1)}: ${ch.titleFa}`}
                    onClick={() => onSelectChapter(idx)}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      active ? 'w-6 bg-[#f3c87b] shadow-[0_0_8px_rgba(243,200,123,0.7)]' : 'w-2 bg-[#f3e6cb]/30 hover:bg-[#f3e6cb]/65'
                    }`}
                  />
                );
              })}
            </div>

            {/* Audio & view toggles */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleNarrator}
                title={narratorEnabled ? 'خاموش کردن گوینده' : 'روشن کردن گوینده'}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  narratorEnabled
                    ? 'border-[#f3c87b]/45 bg-[#f3c87b]/16 text-[#f8e1a9]'
                    : 'border-white/15 bg-white/5 text-[#e9dcc4]/60'
                }`}
              >
                {narratorEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                <span>گوینده</span>
              </button>

              <button
                type="button"
                onClick={onToggleDrawer}
                aria-label="فهرست فصل‌ها"
                title="فهرست فصل‌ها"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#f3e6cb] transition-colors hover:bg-[#f3d89f]/15 cursor-pointer"
              >
                <Grid className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onToggleFullscreen}
                aria-label={isFullscreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه'}
                title={isFullscreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه'}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#f3e6cb] transition-colors hover:bg-[#f3d89f]/15 cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Illustrated Chapter Selection Drawer */}
      {showDrawer && (
        <ChapterDrawer
          currentIndex={chapterIndex}
          onSelect={(idx) => {
            onSelectChapter(idx);
            onToggleDrawer();
          }}
          onClose={onToggleDrawer}
        />
      )}
    </div>
  );
}

interface ChapterDrawerProps {
  currentIndex: number;
  onSelect: (index: number) => void;
  onClose: () => void;
}

function ChapterDrawer({ currentIndex, onSelect, onClose }: ChapterDrawerProps) {
  return (
    <div
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#050307]/78 p-4 backdrop-blur-lg"
      onClick={onClose}
    >
      <div
        className="animate-fade-in-up flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#f3d89f]/28 bg-[#120d10]/94 shadow-[0_24px_80px_rgba(0,0,0,0.8)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#f3d89f]/18 px-6 py-4">
          <div>
            <h3 className="text-lg font-semibold text-[#fff3dc]">فهرست فصل‌های داستان</h3>
            <p className="text-xs text-[#f0e2c6]/70">روی هر نقاشی بزنید تا داستان از همان فصل آغاز شود</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#f3e6cb] hover:bg-white/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 overflow-y-auto p-5 sm:grid-cols-3 md:grid-cols-4">
          {CHAPTERS.map((ch, idx) => {
            const active = idx === currentIndex;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelect(idx)}
                className={`group flex flex-col overflow-hidden rounded-xl border text-right transition-all hover:scale-[1.02] cursor-pointer ${
                  active
                    ? 'border-[#f3c87b] shadow-[0_0_20px_rgba(243,200,123,0.28)]'
                    : 'border-white/12 hover:border-[#f3c87b]/55'
                }`}
              >
                <div className="relative aspect-video w-full overflow-hidden bg-black">
                  <img
                    src={CHAPTER_ARTWORK[ch.id]}
                    alt={ch.titleFa}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute right-2 top-2 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-medium text-[#f5d897] backdrop-blur-sm">
                    فصل {toPersianDigits(idx + 1)}
                  </span>
                </div>
                <div className="flex flex-col gap-1 bg-[#171113] p-2.5">
                  <span className="text-xs font-semibold text-[#fff3dc]">{ch.titleFa}</span>
                  <span className="line-clamp-1 text-[11px] text-[#e7d7ba]/70">{ch.subtitleFa}</span>
                  <span className="font-arabic truncate text-xs text-[#fce5ae]/90">
                    «{ch.arabicPhrase}» · <span className="font-persian text-[10px] text-[#e7d7ba]/65">{ch.arabicMeaningFa}</span>
                  </span>
                </div>
              </button>
            );
          })}

          {/* 12th balanced summary card for symmetrical 4×3 grid */}
          <button
            type="button"
            onClick={() => onSelect(0)}
            className="flex flex-col items-center justify-center gap-2 rounded-xl border border-[#f3d89f]/25 bg-gradient-to-b from-[#1f1612] to-[#120d10] p-4 text-center transition-all hover:scale-[1.02] hover:border-[#f3c87b]/65 cursor-pointer"
          >
            <span className="font-arabic text-xl text-[#f7dca2]">«سَلَامٌ عَلَيَّ»</span>
            <span className="text-xs font-semibold text-[#fff4de]">دیدن از آغاز تا پایان</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface TouchProgressBarProps {
  progress: number;
  onSeek: (progress: number) => void;
}

function TouchProgressBar({ progress, onSeek }: TouchProgressBarProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const seekFromClientX = useCallback(
    (clientX: number) => {
      const rect = trackRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      onSeek(ratio);
    },
    [onSeek],
  );

  const clamped = Math.max(0, Math.min(1, progress));
  const pct = `${(clamped * 100).toFixed(2)}%`;

  return (
    <div
      ref={trackRef}
      dir="ltr"
      role="slider"
      tabIndex={0}
      aria-label="پیشرفت فصل"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped * 100)}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        seekFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (dragging) {
          seekFromClientX(e.clientX);
        }
      }}
      onPointerUp={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        setDragging(false);
      }}
      onPointerCancel={() => setDragging(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          onSeek(Math.min(1, clamped + 0.05));
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          onSeek(Math.max(0, clamped - 0.05));
        }
      }}
      className="relative flex h-10 flex-1 touch-none items-center cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#f3c87b]/60 rounded-full"
    >
      <div className="relative h-2 w-full rounded-full bg-[#f6ecd7]/25 sm:h-1.5">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#d9a24a] to-[#f7d88b]"
          style={{ width: pct }}
        />
        <span
          className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#120d08] bg-[#f3c87b] shadow-[0_0_12px_rgba(243,200,123,0.75)] transition-transform ${
            dragging ? 'h-5 w-5 scale-110' : 'h-[18px] w-[18px] sm:h-4 sm:w-4'
          }`}
          style={{ left: pct }}
        />
      </div>
    </div>
  );
}

