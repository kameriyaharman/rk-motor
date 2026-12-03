'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

// Fades / slides elements in as they scroll into view — also for content loaded later (vehicle cards etc.).
const SELECTOR = 'section h2, .eyebrow, .card, .vcard, .step, .plogo, .stats > div, .imgband, .offer, .pagehead h1, .pagehead p, .ggrid > *, .kvs > div';

export function Reveal() {
  const path = usePathname();
  useEffect(() => {
    if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    const seen = new WeakSet();
    const scan = () => document.querySelectorAll(SELECTOR).forEach((el) => {
      if (seen.has(el) || el.classList.contains('in') || el.closest('.hero')) return;
      seen.add(el);
      const sibs = [...(el.parentElement?.children || [])].filter((x) => x.matches(SELECTOR));
      el.style.setProperty('--d', `${Math.min(sibs.indexOf(el), 6) * 70}ms`);
      el.classList.add('reveal');
      io.observe(el);
    });
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, [path]);
  return null;
}

// "1800+" → counts 0 … 1800 then shows "1800+"
export function CountUp({ value, ms = 1400 }) {
  const str = String(value ?? '');
  const m = str.match(/^(\D*)(\d[\d,]*)(.*)$/);
  const target = m ? Number(m[2].replace(/,/g, '')) : null;
  const [n, setN] = useState(target === null ? str : 0);
  const ref = useRef();
  useEffect(() => {
    if (target === null) { setN(str); return; }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(target); return; }
    let raf, started = false;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || started) return;
      started = true;
      const t0 = performance.now();
      const tick = (t) => { const p = Math.min(1, (t - t0) / ms); setN(Math.round(target * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    });
    io.observe(ref.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [str, target, ms]);
  return <span ref={ref}>{target === null ? str : `${m[1]}${Number(n).toLocaleString('en-IN')}${m[3]}`}</span>;
}
