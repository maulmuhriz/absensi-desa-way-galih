import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('auth_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('auth_token');
      if (token) {
        try {
          const res = await api.get('/user');
          setUser(res.data.data || res.data);
          localStorage.setItem('auth_user', JSON.stringify(res.data.data || res.data));
        } catch {
          // If token invalid, remove it
          localStorage.removeItem('auth_token');
          localStorage.removeItem('auth_user');
          setUser(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const loginWithGoogle = async (credential) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/google', { credential });
      const { token, user: userData } = res.data;
      localStorage.setItem('auth_token', token);
      localStorage.setItem('auth_user', JSON.stringify(userData));
      setUser(userData);
      return { success: true, user: userData };
    } catch (err) {
      const message =
        err.response?.data?.message ||
        'Gagal login dengan akun Google. Pastikan email Anda terdaftar dalam whitelist.';
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore error on logout
    } finally {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      setUser(null);
      window.location.href = '/login';
    }
  };

  // Mock login for offline testing/development when backend is not running
  const mockLogin = (role = 'Pegawai') => {
    const mockUser = {
      id: 1,
      name: 'Ohyul',
      email: 'ohyul@desawaygalih.id',
      jabatan: role === 'Admin' ? 'Kepala Desa' : 'Kaur Perencanaan',
      unitKerja: 'Kantor Desa Way Galih',
      roles: role === 'Admin' ? ['Admin', 'Pegawai'] : ['Pegawai'],
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    };
    localStorage.setItem('auth_token', 'mock_token_123');
    localStorage.setItem('auth_user', JSON.stringify(mockUser));
    setUser(mockUser);
  };

  const hasRole = (roleName) => {
    if (!user || !user.roles) return false;
    return user.roles.includes(roleName);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        loginWithGoogle,
        logout,
        mockLogin,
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

