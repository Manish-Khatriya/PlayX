import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import PlayXChatbot from '../components/PlayXChatbot';
import FestivalOfferBanner from '../components/FestivalOfferBanner';

export default function MainLayout() {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <div className="flex min-h-screen flex-col bg-[#F6EFEE]">
      <Navbar />
      <FestivalOfferBanner />
      <main className={`flex-1 ${isHome ? '' : 'pt-3'}`}>
        <Outlet />
      </main>
      <Footer />
      <PlayXChatbot />
    </div>
  );
}
