import { FreshArrivals, OfferBar, Handovers, SellCta, Emi, Partners, QuickSearch, FinanceSection } from '@/components/Home';
import { Hero, HomeServices, Standard, Testimonials } from '@/components/Content';

export default function Home() {
  return (
    <>
      <Hero />
      <section style={{ paddingTop: 0, marginTop: -30 }}><div className="wrap"><QuickSearch /></div></section>
      <section style={{ paddingTop: 10 }}><div className="wrap"><OfferBar /></div></section>
      <section style={{ paddingTop: 0 }}><div className="wrap"><FreshArrivals /></div></section>
      <section className="alt"><div className="wrap"><HomeServices /></div></section>
      <section><div className="wrap"><Standard /><Partners kind="brand" title="Brands we deal with" /></div></section>
      <FinanceSection />
      <Testimonials />
      <Handovers />
      <section style={{ paddingTop: 0 }}><div className="wrap"><SellCta /></div></section>
    </>
  );
}
