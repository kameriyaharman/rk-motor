import { IMG } from '@/lib/images';
import Terms from '@/components/Terms';

export const metadata = { title: 'Terms & Conditions — Purchase, Sale & Exchange', description: 'BK Motors terms and conditions for vehicle purchase, name transfer, exchange, refund and buy-back.' };
export default function Page() {
  return (
    <>
      <div className="pagehead" style={{ '--ph-img': `url(${IMG.rider})` }}><div className="wrap"><div className="eyebrow">Notice / declaration</div><h1>Terms &amp; conditions</h1><p className="muted">Regarding purchase, sale &amp; exchange of vehicles at BK Motors.</p></div></div>
      <section><div className="wrap"><Terms /></div></section>
    </>
  );
}
