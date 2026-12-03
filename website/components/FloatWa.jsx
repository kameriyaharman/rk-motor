'use client';
import { useSite, waLink } from '@/lib/site';
export default function FloatWa() { return <a className="float-wa" href={waLink(useSite())} target="_blank" rel="noreferrer" aria-label="WhatsApp">💬</a>; }
