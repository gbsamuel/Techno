'use client';

import Link from 'next/link';
import { Orb } from '@/components/nw/Orb';
import { useNow } from '@/components/nw/useLocal';

const REKAP = [
  { label: 'Narik', value: '8 j 20 m' },
  { label: 'Istirahat', value: '1 j 10 m' },
  { label: 'Tenaga', value: 'Mulai turun' },
  { label: 'Pikiran', value: 'Lebih ringan' },
];

function resetHari() {
  for (const k of ['narik-mulai', 'istirahat-mulai', 'cek-kss', 'cek-tidur', 'cek-mood', 'cek-pemicu']) {
    window.localStorage.removeItem('nw:' + k);
  }
}

export default function PulangPage() {
  const now = useNow(4000);
  const tarik = Math.floor(now / 4000) % 2 === 0;

  return (
    <div className="flex min-h-dvh flex-1 flex-col" style={{ background: 'linear-gradient(180deg, #F6D9C7 0%, #F3E6DC 34%, #F5F5F7 62%)' }}>
      <div aria-hidden="true" className="relative grid h-[250px] shrink-0 place-items-center overflow-hidden">
        <Orb size={120} tone="dusk" face="content" style={{ animation: 'nw-drift 14s ease-in-out infinite alternate' }} />
        <div className="absolute inset-x-0 bottom-0 h-24" style={{ background: 'linear-gradient(to top, rgba(243,230,220,1), rgba(243,230,220,0))' }} />
      </div>

      <div className="flex flex-1 flex-col px-5 pb-8 lg:px-[calc(50%-260px)]">
        <h1 className="px-1 text-[34px] font-bold leading-[1.06] tracking-[-0.03em]">Hari ini udah cukup.</h1>
        <p className="mt-2 px-1 text-[17px] leading-[1.45] text-sub">Pulang, makan, tidur. Besok mulai 06.30.</p>

        <div className="nw-glass mt-6 grid grid-cols-2 overflow-hidden rounded-[22px]">
          {REKAP.map((r, i) => (
            <div key={r.label} className={`px-5 py-4 ${i % 2 === 0 ? 'border-r border-hair' : ''} ${i < 2 ? 'border-b border-hair' : ''}`}>
              <p className="text-[12px] text-sub">{r.label}</p>
              <p className="mt-1 text-[19px] font-semibold tracking-[-0.01em]">{r.value}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 px-1 text-[12px] text-faint">Data contoh</p>

        <div className="flex-1" />
        <div className="nw-glass mb-4 mt-6 flex items-center gap-4 rounded-[22px] px-4 py-3">
          <Orb size={36} tone="dusk" face="calm" breathe />
          <p className="text-[15px] font-medium" suppressHydrationWarning>{tarik ? 'Tarik napas pelan...' : 'Buang lebih lama. Tiga kali aja.'}</p>
        </div>
        <Link href="/beranda" onClick={resetHari} className="nw-btn nw-btn-primary h-[56px] text-[17px]">
          Sampai besok
        </Link>
        <p className="mt-3 text-center text-[13px] text-sub">Aplikasi nggak ganggu sampai jam tidur.</p>
      </div>
    </div>
  );
}
