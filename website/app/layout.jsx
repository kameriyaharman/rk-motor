import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { SiteProvider } from '@/lib/site';
import FloatWa from '@/components/FloatWa';
import { Reveal } from '@/components/Motion';

export const metadata = {
  title: { default: 'BK Motors — Pre-owned Bikes & Scooty Showroom, North 24 Parganas', template: '%s · BK Motors' },
  description: 'Best premium pre-owned 2-wheeler showroom in West Bengal since 2020. Quality-checked bikes & scooters, easy finance, exchange bonus and 7-day guaranteed RC transfer.',
  openGraph: { siteName: 'BK Motors', type: 'website', images: ['/logo.png'] },
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#0f0f12' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <SiteProvider>
          <Header />
          <main>{children}</main>
          <Footer />
          <FloatWa />
          <Reveal />
        </SiteProvider>
      </body>
    </html>
  );
}
