import { PageHead } from '@/components/Content';
import { Suspense } from 'react';
import Contact from '@/components/Contact';

export const metadata = { title: 'Contact & Enquiry — Visit the Showroom or Book a Test Ride' };
export default function Page() {
  return (
    <>
      <PageHead page="contact" />
      <section><Suspense fallback={null}><Contact /></Suspense></section>
    </>
  );
}
