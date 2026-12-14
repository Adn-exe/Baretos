import { useState } from 'react';
import { products } from '@/src/data/catalog';
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon } from './ui/icons';

const portraits = [
  { name: 'The collection', image: 'collection', alt: 'All five BanaKnows flavours on a wooden table' },
  ...products.filter(product => product.flyer).map(product => ({
    name: product.name,
    image: product.flyer,
    alt: `BanaKnows ${product.name} banana chips`
  }))
];

export function Hero() {
  const [index, setIndex] = useState(0);
  const portrait = portraits[index];
  const step = (direction: number) =>
    setIndex(current => (current + direction + portraits.length) % portraits.length);

  return (
    <section className="hero wrap" aria-labelledby="hero-heading">
      <div className="hero-copy">
        <p className="eyebrow">BanaKnows · Kerala banana chips</p>
        <h1 id="hero-heading">The finest of Kerala.<br/><em>A crunch for <br/>the world.</em></h1>
        <p className="intro">Five flavours, one Kerala tradition. Our banana chips start with Nendran bananas sourced directly from local growers.</p>
        <a className="cta" href="/products/#range-bana-knows">Explore the five flavours <ArrowUpRightIcon size={17} /></a>
      </div>
      <div className="hero-gallery" role="group" aria-label="BanaKnows photographs">
        <div className="hero-frame" key={portrait.image}>
          <img className={index === 0 ? 'collection-photo' : 'flavour-photo'}
            src={`/assets/profile/${portrait.image}.webp`} alt={portrait.alt} fetchPriority="high" />
        </div>
        <div className="hero-selector">
          <span aria-live="polite">{portrait.name}</span>
          <button aria-label="Previous photograph" onClick={() => step(-1)}><ArrowLeftIcon size={18} /></button>
          <button aria-label="Next photograph" onClick={() => step(1)}><ArrowRightIcon size={18} /></button>
        </div>
      </div>
    </section>
  );
}
