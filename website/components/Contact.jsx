'use client';
import { useSearchParams } from 'next/navigation';
import EnquiryForm from './EnquiryForm';
import { useSite, waLink, telLink } from '@/lib/site';

export default function Contact() {
  const site = useSite();
  const s = site.settings;
  const kind = useSearchParams().get('kind') || 'buy';
  return (
    <div className="wrap two">
      <div className="card"><h4>Enquiry / test ride</h4>
        <EnquiryForm kind={['buy', 'test_ride', 'sell', 'finance'].includes(kind) ? kind : 'buy'} kinds={[['buy', 'Buy a vehicle'], ['test_ride', 'Book test ride'], ['sell', 'Sell / exchange'], ['finance', 'Finance']]}
          fields={[
            { name: 'name', label: 'Name', required: true }, { name: 'phone', label: 'Phone (10 digits)', type: 'phone', required: true },
            { name: 'address', label: 'Address / area' }, { name: 'preferred_model', label: 'Preferred model' },
            { name: 'budget', label: 'Budget (₹)', type: 'number' }, { name: 'purchase_mode', label: 'Purchase mode', type: 'select', options: ['Cash', 'Finance', 'Not sure'] },
            { name: 'message', label: 'Message', type: 'textarea', wide: true, placeholder: 'e.g. Looking for white colour, 2022 or newer' },
          ]} />
      </div>
      <div>
        <div className="card" style={{ marginBottom: 16 }}>
          <h4>Visit the showroom</h4>
          <p>📍 {s.address}</p><p>📞 <a href={telLink(site)}>{s.phone}</a></p><p>✉ {s.email}</p><p>🕘 {s.timings}</p>
          <div className="actions"><a className="btn" href={waLink(site)} target="_blank" rel="noreferrer">💬 WhatsApp</a><a className="btn" href={telLink(site)}>📞 Call now</a>
            <a className="btn" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('BK Motors ' + s.address)}`}>🧭 Directions</a></div>
        </div>
        {s.map_embed ? <iframe className="map" src={s.map_embed} loading="lazy" title="BK Motors map" /> : <div className="map">📍 Google Map · BK Motors</div>}
      </div>
    </div>
  );
}
