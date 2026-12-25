import { useEffect, useRef, useState } from 'react';
import { CHAPTER_SCENES, resolveChapterArtwork } from '../story/artwork.ts';
import { ChapterSpec, evaluateShotFrame } from '../story/chapters.ts';
import { AtmosphereLayer } from './AtmosphereLayer.tsx';

interface StorybookFilmProps {
  chapter: ChapterSpec;
  progress: number; // 0..1 within current chapter
  isPlaying: boolean;
  onCanvasClick?: () => void;
}

/**
 * Full-bleed cinema stage presenting hand-painted storybook illustrations with
 * smooth 1.4s cross-dissolves (both across chapters and mid-chapter scene cues),
 * real-time Ken Burns multi-shot camera movement, subtle pointer parallax, and
 * live Canvas 2D atmospheric layers.
 */
export function StorybookFilm({ chapter, progress, isPlaying, onCanvasClick }: StorybookFilmProps) {
  const scene = resolveChapterArtwork(chapter.id, progress, chapter.atmosphere);
  const [prevShot, setPrevShot] = useState<{ src: string; transform: string } | null>(null);
  const [activeVisible, setActiveVisible] = useState(true);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia('(orientation: portrait)').matches,
  );
  const prevSceneRef = useRef<{ key: string; src: string }>({ key: scene.key, src: scene.src });
  const lastTransformRef = useRef<string>('translate3d(0%, 0%, 0) scale(1.06)');
  const fadeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(orientation: portrait)');
    const onChange = () => setIsPortrait(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Preload secondary scene cues inside the active chapter so cross-dissolves never flash
  useEffect(() => {
    const cues = CHAPTER_SCENES[chapter.id];
    if (!cues) return;
    for (const cue of cues) {
      const img = new Image();
      img.src = cue.src;
    }
  }, [chapter.id]);

  const shot = evaluateShotFrame(chapter, progress);
  const currentArt = scene.src;
  const portraitScale = 1 + (shot.scale - 1) * 0.25;
  const transformActive = isPortrait
    ? `translate3d(0%, 0%, 0) scale(${portraitScale.toFixed(4)})`
    : `translate3d(${(shot.x + parallax.x).toFixed(2)}%, ${(shot.y + parallax.y).toFixed(2)}%, 0) scale(${shot.scale.toFixed(4)})`;

  // Trigger smooth cross-dissolve whenever active chapter or mid-chapter scene cue changes
  useEffect(() => {
    if (prevSceneRef.current.key !== scene.key) {
      const oldSrc = prevSceneRef.current.src;
      const oldTransform = lastTransformRef.current;
      prevSceneRef.current = { key: scene.key, src: scene.src };

      setPrevShot({ src: oldSrc, transform: oldTransform });
      setActiveVisible(false);

      const raf = requestAnimationFrame(() => {
        setActiveVisible(true);
      });

      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
      fadeTimerRef.current = window.setTimeout(() => {
        setPrevShot(null);
      }, 1450);

      return () => {
        cancelAnimationFrame(raf);
      };
    }
  }, [scene.key, scene.src]);

  // Keep outgoing transform up-to-date after cross-dissolve settles
  useEffect(() => {
    lastTransformRef.current = transformActive;
  }, [transformActive]);

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, []);

  // Gentle mouse parallax for organic 2.5D storybook depth
  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
      const nx = (e.clientX / (window.innerWidth || 1) - 0.5) * 2; // -1..1
      const ny = (e.clientY / (window.innerHeight || 1) - 0.5) * 2;
      setParallax({ x: -nx * 0.85, y: -ny * 0.65 });
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, []);

  const prevArt = prevShot ? prevShot.src : null;

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#07050a]"
      onClick={onCanvasClick}
    >
      {/* Outgoing illustration fading smoothly beneath during cross-dissolve */}
      {prevArt && prevShot && (
        <div
          aria-hidden="true"
          className="absolute inset-0 will-change-transform"
          style={{
            opacity: activeVisible ? 0 : 1,
            transition: 'opacity 1.35s ease-in-out',
          }}
        >
          {isPortrait && (
            <img
              src={prevArt}
              alt=""
              className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl select-none"
              draggable={false}
            />
          )}
          <img
            src={prevArt}
            alt=""
            className={`relative h-full w-full object-center select-none ${
              isPortrait ? 'object-contain' : 'object-cover'
            }`}
            style={{ transform: prevShot.transform, transformOrigin: '50% 48%' }}
            draggable={false}
          />
        </div>
      )}

      {/* Active illustration: full-bleed Ken Burns on landscape, uncropped ambient-framed on portrait phones */}
      <div
        className="absolute inset-0 will-change-transform"
        style={{
          opacity: activeVisible ? 1 : 0,
          transition: 'opacity 1.35s ease-in-out',
        }}
      >
        {isPortrait && (
          <img
            src={currentArt}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl select-none"
            draggable={false}
          />
        )}
        <img
          src={currentArt}
          alt={chapter.titleFa}
          className={`relative h-full w-full object-center select-none will-change-transform ${
            isPortrait ? 'object-contain' : 'object-cover'
          }`}
          style={{
            transform: transformActive,
            transformOrigin: '50% 48%',
            transition: 'transform 0.22s linear',
          }}
          draggable={false}
        />
      </div>

      {/* Live Canvas 2D atmospheric lighting, volumetric sunbeams, stars, petals & fireflies */}
      <AtmosphereLayer kind={scene.atmosphere} accentHex={chapter.accentHex} playing={isPlaying} />

      {/* Warm film framing vignette & edge scrims for effortless Persian readability */}
      <div className="cinema-vignette pointer-events-none absolute inset-0" />
      <div className="header-scrim pointer-events-none absolute inset-x-0 top-0 h-44" />
      <div className="subtitle-scrim pointer-events-none absolute inset-x-0 bottom-0 h-64" />
    </div>
  );
}
