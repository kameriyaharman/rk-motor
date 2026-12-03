import { PageHead } from '@/components/Content';
import Gallery from '@/components/Gallery';

export const metadata = { title: 'Gallery — Handovers, Showroom & Happy Riders' };
export default function Page() {
  return (
    <>
      <PageHead page="gallery" />
      <section><div className="wrap"><Gallery /></div></section>
    </>
  );
}
