'use client';
import Link from 'next/link';
import { useSite, telLink, waLink } from '@/lib/site';

export default function Footer() {
  const site = useSite();
  const s = site.settings;
  return (
    <footer className="footer"><div className="wrap fgrid4">
      <div>
        <div className="logo"><img src="/logo.png" alt="BK Motors logo" style={{ width: 72, height: 72 }} /><span><b>BK <i>MOTORS</i></b><small>BIKE AND SCOOTY SHOWROOM</small></span></div>
        <p className="muted">{s.tagline} Hand-picked pre-owned bikes and scooters — checked, documented and handed over with complete clarity.</p>
      </div>
      <div><h5>Explore</h5><Link href="/vehicles/">Vehicles</Link><Link href="/sell-exchange/">Sell / Exchange</Link><Link href="/finance/">Finance & EMI</Link><Link href="/gallery/">Gallery</Link><Link href="/contact/">Enquiry</Link><Link href="/terms/">Terms &amp; conditions</Link></div>
      <div><h5>Services</h5><Link href="/services/">RC name transfer</Link><Link href="/services/">Insurance</Link><Link href="/services/">Challan & tax update</Link><Link href="/services/">Driving licence · CF update</Link></div>
      <div><h5>Visit us</h5><p className="muted">{s.address}</p><a href={telLink(site)}>📞 {s.phone}</a><a href={waLink(site)} target="_blank" rel="noreferrer">💬 WhatsApp</a><a href={`mailto:${s.email}`}>✉ {s.email}</a>{s.map_link && <a href={s.map_link} target="_blank" rel="noreferrer">📍 Google Maps</a>}{s.facebook && <a href={s.facebook} target="_blank" rel="noreferrer">📘 Facebook</a>}{s.youtube && <a href={s.youtube} target="_blank" rel="noreferrer">▶ YouTube</a>}</div>
    </div>
    <div className="wrap copy">© {new Date().getFullYear()} {s.business_name} · Pre-owned 2 &amp; 4 wheeler showroom · {s.tagline} · <Link href="/terms/">Terms &amp; conditions</Link></div>
    </footer>
  );
}
