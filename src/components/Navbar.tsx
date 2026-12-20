import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { GARAGE_CONFIG } from '../data/garageData';

const NAV_LINKS = [
  { href: '#services', label: 'Services' },
  { href: '#estimator', label: 'Estimate' },
  { href: '#tracker', label: 'Track' },
  { href: '#gallery', label: 'Gallery' },
  { href: '#contact', label: 'Contact' },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#141518]/95 backdrop-blur-md border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#home"
          className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-[#F05A1A] transition-colors"
        >
          {GARAGE_CONFIG.name}
        </a>

        {/* Zone 2: Desktop navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-300"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 hover:text-white transition-colors relative py-1 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[2px] after:w-0 after:bg-[#F05A1A] after:transition-all after:duration-200 hover:after:w-full"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary action (desktop) + menu trigger (mobile) */}
        <div className="flex items-center shrink-0">
          <a
            href="#book"
            className="hidden md:inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            Book Service
          </a>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden min-h-[44px] min-w-[44px] -mr-2 inline-flex items-center justify-center rounded-xl text-white hover:bg-white/10 transition-colors"
          >
            {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Collapsible mobile menu */}
      {menuOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          className="md:hidden bg-[#181A1E] border-t border-white/10 px-4 py-3"
        >
          <ul className="space-y-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center min-h-[44px] px-3 rounded-xl text-base font-medium text-neutral-200 hover:bg-white/10 hover:text-white transition-colors"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <a
            href="#book"
            onClick={() => setMenuOpen(false)}
            className="mt-3 w-full min-h-[48px] inline-flex items-center justify-center rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-base font-semibold transition-colors"
          >
            Book a Service
          </a>
        </nav>
      )}
    </header>
  );
}
