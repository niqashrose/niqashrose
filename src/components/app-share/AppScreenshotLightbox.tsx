import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface AppScreenshotLightboxProps {
  images: string[];
  activeIndex: number | null;
  appTitle: string;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export function AppScreenshotLightbox({
  images,
  activeIndex,
  appTitle,
  onClose,
  onChangeIndex,
}: AppScreenshotLightboxProps) {
  const isOpen = activeIndex !== null && images.length > 0 && activeIndex >= 0 && activeIndex < images.length;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowRight' && images.length > 1) {
        onChangeIndex((activeIndex + 1) % images.length);
      } else if (event.key === 'ArrowLeft' && images.length > 1) {
        onChangeIndex((activeIndex - 1 + images.length) % images.length);
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeIndex, images.length, isOpen, onChangeIndex, onClose]);

  return (
    <AnimatePresence>
      {isOpen && activeIndex !== null && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${appTitle} screenshot preview`}
          data-testid="screenshot-lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[320] flex items-center justify-center bg-[#040406]/95 p-3 sm:p-8 backdrop-blur-2xl"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close screenshot preview"
            className="absolute right-4 top-4 sm:right-6 sm:top-6 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#120F0A]/90 text-[#F5D77F] transition hover:border-[#F5D77F] hover:bg-[#1D180F] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D77F]"
          >
            <X className="h-5 w-5" />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeIndex((activeIndex - 1 + images.length) % images.length);
                }}
                aria-label="Previous screenshot"
                className="absolute left-3 sm:left-6 top-1/2 z-20 -translate-y-1/2 flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-[#D4AF37]/35 bg-[#120F0A]/90 text-[#F5D77F] transition hover:border-[#F5D77F] hover:bg-[#1D180F] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D77F]"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeIndex((activeIndex + 1) % images.length);
                }}
                aria-label="Next screenshot"
                className="absolute right-3 sm:right-6 top-1/2 z-20 -translate-y-1/2 flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-[#D4AF37]/35 bg-[#120F0A]/90 text-[#F5D77F] transition hover:border-[#F5D77F] hover:bg-[#1D180F] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D77F]"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <motion.div
            key={`${images[activeIndex]}-${activeIndex}`}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-6xl space-y-4"
          >
            <div className="overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-[#0A0907] shadow-[0_32px_90px_-24px_rgba(212,175,55,0.28)]">
              <img
                src={images[activeIndex]}
                alt={`${appTitle} screenshot ${activeIndex + 1}`}
                referrerPolicy="no-referrer"
                className="max-h-[78vh] w-full object-contain bg-[#050507]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-[#D6CCA8]">
              <span>
                {appTitle} · Preview {activeIndex + 1} of {images.length}
              </span>
              {images.length > 1 && (
                <div className="flex items-center gap-2">
                  {images.map((_, idx) => (
                    <button
                      key={`dot-${idx}`}
                      type="button"
                      onClick={() => onChangeIndex(idx)}
                      aria-label={`View screenshot ${idx + 1}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === activeIndex
                          ? 'w-7 bg-[#F5D77F]'
                          : 'w-2 bg-[#D4AF37]/35 hover:bg-[#D4AF37]/70'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
