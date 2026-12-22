import { useEffect, useRef } from 'react';
import { BookEngineState, PopUpBookEngine } from '../story/bookEngine.ts';

interface PopUpBookCanvasProps {
  engineRef: React.MutableRefObject<PopUpBookEngine | null>;
  onStateChange: (state: BookEngineState) => void;
}

/**
 * Isolated WebGL viewport wrapper that mounts the Three.js PopUpBookEngine
 * exactly once without tearing down the canvas on React state updates.
 */
export function PopUpBookCanvas({ engineRef, onStateChange }: PopUpBookCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const callbackRef = useRef(onStateChange);
  callbackRef.current = onStateChange;

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new PopUpBookEngine(el, {
      onStateChange: (next) => callbackRef.current(next),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [engineRef]);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-full bg-[#050403] cursor-grab active:cursor-grabbing"
      aria-label="3D Architectural Pop-Up Storybook Canvas"
    />
  );
}
