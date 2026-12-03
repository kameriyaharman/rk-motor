import { IMG } from '@/lib/images';
import { Suspense } from 'react';
import Contact from '@/components/Contact';

export const metadata = { title: 'Contact & Enquiry — Visit the Showroom or Book a Test Ride' };
export default function Page() {
  return (
    <>
      <div className="pagehead" style={{ '--ph-img': `url(${IMG.scooterBlue})` }}><div className="wrap"><div className="eyebrow">Contact &amp; enquiry</div><h1>Visit the showroom or book a test ride</h1></div></div>
      <section><Suspense fallback={null}><Contact /></Suspense></section>
    </>
  );
}
