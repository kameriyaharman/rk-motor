import Link from 'next/link';
import { IMG } from '@/lib/images';
import { HeroStats, QuickSearch, FreshArrivals, OfferBar, Handovers, SellCta, Emi, Partners } from '@/components/Home';

const SERVICES = [
  ['💱', 'Sell – Purchase – Exchange', 'Best price for your old vehicle, same-day payment and an extra bonus on exchange.', IMG.scooterOrange],
  ['🏦', 'Finance facility available', 'Low down payment with IDFC First, Shriram Finance and Bike Bazar.', IMG.ride],
  ['✅', 'Best quality assurance', 'Engine, brakes, tyres, electricals and papers inspected before sale.', IMG.mechanic],
  ['🛡', 'Insurance at best price', 'New policy, renewal and HPA endorsement for any two-wheeler.', IMG.helmet],
  ['📄', 'Hassle-free RC transfer', 'Ownership transfer done in 7 days — guaranteed.', IMG.scooterBlue],
  ['🏛', 'RTO support', 'Challan payment, driving licence, CF update and tax update.', IMG.naked],
];

export default function Home() {
  return (
    <>
      <section className="hero" style={{ '--hero-img': `url(${IMG.hero})` }}><div className="wrap">
        <div className="eyebrow">Est. 2020 · West Bengal</div>
        <h1>Find the ride<br />that <em>moves you.</em></h1>
        <p className="lead">Best premium pre-owned 2-wheeler showroom in West Bengal since 2020. Quality-checked bikes &amp; scooters, clear papers, easy finance and RC transfer done for you.</p>
        <div className="cta"><Link href="/vehicles/" className="btn red">Explore vehicles ↗</Link><Link href="/sell-exchange/" className="btn ghost">Sell / exchange your bike</Link><Link href="/contact/?kind=test_ride" className="btn ghost">Book a test ride</Link></div>
        <HeroStats />
        <QuickSearch />
      </div></section>

      <section style={{ paddingTop: 10 }}><div className="wrap"><OfferBar /></div></section>
      <section style={{ paddingTop: 0 }}><div className="wrap"><FreshArrivals /></div></section>

      <section className="alt"><div className="wrap">
        <div className="eyebrow">Everything under one roof</div><h2>Buy, sell, finance — we handle the rest</h2>
        <div className="grid3" style={{ marginTop: 22 }}>
          {SERVICES.map(([i, t, d, img]) => <div className="card svc photo" key={t}><div className="ph" style={{ backgroundImage: `url(${img})` }}><span className="ic">{i}</span></div><div className="tx"><h3>{t}</h3><p>{d}</p></div></div>)}
        </div>
      </div></section>

      <section><div className="wrap">
        <div className="split">
          <div><div className="eyebrow">The BK standard</div><h2>A better way to buy your next two-wheeler</h2>
          <p className="muted">No rushed decisions, no unclear history. Every vehicle is inspected, papers are verified and pricing is transparent — from first look to final handover.</p></div>
          <div className="imgband" style={{ backgroundImage: `url(${IMG.workshop})` }} role="img" aria-label="Motorcycle being checked in a workshop" />
        </div>
        <div className="why" style={{ marginTop: 22 }}>
          <div className="card"><div className="n">01</div><h4>Quality checked</h4><p className="muted">Engine, brakes, tyres, electricals &amp; documents inspected.</p></div>
          <div className="card"><div className="n">02</div><h4>Finance that fits</h4><p className="muted">Low down payment, EMI options with partner banks.</p></div>
          <div className="card"><div className="n">03</div><h4>Support after sale</h4><p className="muted">7-day guaranteed RC transfer, insurance &amp; servicing support.</p></div>
        </div>
        <Partners kind="brand" title="Brands we deal with" />
      </div></section>

      <section className="alt" style={{ background: `linear-gradient(90deg, rgba(17,17,21,.97), rgba(17,17,21,.9)), url(${IMG.ride}) center / cover` }}><div className="wrap two">
        <div>
          <div className="eyebrow">Finance &amp; EMI</div><h2>Take it home with a small down payment</h2>
          <p className="muted">Finance support from our partners. Bring basic KYC — we do the paperwork in the showroom.</p>
          <Partners kind="finance" title="Our finance partners" />
          <Partners kind="insurance" title="Our insurance partners" />
        </div>
        <Emi />
      </div></section>

      <Handovers />
      <section style={{ paddingTop: 0 }}><div className="wrap"><SellCta /></div></section>
    </>
  );
}
