import { useEffect, useState } from 'react';
import { ArrowUp, MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/garageData';

export default function FloatingActions() {
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 400);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleBackToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="fixed right-4 md:right-6 bottom-20 md:bottom-6 z-40 flex flex-col items-end gap-3 pointer-events-none">
      {showBackToTop && (
        <button
          type="button"
          onClick={handleBackToTop}
          aria-label="Back to top"
          className="pointer-events-auto w-11 h-11 rounded-full bg-[#1C1E22] hover:bg-[#F05A1A] text-white border border-white/15 shadow-lg inline-flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5"
        >
          <ArrowUp className="w-5 h-5" aria-hidden="true" />
        </button>
      )}

      <a
        href={buildWhatsAppUrl()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="pointer-events-auto hidden md:inline-flex items-center gap-2.5 px-4 h-12 rounded-full bg-[#1F7A4D] hover:bg-[#18633E] text-white text-sm font-semibold shadow-xl border border-white/15 transition-all duration-200 hover:-translate-y-0.5"
      >
        <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>WhatsApp</span>
      </a>
    </div>
  );
}
