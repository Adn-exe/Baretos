import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDownIcon, ArrowUpRightIcon } from './ui/icons';

gsap.registerPlugin(ScrollTrigger);

const TOTAL_FRAMES = 241;
const frameUrl = (index: number) =>
  `/assets/hero-sequence/frame-${String(index + 1).padStart(3, '0')}.webp`;

export function ScrollHeroSequence() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!section || !stage || !canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const images: (HTMLImageElement | null)[] = new Array(TOTAL_FRAMES).fill(null);
    let currentTargetFrame = motionQuery.matches ? TOTAL_FRAMES - 1 : 0;
    let lastDrawnActual = -1;
    let cancelled = false;

    const drawCover = (img: HTMLImageElement) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = stage.clientWidth || window.innerWidth;
      const cssH = stage.clientHeight || window.innerHeight;
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      if (!iw || !ih) return;

      const isPortrait = targetW < targetH;
      const scale = isPortrait
        ? Math.max(targetW / iw, (targetH * 0.56) / ih)
        : Math.max(targetW / iw, targetH / ih);
      const drawW = iw * scale;
      const drawH = ih * scale;
      const dx = (targetW - drawW) * 0.5;
      const dy = isPortrait ? (targetH - drawH) * 0.45 : (targetH - drawH) * 0.5;

      const bgGrad = ctx.createRadialGradient(
        targetW * 0.5,
        targetH * 0.45,
        targetW * 0.08,
        targetW * 0.5,
        targetH * 0.5,
        Math.max(targetW, targetH) * 0.72
      );
      bgGrad.addColorStop(0, '#2a1804');
      bgGrad.addColorStop(1, '#100902');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, targetW, targetH);

      ctx.drawImage(img, dx, dy, drawW, drawH);

      if (isPortrait) {
        const topFade = ctx.createLinearGradient(0, dy, 0, dy + drawH * 0.18);
        topFade.addColorStop(0, '#120a02');
        topFade.addColorStop(1, 'rgba(18, 10, 2, 0)');
        ctx.fillStyle = topFade;
        ctx.fillRect(0, Math.max(0, dy - 2), targetW, drawH * 0.18 + 4);

        const bottomFade = ctx.createLinearGradient(0, dy + drawH * 0.78, 0, dy + drawH);
        bottomFade.addColorStop(0, 'rgba(16, 9, 2, 0)');
        bottomFade.addColorStop(1, '#100902');
        ctx.fillStyle = bottomFade;
        ctx.fillRect(0, dy + drawH * 0.78, targetW, drawH * 0.24 + 4);
      }
    };

    const findBestLoaded = (target: number): number => {
      const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, target));
      const direct = images[clamped];
      if (direct && direct.complete && direct.naturalWidth > 0) return clamped;

      for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
        const prev = clamped - offset;
        if (prev >= 0) {
          const img = images[prev];
          if (img && img.complete && img.naturalWidth > 0) return prev;
        }
        const next = clamped + offset;
        if (next < TOTAL_FRAMES) {
          const img = images[next];
          if (img && img.complete && img.naturalWidth > 0) return next;
        }
      }
      return -1;
    };

    const renderFrame = (target: number, force = false) => {
      currentTargetFrame = target;
      const best = findBestLoaded(target);
      if (best === -1) return;
      if (!force && best === lastDrawnActual) return;
      const img = images[best];
      if (!img) return;
      drawCover(img);
      lastDrawnActual = best;
    };

    const loadSingle = (idx: number, highPriority = false): Promise<void> =>
      new Promise(resolve => {
        if (cancelled || images[idx]) {
          resolve();
          return;
        }
        const img = new Image();
        if (highPriority) {
          img.fetchPriority = 'high';
        }
        img.decoding = 'async';
        img.onload = () => {
          if (!cancelled) {
            if (idx === currentTargetFrame || lastDrawnActual === -1) {
              renderFrame(currentTargetFrame, true);
            }
          }
          resolve();
        };
        img.onerror = () => resolve();
        images[idx] = img;
        img.src = frameUrl(idx);
      });

    // Progressive preload: frame 0 + last frame immediately, then 4x keyframes, then fill-in
    const preloadSequence = async () => {
      await Promise.all([loadSingle(0, true), loadSingle(TOTAL_FRAMES - 1, true)]);
      if (cancelled || motionQuery.matches) return;

      const keyframes: number[] = [];
      const rest: number[] = [];
      for (let i = 1; i < TOTAL_FRAMES - 1; i++) {
        if (i % 4 === 0) keyframes.push(i);
        else rest.push(i);
      }

      const loadInBatches = async (indices: number[], batchSize: number) => {
        for (let i = 0; i < indices.length; i += batchSize) {
          if (cancelled) return;
          const chunk = indices.slice(i, i + batchSize);
          await Promise.all(chunk.map(idx => loadSingle(idx)));
        }
      };

      await loadInBatches(keyframes, 8);
      await loadInBatches(rest, 10);
    };

    preloadSequence();

    const ro = new ResizeObserver(() => {
      renderFrame(currentTargetFrame, true);
    });
    ro.observe(stage);

    if (motionQuery.matches) {
      if (scrimRef.current) scrimRef.current.style.opacity = '0.58';
      if (cueRef.current) cueRef.current.style.display = 'none';
      if (logoRef.current) {
        logoRef.current.style.opacity = '1';
        logoRef.current.style.transform = 'none';
      }
      return () => {
        cancelled = true;
        ro.disconnect();
      };
    }

    const mm = gsap.matchMedia();
    const playhead = { frame: 0 };

    mm.add(
      {
        isDesktop: '(min-width: 701px)',
        isMobile: '(max-width: 700px)'
      },
      context => {
        const isMobile = Boolean(context.conditions?.isMobile);
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            pin: stage,
            start: 'top top',
            end: isMobile ? '+=220%' : '+=320%',
            scrub: 0.55,
            anticipatePin: 1,
            invalidateOnRefresh: true
          }
        });

        tl.to(
          playhead,
          {
            frame: TOTAL_FRAMES - 1,
            ease: 'none',
            duration: 0.8,
            onUpdate: () => {
              renderFrame(Math.round(playhead.frame));
            }
          },
          0
        );

        if (cueRef.current) {
          tl.to(
            cueRef.current,
            {
              opacity: 0,
              y: 12,
              ease: 'power1.out',
              duration: 0.08
            },
            0
          );
        }

        if (scrimRef.current) {
          tl.to(
            scrimRef.current,
            {
              opacity: 0.62,
              ease: 'power2.inOut',
              duration: 0.14
            },
            0.76
          );
        }

        tl.to(
          canvas,
          {
            scale: 1.04,
            ease: 'power2.out',
            duration: 0.2
          },
          0.78
        );

        if (logoRef.current) {
          tl.set(logoRef.current, { pointerEvents: 'none' }, 0);
          tl.set(logoRef.current, { pointerEvents: 'auto' }, 0.84);
          tl.fromTo(
            logoRef.current,
            { opacity: 0, y: 28, scale: 0.93 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              ease: 'power3.out',
              duration: 0.14
            },
            0.82
          );
        }

        // Gentle breathing hold on the branded end frame before unpinning
        tl.to({}, { duration: 0.04 }, 0.96);
      }
    );

    return () => {
      cancelled = true;
      ro.disconnect();
      mm.revert();
    };
  }, []);

  return (
    <section ref={sectionRef} className="seq-hero" aria-label="Baretos animated showcase">
      <div ref={stageRef} className="seq-stage">
        <canvas ref={canvasRef} className="seq-canvas" />
        <div ref={scrimRef} className="seq-scrim" aria-hidden="true" />

        <div ref={cueRef} className="seq-cue">
          <span>Scroll to explore</span>
          <span className="seq-cue-pill" aria-hidden="true">
            <ArrowDownIcon size={14} />
          </span>
        </div>

        <div ref={logoRef} className="seq-logo-lockup">
          <img
            src="/assets/baretos.png"
            alt="Baretos"
            className="seq-brand-logo"
            width="360"
            height="148"
          />
          <p className="seq-tagline">Rooted in Kerala. Crafted for the World.</p>
          <a className="seq-cta" href="#discover">
            <span>Explore Our Ranges</span>
            <ArrowUpRightIcon size={16} />
          </a>
        </div>
      </div>
    </section>
  );
}
