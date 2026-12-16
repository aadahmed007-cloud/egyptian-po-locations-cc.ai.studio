import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { downloadAuthenticatedFile } from '../utils/authenticatedDownload';

interface AdminAuthContextType {
  token: string | null;
  isAuthenticated: boolean;
  login: (key: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  isLoginModalOpen: boolean;
  loginModalReason: string;
  openLoginModal: (reason?: string) => void;
  closeLoginModal: () => void;
  authFetch: (url: string, init?: RequestInit) => Promise<Response>;
  downloadFile: (url: string, filename: string) => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

const STORAGE_KEY = 'eg_post_admin_session_token';

export const AdminAuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Read token ONLY from ephemeral sessionStorage (never localStorage)
  const [token, setToken] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginModalReason, setLoginModalReason] = useState('');

  const isAuthenticated = !!token;

  // Verify token validity on initial mount
  useEffect(() => {
    if (token) {
      fetch('/api/auth/status', {
        headers: { 'x-admin-key': token },
      })
        .then(res => res.json())
        .then(data => {
          if (!data.authenticated) {
            setToken(null);
            try {
              sessionStorage.removeItem(STORAGE_KEY);
            } catch {
              // Ignore session storage errors
            }
          }
        })
        .catch(() => {
          // If server check fails, keep token for retry
        });
    }
  }, [token]);

  const openLoginModal = useCallback((reason?: string) => {
    setLoginModalReason(reason || 'يتطلب هذا الإجراء صلاحيات الإشراف والرقابة المركزية.');
    setIsLoginModalOpen(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    setIsLoginModalOpen(false);
    setLoginModalReason('');
  }, []);

  const login = useCallback(async (key: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const trimmedKey = (key || '').trim();
      if (!trimmedKey) {
        return { success: false, error: 'يرجى إدخال مفتاح الإدارة' };
      }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ admin_key: trimmedKey }),
      });

      const data = await res.json();
      if (res.ok && data.success && data.token) {
        setToken(data.token);
        try {
          sessionStorage.setItem(STORAGE_KEY, data.token);
        } catch {
          // Ignore session storage failure in private browsing
        }
        setIsLoginModalOpen(false);
        setLoginModalReason('');
        return { success: true };
      }

      return {
        success: false,
        error: data.error || 'مفتاح الإدارة غير صالح. يرجى المحاولة مرة أخرى.',
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'فشل الاتصال بخدمة التحقق';
      return { success: false, error: msg };
    }
  }, []);

  const logout = useCallback(async () => {
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { 'x-admin-key': token },
        });
      } catch {
        // Silently proceed with local cleanup
      }
    }
    setToken(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore session storage failure
    }
  }, [token]);

  const authFetch = useCallback(
    async (url: string, init?: RequestInit): Promise<Response> => {
      const headers = new Headers(init?.headers || {});
      if (token) {
        headers.set('x-admin-key', token);
      }

      const res = await fetch(url, {
        ...init,
        headers,
      });

      if (res.status === 401) {
        openLoginModal('انتهت صلاحية جلسة الإشراف، أو تتطلب هذه العملية مصادقة إدارية.');
      }

      return res;
    },
    [token, openLoginModal]
  );

  const downloadFile = useCallback(
    async (url: string, filename: string): Promise<void> => {
      if (!token) {
        openLoginModal('يتطلب تصدير بيانات الاستبيانات إدخال مفتاح الإدارة المعتمد.');
        return;
      }
      try {
        await downloadAuthenticatedFile(url, filename, token);
      } catch (err) {
        console.error('Download error:', err);
        openLoginModal('فشل تحميل الملف: يرجى التحقق من صلاحيات الإدارة.');
      }
    },
    [token, openLoginModal]
  );

  return (
    <AdminAuthContext.Provider
      value={{
        token,
        isAuthenticated,
        login,
        logout,
        isLoginModalOpen,
        loginModalReason,
        openLoginModal,
        closeLoginModal,
        authFetch,
        downloadFile,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export function useAdminAuth(): AdminAuthContextType {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
}
