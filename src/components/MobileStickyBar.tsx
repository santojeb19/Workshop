import { Phone, MessageCircle } from 'lucide-react';
import {
  buildWhatsAppLink,
  useWorkshopSettings,
} from '../context/WorkshopContext';

/**
 * Sticky mobile action bar (Call Now & WhatsApp).
 * Kept compact (56px height) so top header + bottom bar remain under 15% of mobile viewport height.
 */
export default function MobileStickyBar() {
  const settings = useWorkshopSettings();

  return (
    <div
      role="region"
      aria-label="Quick contact actions"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#141518]/95 backdrop-blur-md border-t border-white/15 px-3 py-2"
    >
      <div className="grid grid-cols-2 gap-2.5">
        <a
          href={`tel:${settings.phoneHref}`}
          className="min-h-[44px] h-11 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
        >
          <Phone className="w-4 h-4" aria-hidden="true" />
          <span>Call Now</span>
        </a>
        <a
          href={buildWhatsAppLink(settings)}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] h-11 rounded-xl bg-[#1F7A4D] hover:bg-[#18633E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
        >
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          <span>WhatsApp</span>
        </a>
      </div>
    </div>
  );
}
