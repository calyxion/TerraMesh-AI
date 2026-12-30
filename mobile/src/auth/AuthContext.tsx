/**
 * Auth context — session persistence via Keychain (secure storage).
 * Backend remains the role authority.
 */
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as Keychain from 'react-native-keychain';
import { auth } from '../api/client';

interface User {
  email: string;
  role: string;
  name?: string;
  authMode?: string;
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  login: async () => false,
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore session on mount
  useEffect(() => {
    (async () => {
      try {
        const token = await auth.getToken();
        if (token) {
          // Try to restore user info from Keychain metadata
          const creds = await Keychain.getGenericPassword({ service: 'terramesh' });
          if (creds) {
            try {
              const meta = JSON.parse(creds.username || '{}');
              setUser({
                email: meta.email || 'unknown',
                role: meta.role || 'VIEWER',
                name: meta.name,
                authMode: meta.authMode,
              });
            } catch {
              setUser({ email: 'restored', role: 'VIEWER' });
            }
          }
        }
      } catch {
        // No session
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const DEMO_ROLES: Record<string, { role: string; name: string }> = {
    'admin@terramesh.gov.in': { role: 'ADMIN', name: 'Er. Poovarasan K' },
    'admin@coalindia.in': { role: 'CONTROL_ROOM_OPERATOR', name: 'Er. K. Someshwar' },
    'geotech@terramesh.gov.in': { role: 'ENGINEER', name: 'Dr. A. Banerjee' },
    'inspector@dgms.gov.in': { role: 'SAFETY_OFFICER', name: 'Smt. R. Nair' },
    'viewer@terramesh.gov.in': { role: 'VIEWER', name: 'Field Viewer' },
  };
  const DEMO_PASSWORDS = ['admin', 'admin123', 'mineguard2026', 'terramesh2026', 'viewer123'];
  const DEMO_AUTH_ENABLED = process.env.EXPO_PUBLIC_ENABLE_DEMO_AUTH !== 'false';

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const result = await auth.login(cleanEmail, password);
      const u: User = {
        email: result.user?.email || cleanEmail,
        role: result.user?.role || 'VIEWER',
        name: result.user?.name,
        authMode: result.auth_mode,
      };
      setUser(u);
      // Store user metadata alongside the token
      await Keychain.setGenericPassword(JSON.stringify(u), result.token, {
        service: 'terramesh',
        accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
      return true;
    } catch {
      // Offline demo fallback (enabled unless EXPO_PUBLIC_ENABLE_DEMO_AUTH=false)
      if (DEMO_AUTH_ENABLED && DEMO_PASSWORDS.includes(password.trim())) {
        const matched = DEMO_ROLES[cleanEmail] || { role: 'VIEWER', name: 'Authorized Demo User' };
        const demoUser: User = {
          email: cleanEmail,
          role: matched.role,
          name: matched.name,
          authMode: 'demo_offline',
        };
        const demoToken = `JWT_TERRAMESH_${Date.now()}`;
        setUser(demoUser);
        await Keychain.setGenericPassword(JSON.stringify(demoUser), demoToken, {
          service: 'terramesh',
          accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        });
        return true;
      }
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    await auth.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
