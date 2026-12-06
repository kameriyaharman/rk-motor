'use client';
// Website sections whose text & images are edited from the website admin panel (/admin/).
import Link from 'next/link';
import { useSite } from '@/lib/site';
import { Ic } from './Icons';
import HeroBike from './HeroBike';
import { HeroStats } from './Home';

const paras = (t) => String(t || '').split(/\n\s*\n/).filter(Boolean);

export function PageHead({ page, crumbs }) {
  const p = useSite().content.pages?.[page] || {};
  return (
    <div className="pagehead" style={p.image ? { '--ph-img': `url(${p.image})` } : undefined}><div className="wrap">
      {crumbs && <div className="crumbs">{crumbs}</div>}
      {p.eyebrow && <div className="eyebrow">{p.eyebrow}</div>}
      <h1>{p.title}</h1>
      {p.subtitle && <p className="muted">{p.subtitle}</p>}
    </div></div>
  );
}

export function Hero() {
  const h = useSite().content.hero;
  return (
    <section className="hero"><div className="speedlines" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</div><div className="wrap">
      <div className="hero-grid">
        <div className="hero-copy">
          <div className="eyebrow h-in" style={{ '--d': '0ms' }}>{h.eyebrow}</div>
          <h1 className="h-in" style={{ '--d': '120ms' }}>{h.title}<br /><em>{h.highlight}</em></h1>
          <p className="lead h-in" style={{ '--d': '240ms' }}>{h.subtitle}</p>
          <div className="cta h-in" style={{ '--d': '360ms' }}><Link href="/vehicles/" className="btn red shine">Explore vehicles ↗</Link><Link href="/sell-exchange/" className="btn ghost">Sell / exchange your bike</Link><Link href="/contact/?kind=test_ride" className="btn ghost">Book a test ride</Link><Link href="/services/#rc-track" className="btn ghost rc-btn"><Ic n="rto" /> Track RC transfer</Link></div>
        </div>
        <HeroBike />
      </div>
      <div className="h-in" style={{ '--d': '480ms' }}><HeroStats /></div>
    </div></section>
  );
}

export function HomeServices() {
  const c = useSite().content.home_services;
  return (
    <>
      <div className="eyebrow">{c.eyebrow}</div><h2>{c.title}</h2>
      <div className="grid3" style={{ marginTop: 22 }}>
        {c.items.map((s, i) => <div className="card svc photo" key={i}><div className="ph" style={s.image ? { backgroundImage: `url(${s.image})` } : undefined}><span className="ic"><Ic n={s.icon} size={22} /></span></div><div className="tx"><h3>{s.title}</h3><p>{s.text}</p></div></div>)}
      </div>
    </>
  );
}

export function Standard() {
  const c = useSite().content.standard;
  return (
    <>
      <div className="split">
        <div><div className="eyebrow">{c.eyebrow}</div><h2>{c.title}</h2><p className="muted">{c.text}</p></div>
        {c.image && <div className="imgband" style={{ backgroundImage: `url(${c.image})` }} role="img" aria-label={c.title} />}
      </div>
      <div className="why" style={{ marginTop: 22 }}>
        {c.points.map((p, i) => <div className="card" key={i}><div className="n">{String(i + 1).padStart(2, '0')}</div><h4>{p.title}</h4><p className="muted">{p.text}</p></div>)}
      </div>
    </>
  );
}

export function FinanceIntro() {
  const c = useSite().content.finance;
  return <><div className="eyebrow">{c.eyebrow}</div><h2>{c.title}</h2><p className="muted">{c.text}</p></>;
}
export function useFinanceBg() { return useSite().content.finance?.image; }

export function Testimonials() {
  const t = useSite().content.testimonials;
  if (!t?.items?.length) return null;
  return (
    <section><div className="wrap">
      <div className="eyebrow">Happy riders</div><h2>{t.title}</h2>
      <div className="grid3" style={{ marginTop: 20 }}>
        {t.items.map((x, i) => (
          <div className="card quote" key={i}>
            <div className="stars">{'★'.repeat(Math.max(1, Math.min(5, Number(x.rating) || 5)))}</div>
            <p>“{x.text}”</p>
            <div className="who">{x.photo && <img src={x.photo} alt="" />}<div><b>{x.name}</b>{x.place && <small className="muted"> · {x.place}</small>}</div></div>
          </div>
        ))}
      </div>
    </div></section>
  );
}

export function ServicesList() {
  const items = useSite().content.services_page.items;
  return (
    <div className="grid3">{items.map((s, i) => (
      <div className="card svc" key={i}><div className="ic badge"><Ic n={s.icon} size={24} /></div><h3>{s.title}</h3><p>{s.text}</p>
        {s.link ? <Link href={s.link} className="link">Know more →</Link> : <a href="#enquire" className="link">Enquire →</a>}</div>
    ))}</div>
  );
}

export function About() {
  const a = useSite().content.about;
  return (
    <div className="prose" style={{ maxWidth: 860 }}>
      {paras(a.intro).map((p, i) => <p key={i}>{p}</p>)}
      <div style={{ margin: '30px 0' }}><HeroStats /></div>
      {a.image && <div className="imgband" style={{ backgroundImage: `url(${a.image})`, minHeight: 320, marginBottom: 20 }} role="img" aria-label="BK Motors" />}
      <h2>{a.solutions_title}</h2>
      <p>{a.solutions_text}</p>
      <div className="grid3">{a.solutions.map((s, i) => <div className="card svc" key={i}><div className="ic badge"><Ic n={s.icon} size={24} /></div><h3>{s.title}</h3><p>{s.text}</p></div>)}</div>
      {a.sections.map((s, i) => <div key={i}><h2>{s.title}</h2>{paras(s.text).map((p, j) => <p key={j}>{p}</p>)}</div>)}
      <h2>{a.why_title}</h2>
      <ul className="list">{a.why.map((w, i) => <li key={i}>{w}</li>)}</ul>
      <div style={{ marginTop: 24 }}>{paras(a.closing).map((p, i) => <p key={i}>{i === paras(a.closing).length - 1 ? <b>{p}</b> : p}</p>)}</div>
    </div>
  );
}

export function SellCtaText() {
  const c = useSite().content.sell_cta;
  return <div><h3>{c.title}</h3><p className="muted">{c.text}</p></div>;
}
