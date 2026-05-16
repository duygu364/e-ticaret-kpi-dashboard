import { createContext, useContext, useState, useCallback } from 'react';

const AuthContext = createContext(null);

// Admin ve viewer için statik izinler — backend ile tutarlı
const ADMIN_PAGES = ['dashboard','channels','campaigns','products','traffic','funnel','cohort','import','segments','views','export','logs','settings','user_management'];
const VIEWER_ANALYTICS = ['dashboard','channels','campaigns','products','traffic','funnel','cohort'];

function buildAdminPermissions() {
  const p = {};
  for (const page of ADMIN_PAGES) p[page] = { can_view: true, can_create: true, can_delete: true, can_export: true };
  return p;
}

function buildViewerPermissions() {
  const p = {};
  for (const page of VIEWER_ANALYTICS) p[page] = { can_view: true, can_create: false, can_delete: false, can_export: false };
  return p;
}

function resolvePermissions(role, serverPermissions) {
  if (role === 'admin') return buildAdminPermissions();
  if (role === 'viewer') return buildViewerPermissions();
  return serverPermissions || {};
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
  });

  const [permissions, setPermissions] = useState(() => {
    try {
      const u = JSON.parse(localStorage.getItem('user'));
      const p = JSON.parse(localStorage.getItem('permissions'));
      if (!u) return {};
      return resolvePermissions(u.role, p);
    } catch { return {}; }
  });

  const login = useCallback((token, userData, serverPermissions) => {
    const resolved = resolvePermissions(userData.role, serverPermissions);
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('permissions', JSON.stringify(resolved));
    setUser(userData);
    setPermissions(resolved);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('permissions');
    setUser(null);
    setPermissions({});
  }, []);

  // can('import', 'create') → boolean
  const can = useCallback((page, action = 'view') => {
    if (user?.role === 'admin') return true;
    const pagePerm = permissions[page];
    if (!pagePerm) return false;
    return !!pagePerm[`can_${action}`];
  }, [user, permissions]);

  const updateUser = useCallback((userData) => {
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  }, []);

  return (
    <AuthContext.Provider value={{ user, permissions, login, logout, updateUser, isAuthenticated: !!user, can }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
