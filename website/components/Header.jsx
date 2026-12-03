'use client';
import { Ic } from '@/components/Icons';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useSite, telLink, waLink } from '@/lib/site';

export const NAV = [
  ['/', 'Home'], ['/vehicles/', 'Buy Your Bike'], ['/sell-exchange/', 'Sell / Exchange'], ['/finance/', 'Finance'],
  ['/services/', 'Our Services'], ['/gallery/', 'Gallery'], ['/about/', 'About'], ['/contact/', 'Contact Us'],
];

export default function Header() {
  const site = useSite();
  const s = site.settings;
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="topline"><div className="wrap">
        <span>● Best premium pre-owned 2-wheeler showroom in West Bengal · since 2020</span>
        <span><a href={telLink(site)}><Ic n="phone" size={13} /> {s.phone}</a> · {s.timings}</span>
      </div></div>
      <header className="header"><div className="wrap">
        <Link href="/" className="logo"><img src="/logo.png" alt="BK Motors logo" /><span><b>BK <i>MOTORS</i></b><small>BIKE AND SCOOTY SHOWROOM</small></span></Link>
        <nav className={'nav' + (open ? ' open' : '')} onClick={() => setOpen(false)}>
          {NAV.map(([href, label]) => <Link key={href} href={href} className={path === href ? 'on' : ''}>{label}</Link>)}
        </nav>
        <Link href="/contact/" className="btn red hide-sm">Enquiry</Link>
        <button className="burger" onClick={() => setOpen(!open)} aria-label="Menu"><Ic n="menu" size={24} /></button>
      </div></header>
      <div className="bottombar">
        <Link href="/"><Ic n="home" size={21} /><span>Home</span></Link>
        <Link href="/vehicles/"><Ic n="motorcycle" size={21} /><span>Vehicles</span></Link>
        <Link href="/sell-exchange/"><Ic n="exchange" size={21} /><span>Sell</span></Link>
        <Link href="/finance/"><Ic n="finance" size={21} /><span>EMI</span></Link>
        <a href={waLink(site)} target="_blank" rel="noreferrer" className="wa"><Ic n="whatsapp" size={22} /><span>WhatsApp</span></a>
      </div>
    </>
  );
}
