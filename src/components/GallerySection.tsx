import { useEffect, useState } from 'react';
import { X, Wrench, Expand } from 'lucide-react';
import { GALLERY_ITEMS, type GalleryItem } from '../data/garageData';
import WorkshopTabs from './WorkshopTabs';

export default function GallerySection() {
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!selectedItem) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedItem(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedItem]);

  return (
    <section className="bg-[#F7F7F5] py-12 sm:py-16 lg:py-20 flex-1">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-12">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#141518] tracking-tight mb-3">
              Inside Our Bike Workshop
            </h2>
            <p className="text-base sm:text-lg text-neutral-600 leading-relaxed">
              Clean two-wheeler bays, organized tools, and careful hands across engine repair, oil service, brakes, electricals, and tyre replacement.
            </p>
          </div>
          <WorkshopTabs />
        </div>

        {/* Responsive gallery grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {GALLERY_ITEMS.map((item) => {
            const hasFailed = failedImages[item.id];
            return (
              <figure
                key={item.id}
                className={`group relative overflow-hidden rounded-2xl bg-[#1C1E22] ${
                  item.spanWide ? 'sm:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="block w-full text-left relative aspect-[4/3] sm:aspect-auto sm:h-72 lg:h-80 focus-visible:outline-offset-[-2px]"
                  aria-label={`View larger photo: ${item.title}`}
                >
                  {!hasFailed ? (
                    <img
                      src={item.src}
                      alt={item.alt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#24272D] to-[#141518] flex flex-col items-center justify-center gap-2 text-neutral-400 p-6">
                      <Wrench className="w-8 h-8 text-[#F05A1A]" aria-hidden="true" />
                      <span className="text-sm font-medium text-neutral-300 text-center">
                        {item.title}
                      </span>
                    </div>
                  )}

                  {/* Measured bottom scrim for readable captions */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"
                  />

                  <figcaption className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[#F5A07A] mb-0.5">
                        {item.category}
                      </p>
                      <p className="font-display text-base sm:text-lg font-bold text-white leading-snug">
                        {item.title}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="w-9 h-9 rounded-lg bg-white/15 text-white flex items-center justify-center shrink-0 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
                    >
                      <Expand className="w-4 h-4" />
                    </span>
                  </figcaption>
                </button>
              </figure>
            );
          })}
        </div>
      </div>

      {/* Accessible Lightbox modal */}
      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.title}
          onClick={() => setSelectedItem(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full bg-[#181A1E] rounded-2xl overflow-hidden border border-white/10 shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
              <div>
                <p className="text-xs text-[#F5A07A] font-medium">
                  {selectedItem.category}
                </p>
                <h3 className="font-display text-lg font-bold text-white">
                  {selectedItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close photo preview"
                className="min-h-[44px] min-w-[44px] rounded-xl text-neutral-300 hover:text-white hover:bg-white/10 inline-flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-black">
              <img
                src={selectedItem.src}
                alt={selectedItem.alt}
                referrerPolicy="no-referrer"
                className="w-full max-h-[70vh] object-contain"
              />
            </div>
            <p className="px-5 py-3.5 text-sm text-neutral-300">
              {selectedItem.alt}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
