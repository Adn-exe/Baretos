"use client";

import { useEffect, useRef, useState, type CSSProperties } from 'react';

import { packImage as imagePath, type FeaturedProduct as Product } from '@/src/data/catalog';
import { ArrowUpRightIcon } from './icons';

const palette = (slide: Product) => ({'--light': slide.light, '--shadow': slide.shadow}) as CSSProperties;

const backdrop = (product: Product) => `/assets/scenes/${product.file}.webp`;
const badge = (product: Product) => product.brand === 'Bumbee'
  ? '/assets/brands/bumbee-logo.png'
  : `/assets/profile/${product.flyer}-badge.png`;

async function decodeImage(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
}

export function OrbitSlider({slides}: {slides: Product[]}) {
  const [current, setCurrent] = useState(0);
  const [previewSlots, setPreviewSlots] = useState(() => slides.slice(1).map((_, i) => i + 1));
  const [previous, setPrevious] = useState<number | null>(null);
  const [direction, setDirection] = useState(1);
  const [origin, setOrigin] = useState('88% 88%');
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const request = useRef(0);
  const touch = useRef<[number, number] | null>(null);
  const host = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || slides.length <= 1 || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timer = window.setInterval(() => {
      void select(current + 1);
    }, 4500);

    return () => window.clearInterval(timer);
  }, [current, paused, visible, slides.length]);

  async function select(next: number, point = '88% 88%') {
    const ticket = ++request.current;
    const index = (next + slides.length) % slides.length;
    if (index === current) return;
    const product = slides[index];
    await Promise.allSettled([imagePath(product), backdrop(product), badge(product)].map(decodeImage));
    if (ticket !== request.current) return;
    setDirection(next < current ? -1 : 1);
    setOrigin(point);
    setPrevious(current);
    // Swap only the selected thumbnail so the other flavours stay in place.
    setPreviewSlots(slots => slots.map(slot => slot === index ? current : slot));
    setCurrent(index);
  }

  if (!slides.length) return null;
  const slide = slides[current];
  const headingStyle = {
    '--flavour': slide.showcase.accent,
    '--previous-flavour': previous === null ? undefined : slides[previous].showcase.accent
  } as CSSProperties;
  return <>
    <div className="discover-head">
      <h2 id="discover-heading">Discover our{' '}
        <em key={slide.file} className={previous === null ? undefined : 'filling'} style={headingStyle}>best.</em>
      </h2>
    </div>
    <section ref={host} className="showcase relative isolate overflow-hidden" data-visible={visible} aria-label="BanaKnows and Bumbee flavours" aria-roledescription="carousel"
    onMouseEnter={() => setPaused(true)}
    onMouseLeave={() => setPaused(false)}
    onFocusCapture={() => setPaused(true)}
    onBlurCapture={() => setPaused(false)}
    onKeyDown={event => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        void select(current + (event.key === 'ArrowRight' ? 1 : -1));
      }
    }}
    onTouchStart={event => { touch.current = [event.touches[0].clientX, event.touches[0].clientY]; }}
    onTouchCancel={() => {touch.current = null;}}
    onTouchEnd={event => {
      if (!touch.current) return;
      const dx = event.changedTouches[0].clientX - touch.current[0];
      const dy = event.changedTouches[0].clientY - touch.current[1];
      touch.current = null;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) void select(current + (dx < 0 ? 1 : -1));
    }}>
    <a className="showcase-browse" href="/products/">
      <span>Explore all products</span>
      <span className="browse-arrow" aria-hidden="true"><ArrowUpRightIcon size={14} /></span>
    </a>
    {(previous === null ? [current] : [previous, current]).map(index => {
      const product = slides[index];
      const entering = index === current && previous !== null;
      return <div key={index} aria-hidden={index !== current} className={'scene absolute inset-0' + (entering ? ' entering' : '')}
        style={{...palette(product), '--origin': origin} as CSSProperties}>
        <img className="scene-backdrop" src={backdrop(product)} loading="lazy" alt="" draggable={false} />
        <div className="scene-pack">
          <div className="pack-surface" style={{'--silhouette': `url("${imagePath(product)}")`} as CSSProperties}>
            <img src={imagePath(product)} loading="lazy" alt={product.brand + ' ' + product.name + ' pack'} draggable={false}/>
          </div>
        </div>

      </div>;
    })}
    <div className="copy-stack" style={{'--direction': direction} as CSSProperties}>
      {(previous === null ? [current] : [previous, current]).map(index => {
        const product = slides[index];
        const phase = previous === null ? '' : index === current ? 'copy-in' : 'copy-out';
        return <div key={index} className={'scene-copy ' + phase} aria-hidden={index !== current}>
          <img className="flavour-badge" src={badge(product)} alt={product.showcase.badge} />
          <h2>{product.name.split(' ').map((word, position) =>
            <span key={position} className="word-mask" style={{'--word': position} as CSSProperties}>
              <span>{word}</span>{' '}
            </span>
          )}</h2>
          <p className="word-mask"><span>{product.showcase.tagline}</span></p>
        </div>;
      })}
    </div>
    <div className="previews" role="group" aria-label="Choose another flavour">
      {previewSlots.map((index, offset) => {
        const product = slides[index];
        return <button key={offset} type="button" style={palette(product)} aria-label={`Show ${product.brand} ${product.name}`}
          title={product.brand + ' · ' + product.name} onClick={e => {
            const box = host.current!.getBoundingClientRect();
            const thumb = e.currentTarget.getBoundingClientRect();
            void select(index, `${thumb.left + thumb.width/2 - box.left}px ${thumb.top + thumb.height/2 - box.top}px`);
          }}><img src={imagePath(product)} loading="lazy" alt=""/></button>;
      })}
    </div>
    <span className="sr-only" aria-live="polite" aria-atomic="true">
      {slide.brand} {slide.name}. {slide.showcase.badge}. {slide.showcase.tagline}
    </span>
    </section>
  </>;
}
