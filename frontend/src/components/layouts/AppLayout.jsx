import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import BottomNavbar from './BottomNavbar';

export default function AppLayout() {
  const location = useLocation();

  // Certain pages like /scan might use custom top bar or full screen camera
  const isFullScreenPage = location.pathname === '/scan';

  return (
    <div className="min-h-screen bg-[#f4f6fa] flex justify-center py-0 md:py-6 lg:py-8 px-0 md:px-4">
      <div className="w-full max-w-md md:max-w-4xl lg:max-w-6xl bg-white min-h-screen md:min-h-[calc(100vh-3rem)] lg:min-h-[calc(100vh-4rem)] flex flex-col md:rounded-3xl md:border md:border-slate-200/90 shadow-xl shadow-slate-200/50 relative overflow-hidden">
        {!isFullScreenPage && <Header />}
        
        <main className="flex-1 pb-24 md:pb-8 overflow-y-auto">
          <Outlet />
        </main>

        {!isFullScreenPage && <BottomNavbar />}
      </div>
    </div>
  );
}

