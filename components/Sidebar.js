'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ExportBrief from './ExportBrief';

export const PAGES = [
  { href: '/', label: 'Tổng quan', color: 'var(--sky)' },
  { href: '/tien-do', label: 'Theo dõi tiến độ', color: 'var(--mint)' },
  { href: '/tai-lieu', label: 'Tài liệu PDF', color: 'var(--rose)' },
  { href: '/cai-dat', label: 'Cài đặt chương trình', color: 'var(--peach)' },
  { href: '/up-thong-tin', label: 'Up thông tin', color: 'var(--butter)' },
];

export default function Sidebar() {
  const path = usePathname();
  return (
    <aside className="side">
      <div className="brand">Khuyến mãi<small>Quản lý và theo dõi CTKM</small></div>
      <nav className="nav">
        {PAGES.map(p => (
          <Link key={p.href} href={p.href} className={(p.href === '/' ? path === '/' : path.startsWith(p.href)) ? 'on' : ''}>
            <span className="dot" style={{ background: p.color }} />{p.label}
          </Link>
        ))}
      </nav>
      <ExportBrief />
    </aside>
  );
}
