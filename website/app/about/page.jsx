import { Ic } from '@/components/Icons';
import { IMG } from '@/lib/images';
import { HeroStats } from '@/components/Home';

export const metadata = { title: 'About BK Motors — Your Trust, Our Responsibility', description: 'Established in 2020, BK Motors is a trusted destination for pre-owned bikes and scooters in West Bengal — buy, sell, exchange, finance and ownership transfer under one roof.' };

export default function Page() {
  return (
    <>
      <div className="pagehead" style={{ '--ph-img': `url(${IMG.workshop})` }}><div className="wrap"><div className="eyebrow">About BK Motors</div><h1>Your Trust, Our Responsibility.</h1><p className="muted">Your Journey. Your Ride. Our Responsibility.</p></div></div>
      <section><div className="wrap prose" style={{ maxWidth: 860 }}>
        <p>Established in 2020, BK Motors is a trusted destination for pre-owned bikes and scooters, committed to delivering a professional, transparent, and customer-focused two-wheeler experience.</p>
        <p>We believe that finding the right vehicle should be simple, convenient, and reassuring. Whether you are purchasing your first scooter, upgrading to a motorcycle, selling your existing vehicle, or looking for an exchange, BK Motors brings essential two-wheeler services together under one roof.</p>
        <div style={{ margin: '30px 0' }}><HeroStats /></div>
        <div className="imgband" style={{ backgroundImage: `url(${IMG.rider})`, minHeight: 320, marginBottom: 20 }} role="img" aria-label="Rider on a motorcycle" />
        <h2>Complete Two-Wheeler Solutions</h2>
        <p>At BK Motors, we go beyond buying and selling vehicles. Our goal is to support customers throughout their two-wheeler ownership journey with practical solutions tailored to their needs.</p>
        <div className="grid3">
          {[['motorcycle', 'Buy', 'Explore a range of pre-owned bikes and scooters to find the right combination of performance, practicality, and budget.'],
            ['sell', 'Sell', 'Get assistance in selling your existing two-wheeler through a straightforward and customer-friendly process.'],
            ['exchange', 'Exchange', 'Upgrade your ride with exchange assistance designed to make changing vehicles more convenient.'],
            ['wrench', 'Service & Maintenance', 'Access assistance with vehicle servicing and maintenance to help keep your two-wheeler road-ready.'],
            ['finance', 'Finance Assistance', 'Explore available financing options with support throughout the application process, subject to lender eligibility and approval.'],
            ['doc', 'Ownership Transfer', 'Receive guidance with the documentation and procedures required to transfer vehicle ownership.']].map(([i, t, d]) => (
            <div className="card svc reveal" key={t}><div className="ic badge"><Ic n={i} size={24} /></div><h3>{t}</h3><p>{d}</p></div>
          ))}
        </div>
        <h2>Built on Trust. Driven by Service.</h2>
        <p>Since our establishment, we have worked towards building lasting customer relationships through responsible dealings, personal attention, and a commitment to customer satisfaction.</p>
        <p>We understand that purchasing a pre-owned vehicle is an important decision. That is why we believe in helping customers make informed choices, understand the details of their purchase, and move forward with greater confidence.</p>
        <p>For us, every customer relationship matters, and every vehicle transaction is an opportunity to earn trust.</p>
        <h2>Our Vision</h2>
        <p>Our vision is to make BK Motors a preferred destination for two-wheeler solutions by continuously improving our services, strengthening customer relationships, and embracing the evolving needs of modern mobility.</p>
        <p>As we look ahead, we aim to explore new opportunities, including electric two-wheelers, while maintaining the values that define our business: trust, transparency, service, and responsibility.</p>
        <h2>Why Choose BK Motors?</h2>
        <ul className="list">
          <li>A complete destination for buying, selling, exchanging, and maintaining two-wheelers.</li>
          <li>Options to suit different customer needs and budgets.</li>
          <li>Customer-focused assistance throughout the vehicle transaction process.</li>
          <li>Support with available finance facilities and ownership transfer procedures.</li>
          <li>A long-term commitment to reliable service and lasting relationships.</li>
        </ul>
        <p style={{ marginTop: 24 }}>BK Motors is more than a place to buy or sell a vehicle. It is a partner in your two-wheeler journey.</p>
        <p><b>Thank you for being a part of our journey since 2020.</b></p>
      </div></section>
    </>
  );
}
