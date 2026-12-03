import { PageHead, About } from '@/components/Content';

export const metadata = { title: 'About BK Motors — Your Trust, Our Responsibility', description: 'Established in 2020, BK Motors is a trusted destination for pre-owned bikes and scooters in West Bengal — buy, sell, exchange, finance and ownership transfer under one roof.' };

export default function Page() {
  return (
    <>
      <PageHead page="about" />
      <section><div className="wrap"><About /></div></section>
    </>
  );
}
