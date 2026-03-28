'use client';

import dynamic from 'next/dynamic';

const MCSimulator = dynamic(() => import('@/components/MCSimulator'), { ssr: false });

export default function Home() {
  return <MCSimulator />;
}
