import { createContext, useContext } from 'react';
import { GARAGE_CONFIG, type WorkshopSettings } from '../data/garageData';

const DEFAULT_SETTINGS: WorkshopSettings = {
  name: GARAGE_CONFIG.name,
  city: GARAGE_CONFIG.city,
  state: GARAGE_CONFIG.state,
  tagline: GARAGE_CONFIG.tagline,
  heroPitch: GARAGE_CONFIG.heroPitch,
  phoneDisplay: GARAGE_CONFIG.phoneDisplay,
  phoneHref: GARAGE_CONFIG.phoneHref,
  whatsappNumber: GARAGE_CONFIG.whatsappNumber,
  email: GARAGE_CONFIG.email,
  addressLine1: GARAGE_CONFIG.addressLine1,
  addressLine2: GARAGE_CONFIG.addressLine2,
  hours: GARAGE_CONFIG.hours,
};

export const WorkshopSettingsContext =
  createContext<WorkshopSettings>(DEFAULT_SETTINGS);

export function useWorkshopSettings(): WorkshopSettings {
  return useContext(WorkshopSettingsContext);
}

export function buildWhatsAppLink(
  settings: WorkshopSettings,
  customMessage?: string
): string {
  const text = encodeURIComponent(
    customMessage ?? GARAGE_CONFIG.whatsappGreeting
  );
  return `https://wa.me/${settings.whatsappNumber}?text=${text}`;
}
