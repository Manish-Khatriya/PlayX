import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function MainLayout() {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <div className="flex min-h-screen flex-col bg-[#F6EFEE]">
      <Navbar />
      <main key={location.pathname} className={`flex-1 animate-fade-up ${isHome ? '' : 'pt-3'}`}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
