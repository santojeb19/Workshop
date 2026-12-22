import { NavLink } from 'react-router-dom';
import { GARAGE_CONFIG } from '../data/garageData';

const FOOTER_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/services', label: 'Services', end: false },
  { to: '/estimate', label: 'Estimate', end: false },
  { to: '/book', label: 'Book', end: false },
  { to: '/track', label: 'Track', end: false },
  { to: '/gallery', label: 'Gallery', end: false },
  { to: '/reviews', label: 'Reviews', end: false },
  { to: '/contact', label: 'Contact', end: false },
];

export default function Footer() {
  return (
    <footer className="bg-[#141518] border-t border-white/10 text-sm text-neutral-400">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-7 pb-24 md:pb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <p>
          © {new Date().getFullYear()} {GARAGE_CONFIG.name}. All rights reserved.
        </p>
        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-5 gap-y-2"
        >
          {FOOTER_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `transition-colors ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'hover:text-white'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </footer>
  );
}
