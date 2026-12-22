import { NavLink } from 'react-router-dom';
import { Images, Star } from 'lucide-react';

const TABS = [
  { to: '/gallery', label: 'Workshop Gallery', icon: Images },
  { to: '/reviews', label: 'Customer Reviews', icon: Star },
];

export default function WorkshopTabs() {
  return (
    <div
      role="navigation"
      aria-label="Workshop showcase pages"
      className="inline-flex items-center p-1 bg-neutral-200/80 rounded-xl self-start md:self-auto"
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              `min-h-[40px] px-4 rounded-lg text-sm font-semibold whitespace-nowrap inline-flex items-center gap-2 transition-colors ${
                isActive
                  ? 'bg-[#141518] text-white shadow-sm'
                  : 'text-neutral-700 hover:text-[#141518]'
              }`
            }
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
            <span>{tab.label}</span>
          </NavLink>
        );
      })}
    </div>
  );
}
