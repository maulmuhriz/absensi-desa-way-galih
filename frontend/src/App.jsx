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

// Admin Pages & Layout
import AdminLayout from './components/admin/AdminLayout';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminVerifikasiPage from './pages/admin/AdminVerifikasiPage';
import AdminLaporanPage from './pages/admin/AdminLaporanPage';
import AdminPengaturanPage from './pages/admin/AdminPengaturanPage';

export default function App() {
  return (
    <AuthProvider>
      <AttendanceProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Login Route */}
              <Route path="/login" element={<LoginPage />} />

              {/* Protected Routes inside Mobile App Shell */}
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

              {/* Admin Portal Routes (Desktop Admin Shell) */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboardPage />} />
                <Route path="pegawai" element={<AdminUsersPage />} />
                <Route path="verifikasi" element={<AdminVerifikasiPage />} />
                <Route path="laporan" element={<AdminLaporanPage />} />
                <Route path="pengaturan" element={<AdminPengaturanPage />} />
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
