import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  apiGetMe,
  apiLogin,
  apiLogout,
  apiRegister,
  apiResetPassword,
  apiSendOtp,
} from '../lib/api';
import type { CustomerUser, OtpPurpose, SendOtpResponse } from '../types/auth';

interface AuthContextValue {
  user: CustomerUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (phone: string, password: string) => Promise<CustomerUser>;
  register: (payload: {
    name: string;
    phone: string;
    email?: string;
    password: string;
    otp?: string;
  }) => Promise<CustomerUser>;
  logout: () => Promise<void>;
  sendOtp: (phone: string, purpose: OtpPurpose) => Promise<SendOtpResponse>;
  resetPassword: (payload: {
    phone: string;
    otp: string;
    newPassword: string;
  }) => Promise<{ message: string }>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CustomerUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const me = await apiGetMe();
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (phone: string, password: string) => {
    const loggedIn = await apiLogin(phone, password);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const register = useCallback(
    async (payload: {
      name: string;
      phone: string;
      email?: string;
      password: string;
      otp?: string;
    }) => {
      const created = await apiRegister(payload);
      setUser(created);
      return created;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await apiLogout();
    } finally {
      setUser(null);
    }
  }, []);

  const sendOtp = useCallback(
    (phone: string, purpose: OtpPurpose) => apiSendOtp(phone, purpose),
    []
  );

  const resetPassword = useCallback(
    (payload: { phone: string; otp: string; newPassword: string }) =>
      apiResetPassword(payload),
    []
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      loading,
      login,
      register,
      logout,
      sendOtp,
      resetPassword,
      refreshUser,
    }),
    [user, loading, login, register, logout, sendOtp, resetPassword, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
