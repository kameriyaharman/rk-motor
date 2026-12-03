import Link from 'next/link';
export default function NotFound() {
  return <div className="wrap" style={{ padding: '80px 20px', textAlign: 'center' }}><h1>Page not found</h1><Link href="/" className="btn red">Go home</Link></div>;
}
