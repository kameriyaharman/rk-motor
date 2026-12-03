import { IMG } from '@/lib/images';
import { Suspense } from 'react';
import Vehicles from '@/components/Vehicles';

export const metadata = { title: 'Buy Your Bike — Pre-owned Bikes & Scooters in Stock', description: 'All quality-checked pre-owned bikes and scooters at BK Motors with price, KM, owner and finance details. Filter by brand, budget and year.' };

export default function Page() {
  return (
    <>
      <div className="pagehead" style={{ '--ph-img': `url(${IMG.orangeBike})` }}><div className="wrap"><div className="crumbs">Home / Vehicles</div><h1>Buy your bike</h1><p className="muted">Every vehicle here is in our showroom now — inspected, papers verified, price shown.</p></div></div>
      <Suspense fallback={<div className="wrap muted" style={{ padding: 30 }}>Loading…</div>}><Vehicles /></Suspense>
    </>
  );
}
