import { useCallback, useEffect, useRef, useState } from 'react';
import { CinemaOverlay } from './components/CinemaOverlay.tsx';
import { StorybookFilm } from './components/StorybookFilm.tsx';
import { AmbientMusicEngine } from './story/ambientMusic.ts';
import { CHAPTER_ARTWORK } from './story/artwork.ts';
import { CHAPTERS } from './story/chapters.ts';
import { NarratorStatus, StorybookNarrator } from './story/narrator.ts';

interface StorybookDebugApi {
  getState: () => {
    chapterIndex: number;
    chapterId: string;
    progress: number;
    hasStarted: boolean;
    hasEnded: boolean;
    isPlaying: boolean;
    narratorEnabled: boolean;
    narratorStatus: NarratorStatus;
    musicEnabled: boolean;
    uiVisible: boolean;
    showDrawer: boolean;
  };
  startFilm: () => void;
  goToChapter: (index: number) => void;
  setPlaying: (playing: boolean) => void;
  setProgress: (progress: number) => void;
  setShowDrawer: (open: boolean) => void;
}

declare global {
  interface Window {
    __storybookFilm?: StorybookDebugApi;
  }
}

export default function App() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const narratorRef = useRef<StorybookNarrator | null>(null);
  const musicRef = useRef<AmbientMusicEngine | null>(null);
  const idleTimerRef = useRef<number | null>(null);

  const [chapterIndex, setChapterIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [narratorEnabled, setNarratorEnabled] = useState(true);
  const [narratorStatus, setNarratorStatus] = useState<NarratorStatus>('idle');
  const [narratorError, setNarratorError] = useState<string | null>(null);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [uiVisible, setUiVisible] = useState(true);
  const [showDrawer, setShowDrawer] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const chapter = CHAPTERS[chapterIndex] ?? CHAPTERS[0];
  const effectiveDuration = narratorEnabled && audioDuration > 4 ? audioDuration : chapter.duration;

  const isPlayingRef = useRef(isPlaying);
  const chapterIndexRef = useRef(chapterIndex);
  const narratorEnabledRef = useRef(narratorEnabled);
  const narratorStatusRef = useRef(narratorStatus);
  const hasStartedRef = useRef(hasStarted);
  const effectiveDurationRef = useRef(effectiveDuration);
  const progressRef = useRef(progress);

  isPlayingRef.current = isPlaying;
  chapterIndexRef.current = chapterIndex;
  narratorEnabledRef.current = narratorEnabled;
  narratorStatusRef.current = narratorStatus;
  hasStartedRef.current = hasStarted;
  effectiveDurationRef.current = effectiveDuration;
  progressRef.current = progress;

  // Preload next chapter image & narrator WAV quietly for seamless cinema transitions
  const preloadNext = useCallback((currentIdx: number) => {
    const next = CHAPTERS[currentIdx + 1];
    if (!next) return;
    const img = new Image();
    img.src = CHAPTER_ARTWORK[next.id];
    narratorRef.current?.preload(next.id);
  }, []);

  const advanceToChapter = useCallback(
    (nextIdx: number, autoPlay = true) => {
      const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, nextIdx));
      const target = CHAPTERS[clamped];
      setChapterIndex(clamped);
      setProgress(0);
      progressRef.current = 0;
      setAudioDuration(0);
      setHasEnded(false);
      setNarratorError(null);
      setIsPlaying(autoPlay);
      setHasStarted(true);

      musicRef.current?.advanceChord();
      if (autoPlay) {
        musicRef.current?.start();
        if (narratorEnabledRef.current) {
          void narratorRef.current?.playChapter(target.id, 0);
        } else {
          narratorRef.current?.stop();
        }
      } else {
        narratorRef.current?.stop();
        musicRef.current?.pause();
      }
      preloadNext(clamped);
    },
    [preloadNext],
  );

  // Initialize narrator & gentle ambient music engines once
  useEffect(() => {
    const music = new AmbientMusicEngine();
    musicRef.current = music;

    const narrator = new StorybookNarrator({
      onStatusChange: (status, error) => {
        setNarratorStatus(status);
        setNarratorError(error ?? null);
        // Duck background music softly while narrator is speaking
        music.setDucking(status === 'playing' || status === 'loading');
      },
      onProgress: (cur, dur) => {
        if (dur > 0) {
          setAudioDuration(dur);
        }
        if (narratorEnabledRef.current && isPlayingRef.current && dur > 0) {
          const p = Math.max(0, Math.min(1, cur / dur));
          progressRef.current = p;
          setProgress(p);
        }
      },
      onEnded: () => {
        if (!narratorEnabledRef.current || !isPlayingRef.current) return;
        const idx = chapterIndexRef.current;
        if (idx < CHAPTERS.length - 1) {
          advanceToChapter(idx + 1, true);
        } else {
          setProgress(1);
          setIsPlaying(false);
          setHasEnded(true);
          music.setDucking(false);
        }
      },
    });
    narratorRef.current = narrator;

    // Quietly preload opening image & first chapter voice in background
    const preload1 = new Image();
    preload1.src = CHAPTER_ARTWORK.s2;

    return () => {
      narrator.dispose();
      music.dispose();
      narratorRef.current = null;
      musicRef.current = null;
    };
  }, [advanceToChapter]);

  // Smooth cinema clock: updates progress smoothly at ~10Hz while CSS GPU
  // compositing interpolates Ken Burns pan/zoom seamlessly at 60fps.
  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    let lastCommit = 0;

    const commitProgress = (p: number, force = false) => {
      const clamped = Math.max(0, Math.min(1, p));
      progressRef.current = clamped;
      const now = performance.now();
      if (force || now - lastCommit >= 100) {
        lastCommit = now;
        setProgress(clamped);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0.001, (now - last) / 1000));
      last = now;

      if (isPlayingRef.current && hasStartedRef.current) {
        const useAudioMaster =
          narratorEnabledRef.current &&
          (narratorStatusRef.current === 'playing' || narratorStatusRef.current === 'loading');

        if (useAudioMaster) {
          const dur = narratorRef.current?.getDuration() || effectiveDurationRef.current;
          if (narratorStatusRef.current === 'playing' && dur > 0) {
            commitProgress((narratorRef.current?.getCurrentTime() || 0) / dur);
          } else {
            commitProgress(Math.min(0.12, progressRef.current + dt * 0.006));
          }
        } else {
          const dur = Math.max(10, chapter.duration);
          const next = progressRef.current + dt / dur;
          if (next >= 1) {
            if (chapterIndexRef.current < CHAPTERS.length - 1) {
              advanceToChapter(chapterIndexRef.current + 1, true);
            } else {
              commitProgress(1, true);
              setIsPlaying(false);
              setHasEnded(true);
            }
          } else {
            commitProgress(next);
          }
        }
      } else if (!hasStartedRef.current) {
        // Gentle living breathing motion on opening title screen (~6Hz commit, GPU eased)
        if (now - lastCommit >= 180) {
          const t = now * 0.00018;
          commitProgress((Math.sin(t) + 1) * 0.25, true);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [advanceToChapter, chapter.duration]);

  // Show controls briefly on mouse movement, auto-hide during serene playback
  const wakeControls = useCallback(() => {
    setUiVisible(true);
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
    }
    idleTimerRef.current = window.setTimeout(() => {
      if (isPlayingRef.current && hasStartedRef.current) {
        setUiVisible(false);
      }
    }, 3600);
  }, []);

  useEffect(() => {
    const onMove = () => wakeControls();
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
    };
  }, [wakeControls]);

  const handleStart = useCallback(() => {
    setHasStarted(true);
    setHasEnded(false);
    setIsPlaying(true);
    setProgress(0);
    progressRef.current = 0;
    wakeControls();
    musicRef.current?.setEnabled(musicEnabled);
    musicRef.current?.start();
    if (narratorEnabled) {
      void narratorRef.current?.playChapter(CHAPTERS[chapterIndex].id, 0);
    }
    preloadNext(chapterIndex);
  }, [chapterIndex, musicEnabled, narratorEnabled, preloadNext, wakeControls]);

  const handleTogglePlay = useCallback(() => {
    if (hasEnded) {
      advanceToChapter(0, true);
      return;
    }
    if (!hasStarted) {
      handleStart();
      return;
    }
    setIsPlaying((prev) => {
      const next = !prev;
      if (next) {
        musicRef.current?.start();
        if (narratorEnabledRef.current) {
          narratorRef.current?.resume();
        }
      } else {
        musicRef.current?.pause();
        narratorRef.current?.pause();
        setUiVisible(true);
      }
      return next;
    });
  }, [advanceToChapter, handleStart, hasEnded, hasStarted]);

  const handleSeek = useCallback(
    (nextProgress: number) => {
      const clamped = Math.max(0, Math.min(1, nextProgress));
      progressRef.current = clamped;
      setProgress(clamped);
      setHasEnded(false);
      if (narratorEnabledRef.current && audioDuration > 0) {
        void narratorRef.current?.playChapter(chapter.id, clamped * audioDuration);
      }
    },
    [audioDuration, chapter.id],
  );

  const handleToggleNarrator = useCallback(() => {
    setNarratorEnabled((prev) => {
      const next = !prev;
      narratorRef.current?.setMuted(!next);
      if (next && isPlayingRef.current && hasStartedRef.current) {
        void narratorRef.current?.playChapter(CHAPTERS[chapterIndexRef.current].id, progressRef.current * effectiveDurationRef.current);
      } else if (!next) {
        narratorRef.current?.pause();
        musicRef.current?.setDucking(false);
      }
      return next;
    });
  }, []);

  const handleToggleMusic = useCallback(() => {
    setMusicEnabled((prev) => {
      const next = !prev;
      musicRef.current?.setEnabled(next);
      return next;
    });
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      void rootRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Keyboard shortcuts for parents/desktop viewing
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowLeft') {
        // In RTL, left moves forward to next chapter
        if (chapterIndexRef.current < CHAPTERS.length - 1) {
          advanceToChapter(chapterIndexRef.current + 1, isPlayingRef.current);
        }
      } else if (e.key === 'ArrowRight') {
        if (chapterIndexRef.current > 0) {
          advanceToChapter(chapterIndexRef.current - 1, isPlayingRef.current);
        }
      } else if (e.key.toLowerCase() === 'm') {
        handleToggleMusic();
      } else if (e.key.toLowerCase() === 'h') {
        setUiVisible((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advanceToChapter, handleToggleMusic, handleTogglePlay]);

  // Verification hook for automated browser inspection
  useEffect(() => {
    window.__storybookFilm = {
      getState: () => ({
        chapterIndex,
        chapterId: chapter.id,
        progress,
        hasStarted,
        hasEnded,
        isPlaying,
        narratorEnabled,
        narratorStatus,
        musicEnabled,
        uiVisible,
        showDrawer,
      }),
      startFilm: handleStart,
      goToChapter: (idx: number) => advanceToChapter(idx, false),
      setPlaying: (playing: boolean) => setIsPlaying(playing),
      setProgress: (p: number) => {
        const clamped = Math.max(0, Math.min(1, p));
        progressRef.current = clamped;
        setProgress(clamped);
      },
      setShowDrawer: (open: boolean) => setShowDrawer(open),
    };
    return () => {
      delete window.__storybookFilm;
    };
  }, [
    advanceToChapter,
    chapter.id,
    chapterIndex,
    handleStart,
    hasEnded,
    hasStarted,
    isPlaying,
    musicEnabled,
    narratorEnabled,
    narratorStatus,
    progress,
    showDrawer,
    uiVisible,
  ]);

  return (
    <div
      ref={rootRef}
      dir="rtl"
      className="relative h-screen w-screen overflow-hidden bg-[#07050a] font-persian"
    >
      <StorybookFilm
        chapter={chapter}
        progress={progress}
        isPlaying={isPlaying}
        onCanvasClick={() => {
          if (hasStarted && !showDrawer) {
            wakeControls();
          }
        }}
      />

      <CinemaOverlay
        chapter={chapter}
        chapterIndex={chapterIndex}
        progress={progress}
        effectiveDuration={effectiveDuration}
        hasStarted={hasStarted}
        hasEnded={hasEnded}
        isPlaying={isPlaying}
        uiVisible={uiVisible}
        showDrawer={showDrawer}
        isFullscreen={isFullscreen}
        narratorEnabled={narratorEnabled}
        narratorStatus={narratorStatus}
        narratorError={narratorError}
        musicEnabled={musicEnabled}
        onStart={handleStart}
        onReplay={() => advanceToChapter(0, true)}
        onTogglePlay={handleTogglePlay}
        onPrev={() => advanceToChapter(chapterIndex - 1, true)}
        onNext={() => advanceToChapter(chapterIndex + 1, true)}
        onSelectChapter={(idx) => advanceToChapter(idx, true)}
        onSeek={handleSeek}
        onToggleNarrator={handleToggleNarrator}
        onToggleMusic={handleToggleMusic}
        onToggleDrawer={() => setShowDrawer((v) => !v)}
        onToggleFullscreen={handleToggleFullscreen}
        onRetryNarrator={() => {
          setNarratorError(null);
          void narratorRef.current?.playChapter(chapter.id, 0);
        }}
      />
    </div>
  );
}
