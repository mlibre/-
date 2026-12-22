import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Layers,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatTime } from '../papercraft/utils.ts';
import { BookEngineState } from '../story/bookEngine.ts';
import {
  CAMERA_PRESETS,
  CHAPTERS,
  CameraPresetId,
  STORY_DURATION_SEC,
  getCaptionForChapter,
} from '../story/chapters.ts';

interface StoryOverlayProps {
  state: BookEngineState;
  dockOpen: boolean;
  onToggleDock: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSelectChapter: (idx: number) => void;
  onSeek: (sec: number) => void;
  onFoldChange: (val: number) => void;
  onCameraPreset: (id: CameraPresetId) => void;
  onToggleMute: () => void;
}

export function StoryOverlay({
  state,
  dockOpen,
  onToggleDock,
  onTogglePlay,
  onPrev,
  onNext,
  onSelectChapter,
  onSeek,
  onFoldChange,
  onCameraPreset,
  onToggleMute,
}: StoryOverlayProps) {
  const chapter = CHAPTERS[state.chapterIndex] ?? CHAPTERS[0];
  const localTime = Math.max(0, state.timeSec - chapter.start);
  const caption = getCaptionForChapter(chapter, localTime);
  const canPrev = state.chapterIndex > 0 && !state.isTurning;
  const canNext = state.chapterIndex < CHAPTERS.length - 1 && !state.isTurning;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* Pure CSS photographic radial vignette (no backdrop-filter over WebGL) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_78%_74%_at_46%_46%,rgba(0,0,0,0)_44%,rgba(12,7,4,0.42)_78%,rgba(5,3,2,0.88)_100%)]"
      />
      {/* Minimal editorial header anchored cleanly to top-right (RTL) without blocking center stage */}
      <header className="flex items-start justify-between px-5 pt-4 sm:px-7 sm:pt-5">
        <div
          className="pointer-events-auto rounded-md border border-[#d5b270]/22 bg-[#0b0806]/82 px-4 py-2 text-right shadow-[0_6px_22px_rgba(0,0,0,0.72)]"
          dir="rtl"
        >
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-[1px] w-6 bg-[#d5b270]" aria-hidden="true" />
            <h1 className="font-persian text-[18px] font-medium tracking-tight text-[#f5ecd7] sm:text-[21px]">
              عیسی بن مریم <span className="text-[14px] font-light text-[#e2d1b2]/85">علیه‌السلام</span>
            </h1>
          </div>
          <p className="mt-0.5 pr-8 font-persian text-[12px] text-[#e2d1b2]/82 tabular-nums">
            فصل {chapter.index + 1} از {CHAPTERS.length} · {chapter.titleFa}
          </p>
        </div>

        {/* Quiet discrete toggle button when dock is collapsed */}
        {!dockOpen && (
          <button
            type="button"
            onClick={onToggleDock}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-md border border-[#d5b270]/35 bg-[#120e0b]/90 px-3 py-1.5 text-[12px] font-medium text-[#efe5cf] transition-colors hover:border-[#d5b270]/70 hover:bg-[#1c1611]"
            aria-label="Show Controls"
          >
            <ChevronUp className="h-3.5 w-3.5 text-[#d5b270]" />
            <span>Controls</span>
          </button>
        )}
      </header>

      {/* Bottom editorial caption + collapsible interactive control dock */}
      <div className="flex flex-col items-center gap-3 px-4 pb-4 sm:px-6 sm:pb-5">
        {/* Restrained V15 dark-charcoal lower-third editorial caption bar (no backdrop-filter over WebGL!) */}
        <div
          dir="rtl"
          className="max-w-2xl rounded-md border border-[#e2d1b2]/15 bg-[#110d0a]/88 px-5 py-2.5 text-center shadow-[0_8px_28px_rgba(0,0,0,0.65)]"
        >
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 border-b border-[#d5b270]/25 pb-1.5">
            <span className="font-arabic text-[18px] leading-snug text-[#e8c982] sm:text-[19px]">
              «{chapter.arabicPhrase}»
            </span>
            <span className="text-[12px] text-[#cbb898]/75">·</span>
            <span className="font-persian text-[12px] text-[#e2d1b2]/85">
              {chapter.arabicMeaningFa}
            </span>
          </div>
          <p className="mt-1.5 font-persian text-[13.5px] leading-relaxed text-[#f3e9d6] sm:text-[14.5px]">
            {caption}
          </p>
        </div>

        {/* Collapsible bottom control dock */}
        {dockOpen && (
          <section
            aria-label="Storybook Controls"
            className="pointer-events-auto w-full max-w-4xl rounded-lg border border-[#e2d1b2]/18 bg-[#120e0b]/92 px-3.5 py-2.5 shadow-[0_12px_36px_rgba(0,0,0,0.75)] sm:px-4"
          >
            {/* Row 1: playback controls + timeline scrubber + camera presets + hide toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onPrev}
                  disabled={!canPrev}
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#e2d1b2]/20 bg-[#1a1510] text-[#efe5cf] transition-colors hover:border-[#d5b270]/60 hover:bg-[#261e17] disabled:opacity-35"
                  aria-label="Previous Chapter"
                  title="Previous Page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className="inline-flex h-8 items-center gap-1.5 rounded border border-[#d5b270]/60 bg-[#c9a45c] px-3 text-[12px] font-semibold text-[#18120c] transition-colors hover:bg-[#dcba73]"
                  aria-label={state.isPlaying ? 'Pause Story' : 'Play Story'}
                >
                  {state.isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Play</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  disabled={!canNext}
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#e2d1b2]/20 bg-[#1a1510] text-[#efe5cf] transition-colors hover:border-[#d5b270]/60 hover:bg-[#261e17] disabled:opacity-35"
                  aria-label="Next Chapter"
                  title="Next Page"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded border border-[#e2d1b2]/20 bg-[#1a1510] text-[#e2d1b2] transition-colors hover:border-[#d5b270]/50 hover:text-[#f5ecd7]"
                  aria-label={state.muted ? 'Unmute Audio' : 'Mute Audio'}
                  title={state.muted ? 'Unmute' : 'Mute'}
                >
                  {state.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
              </div>

              {/* Timeline scrubber */}
              <div className="flex min-w-[170px] flex-1 items-center gap-2.5 px-1">
                <span className="text-[11px] text-[#cbb898] tabular-nums">
                  {formatTime(state.timeSec)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={STORY_DURATION_SEC}
                  step={0.5}
                  value={state.timeSec}
                  onChange={(e) => onSeek(Number(e.target.value))}
                  aria-label="Story Timeline"
                  className="paper-slider flex-1"
                />
                <span className="text-[11px] text-[#cbb898]/75 tabular-nums">
                  {formatTime(STORY_DURATION_SEC)}
                </span>
              </div>

              {/* Camera presets + Collapse dock */}
              <div className="flex items-center gap-1">
                {CAMERA_PRESETS.map((preset) => {
                  const active = state.cameraPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onCameraPreset(preset.id)}
                      className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? 'bg-[#d5b270]/25 text-[#f0d290] border border-[#d5b270]/55'
                          : 'border border-transparent text-[#cbb898]/80 hover:bg-[#1e1812] hover:text-[#f5ecd7]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={onToggleDock}
                  className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded border border-[#e2d1b2]/18 text-[#cbb898] transition-colors hover:border-[#d5b270]/50 hover:text-[#f5ecd7]"
                  aria-label="Hide Controls"
                  title="Hide Controls (H)"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Row 2: 11-chapter direct page tabs + physical Pop-Up Fold slider */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#e2d1b2]/10 pt-2">
              <div className="flex items-center gap-1 overflow-x-auto" role="tablist" aria-label="Chapters">
                {CHAPTERS.map((ch) => {
                  const active = ch.index === state.chapterIndex;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onSelectChapter(ch.index)}
                      title={`${ch.index + 1}. ${ch.titleFa}`}
                      className={`h-6 min-w-[26px] rounded px-1.5 text-[11px] font-medium tabular-nums transition-colors ${
                        active
                          ? 'bg-[#d5b270] text-[#18120c]'
                          : 'bg-[#1a1510] text-[#d5c3a3] hover:bg-[#2a2119] hover:text-[#f5ecd7]'
                      }`}
                    >
                      {ch.index + 1}
                    </button>
                  );
                })}
              </div>

              <label className="flex items-center gap-2 text-[11px] text-[#d5c3a3]">
                <Layers className="h-3.5 w-3.5 text-[#d5b270]" />
                <span className="whitespace-nowrap">Pop-Up Fold</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={state.manualFold}
                  onChange={(e) => onFoldChange(Number(e.target.value))}
                  aria-label="Pop-Up Fold Angle"
                  className="paper-slider w-24 sm:w-28"
                />
                <span className="w-8 text-right text-[#efe5cf] tabular-nums">
                  {Math.round(state.manualFold * 100)}%
                </span>
              </label>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
