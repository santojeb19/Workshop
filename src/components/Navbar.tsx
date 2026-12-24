import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { GARAGE_CONFIG } from '../data/garageData';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/services', label: 'Services', end: false },
  { to: '/estimate', label: 'Estimate', end: false },
  { to: '/track', label: 'Track', end: false },
  { to: '/enquiry', label: 'Enquiry', end: false },
  { to: '/contact', label: 'Contact', end: false },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <header className="fixed top-0 inset-x-0 z-40 bg-[#141518]/95 backdrop-blur-md border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-[#F05A1A] transition-colors"
        >
          {GARAGE_CONFIG.name}
        </Link>

        {/* Zone 2: Desktop & tablet navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium"
        >
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 transition-colors relative py-1 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[2px] after:bg-[#F05A1A] after:transition-all after:duration-200 ${
                  isActive
                    ? 'text-white font-semibold after:w-full'
                    : 'text-neutral-300 hover:text-white after:w-0 hover:after:w-full'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Single primary action (desktop/tablet) + menu trigger (mobile) */}
        <div className="flex items-center shrink-0">
          <NavLink
            to="/book"
            className={({ isActive }) =>
              `hidden md:inline-flex items-center justify-center px-4 lg:px-5 py-2.5 rounded-xl text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-all ${
                isActive
                  ? 'bg-[#D84B10] ring-2 ring-white/40 shadow-sm'
                  : 'bg-[#F05A1A] hover:bg-[#D84B10]'
              }`
            }
          >
            Book Service
          </NavLink>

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
          className="md:hidden bg-[#181A1E] border-t border-white/10 px-4 py-3 shadow-xl"
        >
          <ul className="space-y-1">
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={link.end}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center min-h-[44px] px-3 rounded-xl text-base font-medium transition-colors ${
                      isActive
                        ? 'bg-[#F05A1A]/15 text-white font-semibold border-l-2 border-[#F05A1A]'
                        : 'text-neutral-200 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <NavLink
            to="/book"
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              `mt-3 w-full min-h-[48px] inline-flex items-center justify-center rounded-xl text-white text-base font-semibold transition-all ${
                isActive
                  ? 'bg-[#D84B10] ring-2 ring-white/40'
                  : 'bg-[#F05A1A] hover:bg-[#D84B10]'
              }`
            }
          >
            Book a Service
          </NavLink>
        </nav>
      )}
    </header>
  );
}
