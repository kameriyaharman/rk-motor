import { Suspense } from 'react';
import VehicleDetail from '@/components/VehicleDetail';

export const metadata = { title: 'Vehicle details' };
export default function Page() {
  return <Suspense fallback={<div className="wrap muted" style={{ padding: 40 }}>Loading…</div>}><VehicleDetail /></Suspense>;
}
