'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [['/cai-dat', 'Quy định mã CT'], ['/cai-dat/thong-bao', 'Thông báo, ngân sách, vùng miền']];

export default function CaiDatLayout({ children }) {
  const path = usePathname();
  return <>
    <div className="row" style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: 4, marginBottom: 18, width: 'fit-content' }}>
      {TABS.map(([h, l]) => <Link key={h} href={h} className={'btn' + (path === h ? '' : ' ghost')}
        style={{ textDecoration: 'none', ...(path === h ? {} : { background: 'transparent' }) }}>{l}</Link>)}
    </div>
    {children}
  </>;
}
