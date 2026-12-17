import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

interface SequencePreloaderProps {
  progress: number;
  ready: boolean;
  onComplete: () => void;
}

interface Point {
  x: number;
  y: number;
}

const POINT_COUNT = 40;
const PHRASES = [
  'Preparing crunch',
  'Selecting Kerala Nendran',
  'Crafting authentic flavours',
  'Ready to explore'
];

function buildBananaPoints(count: number): Point[] {
  const half = count / 2;
  const rot = -0.32;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  const pts: Point[] = [];

  for (let i = 0; i < count; i++) {
    const isOuter = i < half;
    const u = isOuter ? i / (half - 1) : 1 - (i - half) / (half - 1);
    const y = -0.88 + 1.76 * u;
    const curve = -0.32 * (1 - y * y);
    const swell = Math.pow(Math.max(0, Math.sin(u * Math.PI)), 0.72);
    const x = isOuter ? curve + 0.27 * swell : curve - 0.13 * swell;

    pts.push({
      x: x * cosR - y * sinR,
      y: x * sinR + y * cosR
    });
  }
  return pts;
}

function buildPotatoPoints(count: number): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    const wobble =
      1 + 0.065 * Math.sin(2 * angle + 0.55) + 0.04 * Math.cos(3 * angle - 0.35);
    pts.push({
      x: Math.cos(angle) * 0.58 * wobble,
      y: Math.sin(angle) * 0.74 * wobble
    });
  }
  return pts;
}

const BANANA_PTS = buildBananaPoints(POINT_COUNT);
const POTATO_PTS = buildPotatoPoints(POINT_COUNT);

export function SequencePreloader({ progress, ready, onComplete }: SequencePreloaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const morphCanvasRef = useRef<HTMLCanvasElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const phraseTrackRef = useRef<HTMLDivElement>(null);
  const displayPct = useRef({ value: 0 });
  const exitedRef = useRef(false);
  const [hidden, setHidden] = useState(false);

  // Lock page/Lenis scrolling while preloader is active
  useEffect(() => {
    const hasTargetHash =
      document.documentElement.classList.contains('skip-preloader') ||
      (Boolean(window.location.hash) && window.location.hash !== '#top');
    if (hasTargetHash) return;

    document.documentElement.style.overflow = 'hidden';
    window.dispatchEvent(new CustomEvent('baretos:scroll-lock', { detail: { locked: true } }));

    return () => {
      document.documentElement.style.overflow = '';
      window.dispatchEvent(new CustomEvent('baretos:scroll-lock', { detail: { locked: false } }));
    };
  }, []);

  // Banana <-> Potato point morphing loop
  useEffect(() => {
    const canvas = morphCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 68;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const morph = { t: 0 };

    const drawPoints = () => {
      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;
      const radiusScale = size * 0.36;

      for (let i = 0; i < POINT_COUNT; i++) {
        const a = BANANA_PTS[i];
        const b = POTATO_PTS[i];
        const x = cx + (a.x + (b.x - a.x) * morph.t) * radiusScale;
        const y = cy + (a.y + (b.y - a.y) * morph.t) * radiusScale;

        const isAccent = i % 5 === 0;
        ctx.fillStyle = isAccent ? 'rgba(253, 227, 0, 0.92)' : 'rgba(247, 241, 225, 0.78)';
        ctx.beginPath();
        ctx.arc(x, y, isAccent ? 2 : 1.45, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    drawPoints();

    const tween = gsap.to(morph, {
      t: 1,
      duration: 1.45,
      ease: 'power2.inOut',
      repeat: -1,
      yoyo: true,
      repeatDelay: 0.4,
      onUpdate: drawPoints
    });

    return () => {
      tween.kill();
    };
  }, []);

  // Vertical roll-up text transition across sentences
  useEffect(() => {
    const track = phraseTrackRef.current;
    if (!track) return;

    const tl = gsap.timeline();
    for (let i = 1; i < PHRASES.length; i++) {
      tl.to(
        track,
        {
          yPercent: -(i * 100) / PHRASES.length,
          duration: 0.52,
          ease: 'power3.inOut'
        },
        i * 1.05
      );
    }

    return () => {
      tl.kill();
    };
  }, []);

  // Smoothly animate progress bar toward live load progress
  useEffect(() => {
    const target = ready ? 100 : Math.min(99, Math.max(0, progress));
    gsap.to(displayPct.current, {
      value: target,
      duration: 0.4,
      ease: 'power2.out',
      onUpdate: () => {
        const v = Math.round(displayPct.current.value);
        if (fillRef.current) {
          fillRef.current.style.transform = `scaleX(${displayPct.current.value / 100})`;
        }
        if (pctRef.current) {
          pctRef.current.textContent = `${v}%`;
        }
      }
    });
  }, [progress, ready]);

  // Curtain-up exit transition once ready
  useEffect(() => {
    if (!ready || exitedRef.current || !rootRef.current) return;
    exitedRef.current = true;

    const tl = gsap.timeline({
      onComplete: () => {
        document.documentElement.style.overflow = '';
        window.dispatchEvent(new CustomEvent('baretos:scroll-lock', { detail: { locked: false } }));
        setHidden(true);
        onComplete();
      }
    });

    tl.to(displayPct.current, {
      value: 100,
      duration: 0.25,
      ease: 'power2.out',
      onUpdate: () => {
        if (fillRef.current) {
          fillRef.current.style.transform = `scaleX(${displayPct.current.value / 100})`;
        }
        if (pctRef.current) {
          pctRef.current.textContent = `${Math.round(displayPct.current.value)}%`;
        }
      }
    });

    if (innerRef.current) {
      tl.to(
        innerRef.current,
        {
          opacity: 0,
          y: -24,
          duration: 0.35,
          ease: 'power2.in'
        },
        '+=0.05'
      );
    }

    tl.to(
      rootRef.current,
      {
        yPercent: -100,
        duration: 0.82,
        ease: 'power4.inOut'
      },
      '-=0.18'
    );
  }, [ready, onComplete]);

  if (hidden) return null;

  return (
    <div
      ref={rootRef}
      className="seq-preloader"
      role="status"
      aria-live="polite"
      aria-label="Loading Baretos experience"
    >
      <div ref={innerRef} className="seq-preloader-inner">
        <img
          src="/assets/baretos.png"
          alt="Baretos"
          className="seq-preloader-logo"
          width="220"
          height="90"
        />

        <div className="seq-progress-block">
          <div className="seq-progress-track">
            <div ref={fillRef} className="seq-progress-fill" />
          </div>
          <div className="seq-progress-meta">
            <div className="seq-phrase-mask">
              <div ref={phraseTrackRef} className="seq-phrase-track">
                {PHRASES.map(phrase => (
                  <span key={phrase} className="seq-phrase-line">
                    {phrase}
                  </span>
                ))}
              </div>
            </div>
            <span ref={pctRef} className="seq-progress-pct">0%</span>
          </div>
        </div>
      </div>

      <div className="seq-morph-corner" aria-hidden="true">
        <canvas ref={morphCanvasRef} className="seq-morph-canvas" />
      </div>
    </div>
  );
}
