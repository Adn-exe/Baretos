import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDownIcon, ChevronRightIcon } from './ui/icons';
import { SequencePreloader } from './SequencePreloader';

gsap.registerPlugin(ScrollTrigger);

const TOTAL_FRAMES = 241;
const MIN_PRELOADER_MS = 4200;
const MAX_WAIT_MS = 6800;
const SEQUENCE_VERSION = '20261219-nendran';
const frameUrl = (index: number, mobilePortrait: boolean) =>
  `/${mobilePortrait ? 'assets/hero-sequence-mobile' : 'assets/hero-sequence'}/frame-${String(index + 1).padStart(3, '0')}.webp?v=${SEQUENCE_VERSION}`;

const STORY_BEATS = [
  {
    eyebrow: 'Kerala · Harvest Morning',
    headline: 'Grown in fertile Kerala soil.',
    enter: 0.02,
    exit: 0.16
  },
  {
    eyebrow: 'Direct Farm Sourcing',
    headline: 'Hand-picked at peak maturity.',
    enter: 0.21,
    exit: 0.39
  },
  {
    eyebrow: 'Nature’s Finest Pair',
    headline: 'Pure ingredients. Honest craft.',
    enter: 0.44,
    exit: 0.63
  }
];

export function ScrollHeroSequence() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const packsRef = useRef<HTMLDivElement>(null);
  const bumbeeRef = useRef<HTMLElement>(null);
  const banaknowsRef = useRef<HTMLElement>(null);
  const beatRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [showPreloader, setShowPreloader] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [preloaderReady, setPreloaderReady] = useState(false);

  const handlePreloaderDone = useCallback(() => {
    setShowPreloader(false);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!section || !stage || !canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobilePortrait = window.matchMedia('(max-aspect-ratio: 1/1)').matches;
    const hasTargetHash = Boolean(window.location.hash) && window.location.hash !== '#top';
    const skipPreloader =
      hasTargetHash || document.documentElement.classList.contains('skip-preloader');
    const images: (HTMLImageElement | null)[] = new Array(TOTAL_FRAMES).fill(null);
    let currentTargetFrame = motionQuery.matches ? TOTAL_FRAMES - 1 : 0;
    let lastDrawnActual = -1;
    let cancelled = false;
    let loadedCount = 0;
    let allLoaded = false;
    const startTime = performance.now();

    const drawCover = (img: HTMLImageElement) => {
      const cssW = stage.clientWidth || window.innerWidth;
      const cssH = stage.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, cssW < cssH ? 1.5 : 2);
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      if (!iw || !ih) return;

      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const scale = Math.max(targetW / iw, targetH / ih);
      const drawW = iw * scale;
      const drawH = ih * scale;
      const dx = (targetW - drawW) * 0.5;
      const dy = (targetH - drawH) * 0.5;

      ctx.fillStyle = '#140c02';
      ctx.fillRect(0, 0, targetW, targetH);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, dx, dy, drawW, drawH);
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
          loadedCount += 1;
          if (!cancelled) {
            if (idx === currentTargetFrame || lastDrawnActual === -1) {
              renderFrame(currentTargetFrame, true);
            }
          }
          resolve();
        };
        img.onerror = () => {
          loadedCount += 1;
          resolve();
        };
        images[idx] = img;
        img.src = frameUrl(idx, mobilePortrait);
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
      allLoaded = true;
    };

    preloadSequence();

    if (skipPreloader) {
      setShowPreloader(false);
    }

    let progressRaf = 0;
    if (!motionQuery.matches && !skipPreloader) {
      const tickProgress = () => {
        if (cancelled) return;
        const elapsed = performance.now() - startTime;
        const timeFraction = Math.min(1, elapsed / MIN_PRELOADER_MS);
        const frameFraction = loadedCount / TOTAL_FRAMES;
        const combinedPct = Math.round(Math.min(timeFraction, Math.max(frameFraction, 0.08)) * 100);
        setLoadProgress(prev => (combinedPct > prev ? combinedPct : prev));

        if (elapsed >= MIN_PRELOADER_MS && (allLoaded || elapsed >= MAX_WAIT_MS)) {
          try {
            sessionStorage.setItem('baretos_seq_loaded', '1');
          } catch {}
          setLoadProgress(100);
          setPreloaderReady(true);
          return;
        }
        progressRaf = requestAnimationFrame(tickProgress);
      };
      progressRaf = requestAnimationFrame(tickProgress);
    }

    const ro = new ResizeObserver(() => {
      renderFrame(currentTargetFrame, true);
    });
    ro.observe(stage);

    if (motionQuery.matches) {
      setShowPreloader(false);
      if (scrimRef.current) scrimRef.current.style.opacity = '0.58';
      if (cueRef.current) cueRef.current.style.display = 'none';
      if (bumbeeRef.current) bumbeeRef.current.style.opacity = '1';
      if (banaknowsRef.current) banaknowsRef.current.style.opacity = '1';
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
    let activeTrigger: ScrollTrigger | undefined;
    const frameFromProgress = (progress: number) => {
      const t = Math.min(1, Math.max(0, progress / 0.8));
      return Math.round(t * (TOTAL_FRAMES - 1));
    };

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
            end: isMobile ? '+=200%' : '+=340%',
            scrub: isMobile ? 0.85 : 1.0,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: self => {
              renderFrame(frameFromProgress(self.progress));
            },
            onRefresh: self => {
              renderFrame(frameFromProgress(self.progress), true);
            }
          }
        });
        activeTrigger = tl.scrollTrigger;

        // Keep total timeline duration 1.0 aligned with progress 0 -> 1
        tl.to({}, { duration: 0.8 }, 0);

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

        STORY_BEATS.forEach((beat, idx) => {
          const el = beatRefs.current[idx];
          if (!el) return;
          tl.fromTo(
            el,
            { opacity: 0, y: 18 },
            { opacity: 1, y: 0, ease: 'power2.out', duration: 0.06 },
            beat.enter
          );
          tl.to(
            el,
            { opacity: 0, y: -14, ease: 'power2.in', duration: 0.055 },
            beat.exit
          );
        });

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

        if (bumbeeRef.current) {
          tl.fromTo(
            bumbeeRef.current,
            { opacity: 0, x: -32, y: -44, scale: 0.24, rotation: -14 },
            { opacity: 1, x: -10, y: -88, scale: 0.86, rotation: 5, ease: 'power2.out', duration: 0.06 },
            0.68
          ).to(
            bumbeeRef.current,
            { x: 0, y: 0, scale: 1, rotation: 0, ease: 'back.out(1.4)', duration: 0.06 },
            0.74
          );
        }

        if (banaknowsRef.current) {
          tl.fromTo(
            banaknowsRef.current,
            { opacity: 0, x: -24, y: -48, scale: 0.24, rotation: 14 },
            { opacity: 1, x: -8, y: -92, scale: 0.86, rotation: -5, ease: 'power2.out', duration: 0.06 },
            0.7
          ).to(
            banaknowsRef.current,
            { x: 0, y: 0, scale: 1, rotation: 0, ease: 'back.out(1.4)', duration: 0.06 },
            0.76
          );
        }

        // Gentle breathing hold on the branded end frame before unpinning
        tl.to({}, { duration: 0.04 }, 0.96);
      }
    );

    if (hasTargetHash) {
      requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        const targetId = window.location.hash.slice(1);
        const target = targetId ? document.getElementById(targetId) : null;
        if (target) {
          target.scrollIntoView({ behavior: 'auto' });
        }
      });
    } else if (skipPreloader) {
      requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        if (activeTrigger) {
          const endPos = activeTrigger.start + (activeTrigger.end - activeTrigger.start) * 0.96;
          window.scrollTo(0, endPos);
          ScrollTrigger.update();
        }
        renderFrame(TOTAL_FRAMES - 1, true);
      });
    }

    return () => {
      cancelled = true;
      if (progressRaf) cancelAnimationFrame(progressRaf);
      ro.disconnect();
      mm.revert();
    };
  }, []);

  return (
    <>
      {showPreloader && (
        <SequencePreloader
          progress={loadProgress}
          ready={preloaderReady}
          onComplete={handlePreloaderDone}
        />
      )}
      <section ref={sectionRef} className="seq-hero" aria-label="Baretos animated showcase">
      <div ref={stageRef} className="seq-stage">
        <canvas ref={canvasRef} className="seq-canvas" />
        <div className="seq-story-grad" aria-hidden="true" />
        <div ref={packsRef} className="seq-packs" aria-hidden="true">
          <figure ref={bumbeeRef} className="seq-pack-item seq-pack-bumbee">
            <img
              src="/assets/bumbee-creamyonion.webp"
              alt=""
              width="360"
              height="480"
              loading="eager"
              decoding="async"
            />
          </figure>
          <figure ref={banaknowsRef} className="seq-pack-item seq-pack-banaknows">
            <img
              src="/assets/jalapeno-01.webp"
              alt=""
              width="360"
              height="480"
              loading="eager"
              decoding="async"
            />
          </figure>
        </div>
        <div ref={scrimRef} className="seq-scrim" aria-hidden="true" />

        <div className="seq-story" aria-hidden="true">
          {STORY_BEATS.map((beat, idx) => (
            <div
              key={beat.headline}
              ref={el => {
                beatRefs.current[idx] = el;
              }}
              className="seq-beat"
            >
              <span className="seq-beat-eyebrow">{beat.eyebrow}</span>
              <p className="seq-beat-line">{beat.headline}</p>
            </div>
          ))}
        </div>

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
          <a className="baretos-btn baretos-btn--gold" href="#discover">
            <span className="btn-label">Explore Our Ranges</span>
            <span className="btn-cap" aria-hidden="true">
              <span className="btn-ring">
                <ChevronRightIcon size={15} />
              </span>
            </span>
          </a>
        </div>
      </div>
    </section>
    </>
  );
}
