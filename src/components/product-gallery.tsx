"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { IconArrow, IconX, IconZoom } from "./icons";
import { cn } from "@/lib/utils";

type Img = { id: string; url: string; alt: string | null };

export function ProductGallery({ images, name }: { images: Img[]; name: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);
  const [origin, setOrigin] = useState("50% 50%");
  const [magnified, setMagnified] = useState(false);

  const close = useCallback(() => {
    setZoom(null);
    setMagnified(false);
  }, []);

  useEffect(() => {
    if (zoom === null) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") setZoom((z) => (z === null ? z : (z + 1) % images.length));
      if (e.key === "ArrowLeft") setZoom((z) => (z === null ? z : (z - 1 + images.length) % images.length));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [zoom, images.length, close]);

  if (!images.length) return <div className="aspect-[3/4] bg-iron" />;

  return (
    <div>
      {/* Mobile: swipeable strip */}
      <div className="-mx-5 flex snap-x snap-mandatory overflow-x-auto md:hidden" onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {images.map((img, i) => (
          <button key={img.id} className="relative aspect-[3/4] w-full shrink-0 snap-center bg-iron" onClick={() => setZoom(i)} aria-label={`Zoom image ${i + 1}`}>
            <Image src={img.url} alt={img.alt || name} fill priority={i === 0} sizes="100vw" className="object-cover" />
          </button>
        ))}
      </div>
      <div className="mt-3 flex justify-center gap-1.5 md:hidden" aria-hidden>
        {images.map((img, i) => (
          <span key={img.id} className={cn("h-[3px] w-6 transition-colors", i === active ? "bg-bone" : "bg-steel")} />
        ))}
      </div>

      {/* Desktop: two-column editorial grid */}
      <div className="hidden grid-cols-2 gap-2 md:grid">
        {images.map((img, i) => (
          <button
            key={img.id}
            className={cn("group relative cursor-zoom-in overflow-hidden bg-iron", i === 0 ? "col-span-2 aspect-[4/5]" : "aspect-[3/4]")}
            onClick={() => setZoom(i)}
            aria-label={`Zoom image ${i + 1}: ${img.alt || name}`}
          >
            <Image
              src={img.url}
              alt={img.alt || name}
              fill
              priority={i === 0}
              sizes={i === 0 ? "(min-width: 1024px) 55vw, 60vw" : "(min-width: 1024px) 28vw, 30vw"}
              className="object-cover transition duration-700 group-hover:scale-[1.02]"
            />
            <span className="absolute bottom-3 right-3 bg-void/70 p-2 opacity-0 transition group-hover:opacity-100">
              <IconZoom size={16} />
            </span>
          </button>
        ))}
      </div>

      {zoom !== null && (
        <div className="animate-fade-in fixed inset-0 z-[75] bg-void" role="dialog" aria-modal="true" aria-label="Image zoom">
          <div
            className={cn("relative h-full w-full overflow-hidden", magnified ? "cursor-zoom-out" : "cursor-zoom-in")}
            onClick={() => setMagnified((m) => !m)}
            onMouseMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
            }}
          >
            <Image
              src={images[zoom].url}
              alt={images[zoom].alt || name}
              fill
              sizes="100vw"
              quality={90}
              className="object-contain transition-transform duration-300"
              style={{ transform: magnified ? "scale(2.2)" : "none", transformOrigin: origin }}
            />
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-4">
            <span className="font-mono text-xs text-ash">
              {zoom + 1} / {images.length}
            </span>
            <button className="pointer-events-auto bg-void/70 p-2" onClick={close} aria-label="Close zoom">
              <IconX />
            </button>
          </div>
          {images.length > 1 && (
            <div className="absolute inset-x-0 bottom-0 flex justify-between p-4">
              <button className="bg-void/70 p-3" aria-label="Previous image" onClick={() => setZoom((zoom - 1 + images.length) % images.length)}>
                <IconArrow className="rotate-180" />
              </button>
              <button className="bg-void/70 p-3" aria-label="Next image" onClick={() => setZoom((zoom + 1) % images.length)}>
                <IconArrow />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
