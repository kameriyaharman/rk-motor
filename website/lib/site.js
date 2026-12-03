'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { get } from './api';

// Defaults are baked into the HTML (good for SEO); live values from ERP Settings replace them in the browser.
export const DEFAULT_SITE = {
  settings: {
    business_name: 'BK Motors', tagline: 'Your Trust, Our Responsibility.', phone: '+91 84363 25990', whatsapp: '918436325990',
    email: 'info@bkmotors.in', address: 'Chandpara Station Road, Near 2 No. Rail Gate, North 24 Parganas, West Bengal – 743245',
    timings: 'Mon – Sun · 10:00 AM – 8:00 PM', stat_delivered: '1800+', stat_rc_days: '7', emi_rate: '18',
    offer_title: 'Exchange bonus this month', offer_text: 'Exchange your old two-wheeler and get an extra bonus on its price.', map_embed: '',
  },
  partners: {
    finance: [{ name: 'IDFC First Bank' }, { name: 'Shriram Finance' }, { name: 'Bike Bazar' }],
    insurance: [{ name: 'Bajaj Allianz' }, { name: 'Tata AIG' }],
    brand: ['Royal Enfield', 'KTM', 'Honda', 'Yamaha', 'Hero', 'Bajaj'].map((name) => ({ name })),
  },
  stats: { in_stock: null },
};

const Ctx = createContext(DEFAULT_SITE);
export const useSite = () => useContext(Ctx);

export function SiteProvider({ children }) {
  const [site, setSite] = useState(DEFAULT_SITE);
  useEffect(() => { get('public/site').then((s) => setSite({ ...DEFAULT_SITE, ...s, settings: { ...DEFAULT_SITE.settings, ...s.settings } })).catch(() => {}); }, []);
  return <Ctx.Provider value={site}>{children}</Ctx.Provider>;
}

export const waLink = (site, text) => `https://wa.me/${(site.settings.whatsapp || '').replace(/\D/g, '')}?text=${encodeURIComponent(text || 'Hi BK Motors, I have an enquiry.')}`;
export const telLink = (site) => `tel:${(site.settings.phone || '').replace(/[^\d+]/g, '')}`;
