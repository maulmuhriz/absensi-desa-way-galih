import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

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
      const token = localStorage.getItem('token') || localStorage.getItem('auth_token');
      if (token) {
        try {
          const res = await api.get('/user');
          const userData = res.data.data || res.data;
          setUser(userData);
          localStorage.setItem('auth_user', JSON.stringify(userData));
        } catch {
          localStorage.removeItem('token');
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
      localStorage.setItem('token', token);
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
      } else if (status === 401) {
        // Token Google tidak valid / kedaluwarsa. Sebelumnya status ini jatuh ke
        // errorType 'UNKNOWN' sehingga modal menampilkan judul "Akun Dinonaktifkan"
        // dan pesan generik yang menyesatkan (menyuruh "periksa koneksi").
        errorType = 'INVALID_TOKEN';
        message =
          err.response?.data?.message ||
          'Sesi Google Anda tidak valid atau sudah kedaluwarsa. Silakan coba masuk kembali.';
      } else if (status === 429) {
        errorType = 'RATE_LIMITED';
        message =
          err.response?.data?.message ||
          'Terlalu banyak percobaan masuk. Mohon tunggu satu menit lalu coba lagi.';
      } else if (status === 422) {
        errorType = 'INVALID_REQUEST';
        message = err.response?.data?.message || 'Data autentikasi tidak lengkap.';
      } else if (status >= 500) {
        errorType = 'SERVER_ERROR';
        message =
          err.response?.data?.message ||
          'Server gagal memverifikasi akun. Silakan coba lagi beberapa saat lagi.';
      } else if (err.response?.data?.message) {
        message = err.response.data.message;
      }

      // Sertakan email yang dicoba agar pengguna bisa memastikan akun mana yang dipakai.
      const emailDicoba =
        err.config?.data && typeof err.config.data === 'string'
          ? (() => {
              try {
                return JSON.parse(err.config.data)?.email || null;
              } catch {
                return null;
              }
            })()
          : null;

      const errPayload = { type: errorType, message, email: emailDicoba };
      setAuthError(errPayload);
      return { success: false, ...errPayload };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      const token = localStorage.getItem('token') || localStorage.getItem('auth_token');
      if (token) {
        await api.post('/auth/logout');
      }
    } catch {
      // Ignore network failures on logout
    } finally {
      localStorage.removeItem('token');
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
    if (Array.isArray(user.roles)) {
      return user.roles.some((r) => (typeof r === 'string' ? r : r?.nama || r?.name) === roleName);
    }
    return user.roles === roleName;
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

