import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AttendanceProvider } from './context/AttendanceContext';
import AppLayout from './components/layouts/AppLayout';
import ProtectedRoute from './components/ui/ProtectedRoute';

import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import ScanPage from './pages/ScanPage';
import TugasLuarPage from './pages/TugasLuarPage';
import PengajuanPage from './pages/PengajuanPage';
import RiwayatPage from './pages/RiwayatPage';

export default function App() {
  return (
    <AuthProvider>
      <AttendanceProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Login Route */}
              <Route path="/login" element={<LoginPage />} />

              {/* Protected Routes inside App Shell */}
              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/" element={<HomePage />} />
                <Route path="/scan" element={<ScanPage />} />
                <Route path="/tugas-luar" element={<TugasLuarPage />} />
                <Route path="/pengajuan" element={<PengajuanPage />} />
                <Route path="/riwayat" element={<RiwayatPage />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AttendanceProvider>
    </AuthProvider>
  );
}
