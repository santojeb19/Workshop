import { useState } from 'react';
import {
  Droplets,
  Disc,
  BatteryCharging,
  Wind,
  Wrench,
  ArrowRight,
  Clock,
  Check,
} from 'lucide-react';
import {
  SERVICES,
  formatRupees,
  type ServiceId,
  type ServiceItem,
} from '../data/garageData';

type FilterMode = 'all' | 'car' | 'bike';

interface ServicesSectionProps {
  onSelectService: (serviceId: ServiceId, mode: 'estimate' | 'book') => void;
}

function ServiceIcon({ name }: { name: ServiceItem['iconName'] }) {
  switch (name) {
    case 'droplets':
      return <Droplets className="w-6 h-6" aria-hidden="true" />;
    case 'disc':
      return <Disc className="w-6 h-6" aria-hidden="true" />;
    case 'battery-charging':
      return <BatteryCharging className="w-6 h-6" aria-hidden="true" />;
    case 'wind':
      return <Wind className="w-6 h-6" aria-hidden="true" />;
    case 'wrench':
      return <Wrench className="w-6 h-6" aria-hidden="true" />;
  }
}

export default function ServicesSection({
  onSelectService,
}: ServicesSectionProps) {
  const [filter, setFilter] = useState<FilterMode>('all');

  const visibleServices = SERVICES.filter((service) => {
    if (filter === 'all') return true;
    return service.vehicles.includes(filter);
  });

  const getDisplayPrice = (service: ServiceItem): { label: string; value: string } => {
    if (filter === 'bike' && service.startingPriceBike !== null) {
      return { label: 'Bike starting at', value: formatRupees(service.startingPriceBike) };
    }
    if (filter === 'car') {
      return { label: 'Car starting at', value: formatRupees(service.startingPriceCar) };
    }
    if (service.startingPriceBike !== null) {
      return {
        label: 'Starting from',
        value: formatRupees(service.startingPriceBike),
      };
    }
    return {
      label: 'Car starting at',
      value: formatRupees(service.startingPriceCar),
    };
  };

  return (
    <section id="services" className="bg-[#F7F7F5] py-16 sm:py-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Section header + interactive vehicle filter */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-12">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#141518] tracking-tight mb-3">
              Workshop Services
            </h2>
            <p className="text-base sm:text-lg text-neutral-600 leading-relaxed">
              Clear starting prices for everyday car and two-wheeler repairs. Final quotes are always confirmed after inspection.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter services by vehicle type"
            className="inline-flex items-center p-1 bg-neutral-200/80 rounded-xl self-start md:self-auto"
          >
            {(
              [
                { id: 'all', label: 'All Vehicles' },
                { id: 'car', label: 'Cars' },
                { id: 'bike', label: 'Bikes' },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setFilter(option.id)}
                className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                  filter === option.id
                    ? 'bg-[#141518] text-white shadow-sm'
                    : 'text-neutral-700 hover:text-[#141518]'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Service cards grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleServices.map((service) => {
            const price = getDisplayPrice(service);
            return (
              <article
                key={service.id}
                className="group bg-white rounded-2xl border border-neutral-200/90 p-6 sm:p-7 flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F05A1A]/50 hover:shadow-lg hover:shadow-neutral-900/5"
              >
                <div className="flex items-start justify-between gap-4 mb-5">
                  <div className="w-12 h-12 rounded-xl bg-[#141518] text-[#F05A1A] flex items-center justify-center shrink-0 transition-colors group-hover:bg-[#F05A1A] group-hover:text-white">
                    <ServiceIcon name={service.iconName} />
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-500 pt-1">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{service.duration}</span>
                  </div>
                </div>

                <h3 className="font-display text-xl font-bold text-[#141518] mb-2">
                  {service.title}
                </h3>

                <p className="text-sm sm:text-base text-neutral-600 leading-relaxed mb-5">
                  {service.shortDescription}
                </p>

                <ul className="space-y-2 mb-6 text-sm text-neutral-700">
                  {service.includes.map((point) => (
                    <li key={point} className="flex items-center gap-2">
                      <Check
                        className="w-4 h-4 text-[#D84B10] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-5 border-t border-neutral-100 flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-neutral-500">
                      {price.label}
                    </p>
                    <p className="font-mono text-2xl font-semibold text-[#141518] tabular-nums leading-tight">
                      {price.value}
                    </p>
                    {filter === 'all' && service.startingPriceBike !== null && (
                      <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
                        Car {formatRupees(service.startingPriceCar)} · Bike{' '}
                        {formatRupees(service.startingPriceBike)}
                      </p>
                    )}
                    {filter === 'all' && service.startingPriceBike === null && (
                      <p className="text-xs text-neutral-500 mt-0.5">
                        Cars only
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectService(service.id, 'estimate')}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-neutral-100 hover:bg-[#F05A1A] text-[#141518] hover:text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    Estimate
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
