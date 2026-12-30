import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDownIcon, ChevronRightIcon } from './ui/icons';
import { COLUMNS, ROWS, SHEET_SIZE, SHEET_COUNT, TOTAL_FRAMES, framePath } from '../src/data/sequence';
import { SequencePreloader } from './SequencePreloader';

gsap.registerPlugin(ScrollTrigger);

const MIN_PRELOADER_MS = 1700;
const MAX_WAIT_MS = 3500;
const MAX_PENDING = 6;
const LOOKAHEAD = 24;
const OPENING_FRAMES = 12;
const SEQUENCE_VERSION = '20261219-nendran';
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
    const last = TOTAL_FRAMES - 1;
    // Keep compressed bytes for reverse scrolling, but only a small decoded window.
    const sources = new Map<number, Blob>();
    const images = new Map<number, ImageBitmap | HTMLImageElement>();
    const controller = new AbortController();
    const previews = new Map<number, HTMLImageElement>();
    const inFlight = new Set<number>();
    const startTime = performance.now();
    let target = motionQuery.matches || skipPreloader ? last : 0;
    let drawn = -1;
    let fullQuality = false;
    let direction = 1;
    let cancelled = false;
    let pending = 0;
    let paintId = 0;
    let progressTimer = 0;
    let restoringPosition = skipPreloader;

    // The CSS cover crop scales native pixels without allocating a retina-sized canvas.
    canvas.width = mobilePortrait ? 540 : 1280;
    canvas.height = mobilePortrait ? 960 : 720;

    const paint = () => {
      paintId = 0;
      const frame = images.get(target);
      const preview = previews.get(Math.floor(target / SHEET_SIZE));
      if (frame) {
        ctx.drawImage(frame, 0, 0);
        fullQuality = true;
      } else if (preview) {
        const tile = target % SHEET_SIZE;
        const w = preview.naturalWidth / COLUMNS;
        const h = preview.naturalHeight / ROWS;
        ctx.drawImage(preview, tile % COLUMNS * w, Math.floor(tile / COLUMNS) * h,
          w, h, 0, 0, canvas.width, canvas.height);
        fullQuality = false;
      } else {
        return;
      }
      drawn = target;
    };

    const schedulePaint = () => {
      if (!paintId && (drawn !== target || !fullQuality)) paintId = requestAnimationFrame(paint);
    };

    let previewsStarted = false;
    const preloadPreviews = async () => {
      if (previewsStarted) return;
      previewsStarted = true;
      const format = mobilePortrait ? 'portrait' : 'landscape';
      for (let i = 0; i < SHEET_COUNT && !cancelled; i++) {
        const image = new Image();
        image.src = `/sequence/${format}-${i}.webp?v=${SEQUENCE_VERSION}`;
        try {
          await image.decode();
          if (cancelled) return;
          previews.set(i, image);
          if (Math.floor(target / SHEET_SIZE) === i) schedulePaint();
        } catch {
          // Individual full-size frames still work if the preview request fails.
        }
      }
    };

    const decodeFrame = async (index: number) => {
      const url = framePath(index, mobilePortrait) + '?v=' + SEQUENCE_VERSION;
      if (!window.createImageBitmap) {
        const image = new Image();
        image.src = url;
        await image.decode();
        return image;
      }
      let blob = sources.get(index);
      if (!blob) {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error('Missing hero frame ' + index);
        blob = await response.blob();
        sources.set(index, blob);
      }
      return createImageBitmap(blob);
    };

    const release = (image: ImageBitmap | HTMLImageElement) => {
      if ('close' in image) image.close();
    };

    let queue: number[] = [];
    const pump = () => {
      while (!cancelled && pending < MAX_PENDING && queue.length) {
        const index = queue.shift()!;
        if (images.has(index) || inFlight.has(index)) continue;
        inFlight.add(index);
        pending++;
        decodeFrame(index).then(image => {
          if (cancelled || (index !== last && Math.abs(index - target) > LOOKAHEAD)) {
            release(image);
            return;
          }
          images.set(index, image);
          if (index === target) schedulePaint();
        }).catch(() => {
          // Leave the preview visible and allow a later scroll to retry.
          sources.delete(index);
        }).finally(() => {
          inFlight.delete(index);
          pending--;
          pump();
        });
      }
    };

    function renderFrame(index: number, force = false) {
      if (cancelled || restoringPosition || (!force && index === target)) return;
      if (index !== target) direction = index > target ? 1 : -1;
      target = index;
      schedulePaint();
      for (const [key, image] of images) {
        if (key !== last && Math.abs(key - target) > LOOKAHEAD) {
          images.delete(key);
          release(image);
        }
      }
      queue = [target];
      if (target !== last) {
        void preloadPreviews();
        const distanceLimit = target === 0 ? OPENING_FRAMES - 1 : LOOKAHEAD;
        for (let distance = 1; distance <= distanceLimit; distance++) {
          const ahead = target + distance * direction;
          const behind = target - distance * direction;
          if (ahead >= 0 && ahead <= last) queue.push(ahead);
          if (distance <= 6 && behind >= 0 && behind <= last) queue.push(behind);
        }
      }
      pump();
    }

    queue = [target, last];
    pump();
    renderFrame(target, true);

    const cleanup = () => {
      cancelled = true;
      cancelAnimationFrame(paintId);
      window.clearTimeout(progressTimer);
      controller.abort();
      images.forEach(release);
      images.clear();
      previews.clear();
      sources.clear();
    };

    if (skipPreloader) {
      setShowPreloader(false);
    } else if (!motionQuery.matches) {
      const tickProgress = () => {
        const elapsed = performance.now() - startTime;
        const progress = Math.min(elapsed / MIN_PRELOADER_MS, (images.size + previews.size) / (OPENING_FRAMES + 1 + SHEET_COUNT));
        if (progress >= 1 || elapsed >= MAX_WAIT_MS) {
          try {
            sessionStorage.setItem('baretos_seq_loaded', '1');
          } catch {}
          setLoadProgress(100);
          setPreloaderReady(true);
          return;
        }
        setLoadProgress(Math.floor(progress * 100));
        progressTimer = window.setTimeout(tickProgress, 60);
      };
      tickProgress();
    }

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
      return cleanup;
    }

    const mm = gsap.matchMedia();
    let restoreId = 0;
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
      restoreId = requestAnimationFrame(() => {
        if (cancelled) return;
        ScrollTrigger.refresh();
        const targetId = window.location.hash.slice(1);
        const target = targetId ? document.getElementById(targetId) : null;
        if (target) {
          target.scrollIntoView({ behavior: 'instant' });
        }
        ScrollTrigger.update();
        restoringPosition = false;
        renderFrame(frameFromProgress(activeTrigger?.progress ?? 0), true);
      });
    } else if (skipPreloader) {
      restoreId = requestAnimationFrame(() => {
        if (cancelled) return;
        ScrollTrigger.refresh();
        if (activeTrigger) {
          const endPos = activeTrigger.start + (activeTrigger.end - activeTrigger.start) * 0.96;
          window.scrollTo({ top: endPos, behavior: 'instant' });
          ScrollTrigger.update();
        }
        restoringPosition = false;
        renderFrame(last, true);
      });
    }

    return () => {
      cancelAnimationFrame(restoreId);
      cleanup();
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
          <h1 className="seq-tagline"><span className="sr-only">Baretos International banana and potato chips. </span>Rooted in Kerala. Crafted for the World.</h1>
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
