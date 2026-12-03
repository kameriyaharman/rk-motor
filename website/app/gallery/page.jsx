import { IMG } from '@/lib/images';
import Gallery from '@/components/Gallery';

export const metadata = { title: 'Gallery — Handovers, Showroom & Happy Riders' };
export default function Page() {
  return (
    <>
      <div className="pagehead" style={{ '--ph-img': `url(${IMG.street})` }}><div className="wrap"><div className="eyebrow">Gallery</div><h1>Handovers, showroom &amp; happy riders</h1></div></div>
      <section><div className="wrap"><Gallery /></div></section>
    </>
  );
}
