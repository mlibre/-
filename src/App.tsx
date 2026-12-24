import { useCallback, useEffect, useRef, useState } from 'react';
import { CinemaOverlay } from './components/CinemaOverlay.tsx';
import { StorybookFilm } from './components/StorybookFilm.tsx';
import { StoryLibrary } from './components/StoryLibrary.tsx';
import { CHAPTER_ARTWORK } from './story/artwork.ts';
import { CHAPTERS } from './story/chapters.ts';
import {
  NarratorStatus,
  StorybookNarrator,
  VoiceId,
  getSavedVoiceId,
  saveVoiceId,
} from './story/narrator.ts';

interface StorybookDebugApi {
  getState: () => {
    view: 'library' | 'player';
    chapterIndex: number;
    chapterId: string;
    progress: number;
    hasStarted: boolean;
    hasEnded: boolean;
    isPlaying: boolean;
    narratorEnabled: boolean;
    narratorStatus: NarratorStatus;
    voiceId: VoiceId;
    uiVisible: boolean;
    showDrawer: boolean;
  };
  openStory: (storyId: string) => void;
  goToLibrary: () => void;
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
  const idleTimerRef = useRef<number | null>(null);

  const [view, setView] = useState<'library' | 'player'>('library');
  const [chapterIndex, setChapterIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [narratorEnabled, setNarratorEnabled] = useState(true);
  const [voiceId, setVoiceId] = useState<VoiceId>(() => getSavedVoiceId());
  const [narratorStatus, setNarratorStatus] = useState<NarratorStatus>('idle');
  const [narratorError, setNarratorError] = useState<string | null>(null);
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
  const showDrawerRef = useRef(showDrawer);

  isPlayingRef.current = isPlaying;
  chapterIndexRef.current = chapterIndex;
  narratorEnabledRef.current = narratorEnabled;
  narratorStatusRef.current = narratorStatus;
  hasStartedRef.current = hasStarted;
  effectiveDurationRef.current = effectiveDuration;
  progressRef.current = progress;
  showDrawerRef.current = showDrawer;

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

      if (autoPlay) {
        if (narratorEnabledRef.current) {
          void narratorRef.current?.playChapter(target.id, 0);
        } else {
          narratorRef.current?.stop();
        }
      } else {
        narratorRef.current?.stop();
      }
      preloadNext(clamped);
    },
    [preloadNext],
  );

  // Initialize narrator engine once
  useEffect(() => {
    const narrator = new StorybookNarrator({
      onStatusChange: (status, error) => {
        setNarratorStatus(status);
        setNarratorError(error ?? null);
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
        }
      },
    }, 'isa', getSavedVoiceId());
    narratorRef.current = narrator;

    // Quietly preload opening image & first chapter voice in background
    const preload1 = new Image();
    preload1.src = CHAPTER_ARTWORK[CHAPTERS[0].id];

    return () => {
      narrator.dispose();
      narratorRef.current = null;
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
        if (narratorEnabledRef.current) {
          if (narratorStatusRef.current === 'playing') {
            const dur = narratorRef.current?.getDuration() || effectiveDurationRef.current;
            if (dur > 0) {
              commitProgress((narratorRef.current?.getCurrentTime() || 0) / dur);
            }
          }
          // When loading or errored, hold the progress bar strictly still until real audio plays.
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
    if (narratorEnabled) {
      void narratorRef.current?.playChapter(CHAPTERS[chapterIndex].id, 0);
    }
    preloadNext(chapterIndex);
  }, [chapterIndex, narratorEnabled, preloadNext, wakeControls]);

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
        if (narratorEnabledRef.current) {
          narratorRef.current?.resume();
        }
      } else {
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
      }
      return next;
    });
  }, []);

  const returnToLibraryState = useCallback(() => {
    narratorRef.current?.stop();
    setIsPlaying(false);
    setHasStarted(false);
    setHasEnded(false);
    setShowDrawer(false);
    setView('library');
  }, []);

  const handleOpenStory = useCallback((storyId: string) => {
    if (storyId !== 'isa') return;
    if (window.history.state?.screen !== 'player' && window.history.state?.screen !== 'drawer') {
      window.history.pushState({ screen: 'player' }, '');
    }
    setView('player');
    setChapterIndex(0);
    setProgress(0);
    progressRef.current = 0;
    setHasStarted(false);
    setHasEnded(false);
    setIsPlaying(false);
    setShowDrawer(false);
    setNarratorError(null);
    setUiVisible(true);
    narratorRef.current?.stop();
  }, []);

  const handleBackToLibrary = useCallback(() => {
    const screen = window.history.state?.screen;
    if (screen === 'drawer') {
      window.history.go(-2);
    } else if (screen === 'player') {
      window.history.back();
    } else {
      returnToLibraryState();
    }
  }, [returnToLibraryState]);

  const handleToggleDrawer = useCallback(() => {
    if (!showDrawerRef.current) {
      if (window.history.state?.screen !== 'drawer') {
        window.history.pushState({ screen: 'drawer' }, '');
      }
      setShowDrawer(true);
      return;
    }
    if (window.history.state?.screen === 'drawer') {
      window.history.back();
    } else {
      setShowDrawer(false);
    }
  }, []);

  const handleSelectChapter = useCallback(
    (idx: number) => {
      if (window.history.state?.screen === 'drawer') {
        window.history.replaceState({ screen: 'player' }, '');
      }
      setShowDrawer(false);
      advanceToChapter(idx, true);
    },
    [advanceToChapter],
  );

  // Sync browser/Android hardware Back presses with in-app navigation stack
  useEffect(() => {
    if (!window.history.state?.screen) {
      window.history.replaceState({ screen: 'library' }, '');
    }
    const onPopState = (e: PopStateEvent) => {
      const screen = (e.state as { screen?: string } | null)?.screen ?? 'library';
      if (screen === 'library' || screen === 'settings' || screen === 'sources') {
        returnToLibraryState();
      } else if (screen === 'player') {
        setView('player');
        setShowDrawer(false);
      } else if (screen === 'drawer') {
        setView('player');
        setShowDrawer(true);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [returnToLibraryState]);

  const handleChangeVoice = useCallback((nextVoice: VoiceId) => {
    setVoiceId(nextVoice);
    saveVoiceId(nextVoice);
    narratorRef.current?.setVoice(nextVoice);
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
      } else if (e.key.toLowerCase() === 'h') {
        setUiVisible((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advanceToChapter, handleTogglePlay]);

  // Verification hook for automated browser inspection
  useEffect(() => {
    window.__storybookFilm = {
      getState: () => ({
        view,
        chapterIndex,
        chapterId: chapter.id,
        progress,
        hasStarted,
        hasEnded,
        isPlaying,
        narratorEnabled,
        narratorStatus,
        voiceId,
        uiVisible,
        showDrawer,
      }),
      openStory: handleOpenStory,
      goToLibrary: handleBackToLibrary,
      startFilm: () => {
        setView('player');
        handleStart();
      },
      goToChapter: (idx: number) => {
        setView('player');
        advanceToChapter(idx, false);
      },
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
    handleBackToLibrary,
    handleOpenStory,
    handleStart,
    hasEnded,
    hasStarted,
    isPlaying,
    narratorEnabled,
    narratorStatus,
    progress,
    showDrawer,
    uiVisible,
    view,
    voiceId,
  ]);

  if (view === 'library') {
    return (
      <StoryLibrary
        voiceId={voiceId}
        onChangeVoice={handleChangeVoice}
        onSelectStory={handleOpenStory}
      />
    );
  }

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
        onStart={handleStart}
        onReplay={() => advanceToChapter(0, true)}
        onTogglePlay={handleTogglePlay}
        onPrev={() => advanceToChapter(chapterIndex - 1, true)}
        onNext={() => advanceToChapter(chapterIndex + 1, true)}
        onSelectChapter={handleSelectChapter}
        onSeek={handleSeek}
        onToggleNarrator={handleToggleNarrator}
        onToggleDrawer={handleToggleDrawer}
        onToggleFullscreen={handleToggleFullscreen}
        onRetryNarrator={() => {
          setNarratorError(null);
          void narratorRef.current?.playChapter(chapter.id, 0);
        }}
        onBackToLibrary={handleBackToLibrary}
      />
    </div>
  );
}
