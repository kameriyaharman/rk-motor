import { PageHead } from '@/components/Content';
import Terms from '@/components/Terms';

export const metadata = { title: 'Terms & Conditions — Purchase, Sale & Exchange', description: 'BK Motors terms and conditions for vehicle purchase, name transfer, exchange, refund and buy-back.' };
export default function Page() {
  return (
    <>
      <PageHead page="terms" />
      <section><div className="wrap"><Terms /></div></section>
    </>
  );
}
