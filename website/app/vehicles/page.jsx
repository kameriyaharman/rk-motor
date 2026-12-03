import { PageHead } from '@/components/Content';
import { Suspense } from 'react';
import Vehicles from '@/components/Vehicles';

export const metadata = { title: 'Buy Your Bike — Pre-owned Bikes & Scooters in Stock', description: 'All quality-checked pre-owned bikes and scooters at BK Motors with price, KM, owner and finance details. Filter by brand, budget and year.' };

export default function Page() {
  return (
    <>
      <PageHead page="vehicles" crumbs="Home / Vehicles" />
      <Suspense fallback={<div className="wrap muted" style={{ padding: 30 }}>Loading…</div>}><Vehicles /></Suspense>
    </>
  );
}
