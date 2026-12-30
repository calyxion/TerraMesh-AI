import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiFetch, API_BASE, getApiKey, wsUrl } from '../services/api';

const AuthContext = globalThis.__TERRAMESH_AUTH_CONTEXT__
  || (globalThis.__TERRAMESH_AUTH_CONTEXT__ = createContext());

export const ADMIN_ACCOUNTS = [
  {
    email: 'admin@terramesh.gov.in',
    name: 'Er. Poovarasan K',
    role: 'Chief Mine Safety Controller',
    clearance: 'LEVEL 5 (SYSTEM VERIFIED)',
    station: 'Control Room Alpha — Jharia Colliery',
    department: 'Mine Safety Division (Project Standard 112)'
  },
  {
    email: 'admin@coalindia.in',
    name: 'Er. K. Someshwar',
    role: 'Chief Mine Safety Controller',
    clearance: 'LEVEL 5 (SYSTEM VERIFIED)',
    station: 'Control Room Alpha — Jharia Unit #4',
    department: 'Coal India Ltd (operator partner org)'
  },
  {
    email: 'geotech@terramesh.gov.in',
    name: 'Dr. A. Banerjee',
    role: 'Principal Geotechnical Engineer',
    clearance: 'LEVEL 4 (GEOTECH COMMAND)',
    station: 'Geotechnical Analysis Center',
    department: 'Strata Stability Division'
  },
  {
    email: 'inspector@dgms.gov.in',
    name: 'Smt. R. Nair',
    role: 'Safety Auditor',
    clearance: 'LEVEL 5 (REGULATORY AUDIT)',
    station: 'Central Inspection Bureau',
    department: 'Ministry of Coal & Mines'
  }
];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('mineguard_auth_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // ignore
      }
    }
    return null;
  });

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const token = localStorage.getItem('mineguard_auth_token');
    const savedUser = localStorage.getItem('mineguard_auth_user');
    return Boolean(token && savedUser);
  });

  useEffect(() => {
    if (user && isAuthenticated) {
      localStorage.setItem('mineguard_auth_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('mineguard_auth_user');
      localStorage.removeItem('mineguard_auth_token');
    }
  }, [user, isAuthenticated]);

  const login = async (email, password, roleOverride = null) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();

    if (!cleanEmail) {
      return { success: false, error: 'Please enter your administrator email address.' };
    }
    if (!cleanPass) {
      return { success: false, error: 'Please enter your security password.' };
    }

    const DEMO_AUTH_ENABLED = import.meta.env.VITE_ENABLE_DEMO_AUTH === 'true';
    let authData = null;
    try {
      const response = await apiFetch(`/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password: cleanPass })
      });

      if (response.ok) {
        authData = await response.json();
      } else {
        let detail = '';
        try {
          const errBody = await response.json();
          detail = errBody?.detail || '';
        } catch {
          // non-JSON error body
        }
        if (response.status >= 500) {
          return { success: false, error: detail || `Authentication server error (HTTP ${response.status}).` };
        }
        if (!DEMO_AUTH_ENABLED || !['admin', 'admin123', 'mineguard2026', 'terramesh2026'].includes(cleanPass)) {
          return { success: false, error: detail || 'Invalid Email or Password. Access denied.' };
        }
        authData = { token: 'JWT_TERRAMESH_' + Date.now(), role: roleOverride || 'VIEWER' };
      }
    } catch (e) {
      if (!DEMO_AUTH_ENABLED || !['admin', 'admin123', 'mineguard2026', 'terramesh2026'].includes(cleanPass)) {
        return { success: false, error: 'Cannot reach authentication server. Please verify the backend is running.' };
      }
      authData = { token: 'JWT_TERRAMESH_' + Date.now(), role: roleOverride || 'VIEWER' };
    }

    const matchedAccount = ADMIN_ACCOUNTS.find(
      acc => acc.email.toLowerCase() === cleanEmail
    ) || {
      email: cleanEmail,
      name: 'Authorized User',
      role: 'Staff',
      clearance: 'LEVEL 1',
      station: 'Field',
      department: 'Operations'
    };

    const newUser = {
      ...matchedAccount,
      role: roleOverride || matchedAccount.role,
      backendRole: authData?.user?.role || authData?.role || null,
      authMode: authData?.auth_mode || (DEMO_AUTH_ENABLED ? 'demo_offline' : 'unknown'),
      id: "CMSO-" + Math.floor(100 + Math.random() * 900),
      lastLogin: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST'
    };

    if (!authData?.token) {
      return { success: false, error: 'Authentication server did not return a session token.' };
    }

    setUser(newUser);
    setIsAuthenticated(true);
    localStorage.setItem('mineguard_auth_token', authData.token);
    localStorage.setItem('mineguard_auth_user', JSON.stringify(newUser));

    return { success: true, user: newUser };
  };

  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem('mineguard_auth_user');
    localStorage.removeItem('mineguard_auth_token');
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, login, logout, ADMIN_ACCOUNTS }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

