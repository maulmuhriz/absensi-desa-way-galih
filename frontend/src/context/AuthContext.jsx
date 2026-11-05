import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const MOCK_ACCOUNTS = [
  {
    id: 1,
    name: 'Ohyul',
    email: 'kades@desawaygalih.id',
    jabatan: 'Kepala Desa',
    unitKerja: 'Kantor Desa Way Galih',
    roles: ['Admin', 'Pegawai'],
    status: 'Aktif',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 2,
    name: 'Sekretaris Desa (Sekdes)',
    email: 'sekdes@desawaygalih.id',
    jabatan: 'Sekretaris Desa',
    unitKerja: 'Kantor Desa Way Galih',
    roles: ['Admin', 'Pegawai'],
    status: 'Aktif',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 3,
    name: 'Budi Santoso',
    email: 'budi.santoso@desawaygalih.id',
    jabatan: 'Kaur Perencanaan',
    unitKerja: 'Kantor Desa Way Galih',
    roles: ['Pegawai'],
    status: 'Aktif',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
  },
];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('auth_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Initialize and verify existing token
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('auth_token');
      if (token) {
        try {
          if (token.startsWith('mock_token_')) {
            // Mock token persists locally
            const saved = localStorage.getItem('auth_user');
            if (saved) setUser(JSON.parse(saved));
          } else {
            const res = await api.get('/user');
            const userData = res.data.data || res.data;
            setUser(userData);
            localStorage.setItem('auth_user', JSON.stringify(userData));
          }
        } catch {
          localStorage.removeItem('auth_token');
          localStorage.removeItem('auth_user');
          setUser(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  // Google Login flow (Backend Sanctum authentication)
  const loginWithGoogle = async (credential) => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await api.post('/auth/google', { credential });
      const { token, user: userData } = res.data;
      localStorage.setItem('auth_token', token);
      localStorage.setItem('auth_user', JSON.stringify(userData));
      setUser(userData);
      return { success: true, user: userData };
    } catch (err) {
      const status = err.response?.status;
      let errorType = 'UNKNOWN';
      let message = 'Gagal melakukan autentikasi Google. Silakan periksa koneksi Anda.';

      if (status === 403) {
        errorType = 'WHITELIST_DENIED';
        message =
          err.response?.data?.message ||
          'Email Google Anda belum terdaftar dalam whitelist resmi Pemerintah Desa Way Galih.';
      } else if (status === 423) {
        errorType = 'ACCOUNT_DISABLED';
        message = 'Akun pegawai Anda sedang dinonaktifkan oleh Administrator Desa.';
      } else if (err.response?.data?.message) {
        message = err.response.data.message;
      }

      const errPayload = { type: errorType, message };
      setAuthError(errPayload);
      return { success: false, ...errPayload };
    } finally {
      setLoading(false);
    }
  };

  // Mock Login Simulation for UI/UX testing & offline demos
  const simulateLogin = useCallback((type = 'kades') => {
    setAuthError(null);

    if (type === 'unwhitelisted') {
      const err = {
        type: 'WHITELIST_DENIED',
        email: 'user.luar@gmail.com',
        message:
          'Email user.luar@gmail.com tidak terdaftar dalam whitelist resmi Pemerintah Desa Way Galih.',
      };
      setAuthError(err);
      return { success: false, ...err };
    }

    if (type === 'disabled') {
      const err = {
        type: 'ACCOUNT_DISABLED',
        email: 'pegawai.nonaktif@desawaygalih.id',
        message:
          'Akses akun Anda telah dinonaktifkan oleh Administrator Desa Way Galih.',
      };
      setAuthError(err);
      return { success: false, ...err };
    }

    let targetUser = MOCK_ACCOUNTS[0]; // Kades default
    if (type === 'sekdes') targetUser = MOCK_ACCOUNTS[1];
    if (type === 'pegawai') targetUser = MOCK_ACCOUNTS[2];

    localStorage.setItem('auth_token', `mock_token_${targetUser.id}`);
    localStorage.setItem('auth_user', JSON.stringify(targetUser));
    setUser(targetUser);
    return { success: true, user: targetUser };
  }, []);

  const logout = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      if (token && !token.startsWith('mock_token_')) {
        await api.post('/auth/logout');
      }
    } catch {
      // Ignore network failures on logout
    } finally {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      setUser(null);
      setAuthError(null);
      window.location.href = '/login';
    }
  };

  const clearAuthError = () => setAuthError(null);

  const hasRole = (roleName) => {
    if (!user || !user.roles) return false;
    return user.roles.includes(roleName);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        clearAuthError,
        isAuthenticated: !!user,
        loginWithGoogle,
        simulateLogin,
        logout,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
