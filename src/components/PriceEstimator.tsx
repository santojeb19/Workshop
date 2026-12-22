import { useMemo } from 'react';
import { ArrowRight, Calculator, Clock, Info } from 'lucide-react';
import {
  SERVICES,
  VEHICLE_OPTIONS,
  formatRupees,
  type ServiceId,
} from '../data/garageData';

interface PriceEstimatorProps {
  vehicleId: string;
  serviceId: ServiceId;
  onVehicleChange: (vehicleId: string) => void;
  onServiceChange: (serviceId: ServiceId) => void;
  onBookEstimate: () => void;
}

export default function PriceEstimator({
  vehicleId,
  serviceId,
  onVehicleChange,
  onServiceChange,
  onBookEstimate,
}: PriceEstimatorProps) {
  const selectedVehicle = useMemo(
    () => VEHICLE_OPTIONS.find((v) => v.id === vehicleId) ?? VEHICLE_OPTIONS[1],
    [vehicleId]
  );

  const compatibleServices = useMemo(
    () => SERVICES.filter((s) => s.categories.includes(selectedVehicle.category)),
    [selectedVehicle.category]
  );

  const activeService = useMemo(() => {
    const match = compatibleServices.find((s) => s.id === serviceId);
    return match ?? compatibleServices[0];
  }, [compatibleServices, serviceId]);

  const estimate = useMemo(() => {
    const base =
      selectedVehicle.category === 'scooter'
        ? activeService.startingPriceScooter
        : activeService.startingPriceMotorcycle;

    const adjustedBase = Math.round((base * selectedVehicle.multiplier) / 50) * 50;
    const highEstimate = Math.round((adjustedBase * 1.25) / 50) * 50;
    const partsShare = Math.round((adjustedBase * 0.6) / 50) * 50;
    const labourShare = Math.max(150, adjustedBase - partsShare);

    return {
      low: adjustedBase,
      high: highEstimate,
      parts: partsShare,
      labour: labourShare,
    };
  }, [activeService, selectedVehicle]);

  return (
    <section className="bg-[#141518] text-white py-12 sm:py-16 lg:py-20 flex-1 flex items-center">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left column: context */}
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-[#F5A07A] mb-3">
              <Calculator className="w-4 h-4" aria-hidden="true" />
              <span>Instant Bike Cost Guide</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight mb-4">
              Bike Price Estimator
            </h2>
            <p className="text-base sm:text-lg text-neutral-300 leading-relaxed mb-6">
              Pick your two-wheeler type and required bike service to see an instant rupee estimate before visiting our Thoothukudi workshop.
            </p>
            <div className="flex items-start gap-3 text-sm text-neutral-400">
              <Info
                className="w-4 h-4 text-neutral-500 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p>
                Estimates cover standard OEM-grade consumables, 4T engine oils, and labour. Exact pricing is confirmed after a quick physical inspection.
              </p>
            </div>
          </div>

          {/* Right column: interactive estimator card */}
          <div className="lg:col-span-7 bg-[#1E2025] border border-white/10 rounded-2xl p-6 sm:p-8 shadow-xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-7">
              <div>
                <label
                  htmlFor="estimator-vehicle"
                  className="block text-sm font-medium text-neutral-200 mb-2"
                >
                  Bike / Scooter Type
                </label>
                <select
                  id="estimator-vehicle"
                  value={selectedVehicle.id}
                  onChange={(e) => onVehicleChange(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#141518] border border-white/15 text-white text-base focus:border-[#F05A1A] transition-colors"
                >
                  {VEHICLE_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="estimator-service"
                  className="block text-sm font-medium text-neutral-200 mb-2"
                >
                  Bike Service Needed
                </label>
                <select
                  id="estimator-service"
                  value={activeService.id}
                  onChange={(e) => onServiceChange(e.target.value as ServiceId)}
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#141518] border border-white/15 text-white text-base focus:border-[#F05A1A] transition-colors"
                >
                  {compatibleServices.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Live estimate output */}
            <div
              aria-live="polite"
              className="rounded-xl bg-[#141518] border border-white/10 p-5 sm:p-6 mb-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/10">
                <div>
                  <p className="text-sm text-neutral-400 mb-1">
                    Estimated cost for {selectedVehicle.label}
                  </p>
                  <p className="font-mono text-3xl sm:text-4xl font-semibold text-white tabular-nums tracking-tight">
                    {formatRupees(estimate.low)}
                    <span className="text-neutral-500 font-normal mx-2">–</span>
                    {formatRupees(estimate.high)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-sm text-neutral-300 shrink-0">
                  <Clock className="w-4 h-4 text-[#F05A1A]" aria-hidden="true" />
                  <span>{activeService.duration}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 text-sm">
                <div>
                  <p className="text-neutral-400">Parts &amp; 4T fluids (est.)</p>
                  <p className="font-mono font-medium text-neutral-100 tabular-nums mt-0.5">
                    ~{formatRupees(estimate.parts)}
                  </p>
                </div>
                <div>
                  <p className="text-neutral-400">Service labour</p>
                  <p className="font-mono font-medium text-neutral-100 tabular-nums mt-0.5">
                    ~{formatRupees(estimate.labour)}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onBookEstimate}
              className="w-full min-h-[52px] px-6 py-3.5 rounded-xl bg-[#F05A1A] hover:bg-[#D84B10] text-white text-base font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              Book {activeService.title}
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
