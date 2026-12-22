import { useEffect, useRef } from 'react';
import { AtmosphereKind } from '../story/chapters.ts';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  speed: number;
  rot: number;
  rotSpeed: number;
  hue: 'gold' | 'petal' | 'aqua' | 'white';
}

interface AtmosphereLayerProps {
  kind: AtmosphereKind;
  accentHex: string;
  playing: boolean;
}

function createParticles(kind: AtmosphereKind, count: number): Particle[] {
  const arr: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const isPetal = kind === 'petals' && i % 2 === 0;
    const isOasis = kind === 'oasis' && i % 3 === 0;
    arr.push({
      x: Math.random(),
      y: Math.random(),
      vx: isPetal ? 0.018 + Math.random() * 0.022 : (Math.random() - 0.5) * 0.012,
      vy:
        kind === 'ascension'
          ? -(0.022 + Math.random() * 0.032)
          : isPetal
            ? 0.018 + Math.random() * 0.024
            : -(0.008 + Math.random() * 0.014),
      size: isPetal ? 4 + Math.random() * 5 : 1.4 + Math.random() * 3.4,
      alpha: 0.25 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      speed: 0.8 + Math.random() * 1.4,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 1.8,
      hue: isPetal ? 'petal' : isOasis ? 'aqua' : kind === 'stars' && i % 3 === 0 ? 'white' : 'gold',
    });
  }
  return arr;
}

function buildGlowSprite(inner: string, mid: string, outer: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const gctx = c.getContext('2d');
  if (gctx) {
    const rg = gctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, inner);
    rg.addColorStop(0.38, mid);
    rg.addColorStop(1, outer);
    gctx.fillStyle = rg;
    gctx.fillRect(0, 0, 64, 64);
  }
  return c;
}

/**
 * Full-bleed Canvas 2D cinematic atmosphere overlay rendering soft volumetric
 * sunbeams, twinkling starlight sparkles, drifting golden lantern embers, and
 * fluttering apricot blossom petals tailored per chapter.
 */
export function AtmosphereLayer({ kind, accentHex, playing }: AtmosphereLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const kindRef = useRef<AtmosphereKind>(kind);
  const accentRef = useRef<string>(accentHex);
  const playingRef = useRef<boolean>(playing);

  kindRef.current = kind;
  accentRef.current = accentHex;
  playingRef.current = playing;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sprites = {
      gold: buildGlowSprite('rgba(255, 240, 190, 1)', 'rgba(244, 190, 96, 0.42)', 'rgba(244, 190, 96, 0)'),
      white: buildGlowSprite('rgba(255, 252, 242, 1)', 'rgba(255, 238, 195, 0.4)', 'rgba(255, 238, 195, 0)'),
      aqua: buildGlowSprite('rgba(205, 250, 252, 1)', 'rgba(110, 210, 220, 0.42)', 'rgba(110, 210, 220, 0)'),
    };

    let particles = createParticles(kindRef.current, 42);
    let lastKind = kindRef.current;
    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;
    let lastDraw = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      rafId = requestAnimationFrame(draw);
      // Pace smoothly (~30fps when active, ~15fps when paused) to keep GPU/CPU breezy
      const minInterval = playingRef.current ? 32 : 66;
      if (now - lastDraw < minInterval) return;
      lastDraw = now;

      const dt = Math.min(0.08, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      elapsed += dt * (playingRef.current ? 1.0 : 0.55);

      if (lastKind !== kindRef.current) {
        lastKind = kindRef.current;
        particles = createParticles(lastKind, lastKind === 'stars' || lastKind === 'ascension' ? 50 : 38);
      }

      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      // Soft volumetric light shafts for sunbeams / stars / ascension
      if (lastKind === 'sunbeams' || lastKind === 'ascension' || lastKind === 'stars') {
        const rayCount = lastKind === 'ascension' ? 4 : 3;
        for (let i = 0; i < rayCount; i++) {
          const sway = Math.sin(elapsed * 0.28 + i * 1.9) * 0.035;
          const cx = w * (lastKind === 'ascension' ? 0.5 + (i - 1.5) * 0.11 : 0.34 + i * 0.16 + sway);
          const rayW = w * (lastKind === 'ascension' ? 0.12 : 0.15);
          const grad = ctx.createLinearGradient(cx, 0, cx + w * 0.08, h * 0.85);
          const peakAlpha = lastKind === 'ascension' ? 0.12 : 0.075;
          const pulse = 0.72 + Math.sin(elapsed * 0.65 + i * 1.3) * 0.28;
          grad.addColorStop(0, `rgba(255, 232, 174, ${(peakAlpha * pulse).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(255, 214, 140, ${(peakAlpha * 0.36 * pulse).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(255, 214, 140, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(cx - rayW * 0.35, 0);
          ctx.lineTo(cx + rayW * 0.35, 0);
          ctx.lineTo(cx + rayW * 1.35, h);
          ctx.lineTo(cx - rayW * 0.75, h);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Gentle cached glow particles (fireflies, petals, stardust)
      for (const p of particles) {
        p.x += (p.vx + Math.sin(elapsed * 0.9 + p.phase) * 0.004) * dt * (playingRef.current ? 1 : 0.55);
        p.y += p.vy * dt * (playingRef.current ? 1 : 0.55);
        p.rot += p.rotSpeed * dt;

        if (p.x > 1.06) p.x = -0.04;
        if (p.x < -0.06) p.x = 1.04;
        if (p.y > 1.06) p.y = -0.04;
        if (p.y < -0.06) p.y = 1.04;

        const twinkle = 0.42 + 0.58 * (Math.sin(elapsed * p.speed * 2.1 + p.phase) * 0.5 + 0.5);
        const a = p.alpha * twinkle;
        const px = p.x * w;
        const py = p.y * h;

        if (p.hue === 'petal') {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(p.rot);
          ctx.globalAlpha = a * 0.82;
          ctx.fillStyle = '#F7C9B6';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.46, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          const drawSize = p.size * 7.6;
          ctx.globalAlpha = a;
          ctx.drawImage(sprites[p.hue], px - drawSize * 0.5, py - drawSize * 0.5, drawSize, drawSize);
        }
      }
      ctx.globalAlpha = 1;
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
