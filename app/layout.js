import './globals.css';
import Sidebar from '../components/Sidebar';
export const metadata = { title: 'Quản lý khuyến mãi' };
export default function RootLayout({ children }) {
  return (
    <html lang="vi"><body>
      <div className="shell"><Sidebar /><main>{children}</main></div>
    </body></html>
  );
}
