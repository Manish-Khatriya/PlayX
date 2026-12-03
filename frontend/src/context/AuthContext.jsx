import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { LogOut } from 'lucide-react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('playx_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('playx_token'));
  const [loading, setLoading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const persistAuth = useCallback((jwtToken, userData) => {
    localStorage.setItem('playx_token', jwtToken);
    localStorage.setItem('playx_user', JSON.stringify(userData));
    setToken(jwtToken);
    setUser(userData);
  }, []);

  const logout = useCallback((options = {}) => {
    const isSilent = options === true || options?.silent === true;

    if (localStorage.getItem('playx_token')) {
      api.post('/auth/logout').catch(() => {});
    }

    if (isSilent) {
      localStorage.removeItem('playx_token');
      localStorage.removeItem('playx_user');
      setToken(null);
      setUser(null);
      return;
    }

    // Visual logout feedback + clean full-page refresh so cart/wishlist/profile reset cleanly
    setLoggingOut(true);
    sessionStorage.setItem('playx_logout_toast', '1');
    localStorage.removeItem('playx_token');
    localStorage.removeItem('playx_user');
    setToken(null);
    setUser(null);

    const isAdminPortal = import.meta.env.VITE_APP_MODE === 'admin';
    setTimeout(() => {
      window.location.replace(isAdminPortal ? '/login' : '/');
    }, 650);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!localStorage.getItem('playx_token')) return;
    try {
      const res = await api.get('/auth/me');
      localStorage.setItem('playx_user', JSON.stringify(res.data));
      setUser(res.data);
    } catch {
      logout({ silent: true });
    }
  }, [logout]);

  useEffect(() => {
    if (token) {
      refreshProfile();
    }
  }, [token, refreshProfile]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      const { token: jwtToken, user: userData } = res.data;
      persistAuth(jwtToken, userData);
      return userData;
    } finally {
      setLoading(false);
    }
  };

  // Step 1 of Registration: creates pending user & sends 6-digit Email OTP
  const register = async (fullName, email, password) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/register', { fullName, email, password });
      return res.data; // { message, email, otpRequired, emailSent, devOtp }
    } finally {
      setLoading(false);
    }
  };

  // Step 2 of Registration: verifies OTP & issues JWT Token
  const verifyRegistrationOtp = async (email, otp) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/verify-otp', { email, otp });
      const { token: jwtToken, user: userData } = res.data;
      persistAuth(jwtToken, userData);
      return userData;
    } finally {
      setLoading(false);
    }
  };

  const resendRegistrationOtp = async (email) => {
    const res = await api.post('/auth/resend-otp', { email });
    return res.data;
  };

  const loginWithGoogle = async (idToken) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/google', { idToken });
      const { token: jwtToken, user: userData } = res.data;
      persistAuth(jwtToken, userData);
      return userData;
    } finally {
      setLoading(false);
    }
  };

  const isAuthenticated = Boolean(token && user);
  const isAdmin = Boolean(user?.roles?.includes('ROLE_ADMIN'));

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        loggingOut,
        isAuthenticated,
        isAdmin,
        login,
        register,
        verifyRegistrationOtp,
        resendRegistrationOtp,
        loginWithGoogle,
        logout,
        refreshProfile,
      }}
    >
      {children}

      {/* Sleek Full-Screen Signing Out Overlay */}
      {loggingOut && (
        <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#12062B]/80 backdrop-blur-md">
          <div className="flex flex-col items-center rounded-3xl border border-white/15 bg-[#1B0A3E]/95 px-10 py-8 text-center shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
            <div className="relative flex h-16 w-16 items-center justify-center">
              <div className="absolute inset-0 animate-spin rounded-full border-[3px] border-[#7B2FF7]/30 border-t-[#A855F7]" />
              <LogOut className="h-6 w-6 text-white" />
            </div>
            <h2 className="mt-4 font-display text-lg font-extrabold text-white">
              Signing you out...
            </h2>
            <p className="mt-1 text-xs font-medium text-white/70">
              Safely clearing your PlayX session
            </p>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
