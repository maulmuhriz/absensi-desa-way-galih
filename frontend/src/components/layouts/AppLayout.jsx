import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import BottomNavbar from './BottomNavbar';

export default function AppLayout() {
  const location = useLocation();

  // Certain pages like /scan might use custom top bar or full screen camera
  const isFullScreenPage = location.pathname === '/scan';

  return (
    <div className="min-h-screen bg-[#f4f6fa] flex justify-center">
      <div className="w-full max-w-md bg-white min-h-screen flex flex-col shadow-xl shadow-slate-200/50 relative">
        {!isFullScreenPage && <Header />}
        
        <main className="flex-1 pb-24 overflow-y-auto">
          <Outlet />
        </main>

        {!isFullScreenPage && <BottomNavbar />}
      </div>
    </div>
  );
}

