"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ProductImage } from "@/lib/product-images";

type Props = {
  productName: string;
  images: readonly ProductImage[];
  showViewSelector?: boolean;
  selectedImage?: string;
};

export default function ProductGallery({ productName, images, selectedImage, showViewSelector = false }: Props) {
  const [index, setIndex] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const current = images[index] ?? images[0];
  const count = images.length;
  useEffect(()=>{const i=images.findIndex(image=>image.src===selectedImage);if(i>=0)setIndex(i);},[selectedImage,images]);

  const selectImage = (next: number) => {
    setIndex(((next % count) + count) % count);
  };

  useEffect(() => {
    const viewport = strip.current;
    const active = viewport?.children[index] as HTMLElement | undefined;
    if (!viewport || !active) return;
    const viewportBounds = viewport.getBoundingClientRect();
    const activeBounds = active.getBoundingClientRect();
    if (activeBounds.left < viewportBounds.left || activeBounds.right > viewportBounds.right) {
      viewport.scrollTo({
        left: viewport.scrollLeft + activeBounds.left - viewportBounds.left - (viewport.clientWidth - active.clientWidth) / 2,
        behavior: "auto",
      });
    }
  }, [index]);

  if (!current) return null;

  return (
    <section className="r2r-gallery" aria-label={`${productName} product images`}>
      <div
        className="r2r-gallery-stage r2r-product-backlight"
        onTouchStart={(event) => {
          touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
        }}
        onTouchCancel={() => { touchStart.current = null; }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          touchStart.current = null;
          if (!start || count < 2) return;
          const dx = event.changedTouches[0].clientX - start.x;
          const dy = event.changedTouches[0].clientY - start.y;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.25) {
            selectImage(index + (dx < 0 ? 1 : -1));
          }
        }}
        onKeyDown={(event) => {
          if (count < 2) return;
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            selectImage(index + (event.key === "ArrowRight" ? 1 : -1));
          }
        }}
        tabIndex={count > 1 ? 0 : undefined}
        aria-label={count > 1 ? "Product image viewer. Use left and right arrow keys to browse." : "Product image"}
      >
        <Image
          key={current.src}
          src={current.src}
          alt={`${productName} — ${current.label}`}
          fill
          sizes="(max-width: 640px) 95vw, (max-width: 1279px) 240px, 30vw"
          className="object-contain r2r-gallery-image"
          draggable={false}
          unoptimized
          priority={index === 0}
        />
        {count > 1 && <>
          <button type="button" className="r2r-gallery-arrow r2r-gallery-prev" aria-label="Previous image" onClick={() => selectImage(index - 1)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="m15 6-6 6 6 6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
          <button type="button" className="r2r-gallery-arrow r2r-gallery-next" aria-label="Next image" onClick={() => selectImage(index + 1)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="m9 6 6 6-6 6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
        </>}
        <div className="r2r-gallery-caption" aria-live="polite">
          <span>{current.label}</span>
          <span>{String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span>
        </div>
      </div>
      {count > 1 && <>
        {(showViewSelector || count > 15) && <label className="r2r-gallery-jump">
          <span>IMAGE VIEW</span>
          <select value={index} onChange={(event) => selectImage(Number(event.target.value))} aria-label="Jump to product image">
            {images.map((item, i) => <option value={i} key={item.src}>{item.label}</option>)}
          </select>
        </label>}
        <div className="r2r-gallery-thumbs" ref={strip} aria-label="Product image thumbnails">
          {images.map((item, i) => (
            <button type="button" className="r2r-gallery-thumb r2r-product-backlight" key={item.src}
              aria-pressed={i === index} aria-label={`View image ${i + 1}: ${item.label}`}
              title={item.label} onClick={() => selectImage(i)}>
              <Image src={item.src} alt="" fill sizes="64px" className="object-contain p-1" loading="lazy" />
            </button>
          ))}
        </div>
      </>}
    </section>
  );
}
