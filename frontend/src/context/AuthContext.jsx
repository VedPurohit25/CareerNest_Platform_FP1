import { useState } from 'react';
import axiosClient from '../api/axiosClient';
import { AuthContext } from './auth-context';

function parseJwtPayload(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(window.atob(base64));
  } catch {
    return null;
  }
}

function normalizeRole(value) {
  if (!value) return null;
  const candidate = Array.isArray(value) ? value[0] : value;
  if (!candidate || typeof candidate !== 'string') return null;
  const cleaned = candidate.replace(/^ROLE_/i, '').trim().toUpperCase();
  return cleaned || null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const accessToken = localStorage.getItem('accessToken');
    const email = localStorage.getItem('userEmail');
    const role = normalizeRole(localStorage.getItem('userRole'));
    return accessToken && email ? { email, role: role || 'JOB_SEEKER' } : null;
  });

  const login = async (email, password, selectedRoleHint = null) => {
    const { data } = await axiosClient.post('/auth/signin', { email, password });

    localStorage.setItem('accessToken', data.accessToken);
    if (data.refreshToken) {
      localStorage.setItem('refreshToken', data.refreshToken);
    }

    const decoded = parseJwtPayload(data.accessToken);
    const resolvedEmail = (
      data?.email ||
      data?.user?.email ||
      decoded?.sub ||
      email ||
      ''
    )
      .trim()
      .toLowerCase();

    const resolvedRole =
      normalizeRole(data?.role) ||
      normalizeRole(data?.user?.role) ||
      normalizeRole(decoded?.role) ||
      normalizeRole(decoded?.roles) ||
      normalizeRole(decoded?.authorities) ||
      normalizeRole(selectedRoleHint) ||
      normalizeRole(localStorage.getItem(`role_${resolvedEmail}`)) ||
      'JOB_SEEKER';

    localStorage.setItem('userEmail', resolvedEmail);
    localStorage.setItem('userRole', resolvedRole);
    if (resolvedEmail) {
      localStorage.setItem(`role_${resolvedEmail}`, resolvedRole);
    }

    setUser({ email: resolvedEmail, role: resolvedRole });
    return data;
  };

  const register = async (signupPayload) => {
    const normalizedEmail = signupPayload.email.trim().toLowerCase();
    const role = normalizeRole(signupPayload.role) || 'JOB_SEEKER';

    await axiosClient.post('/auth/signup', {
      ...signupPayload,
      email: normalizedEmail,
      role,
    });

    localStorage.setItem(`role_${normalizedEmail}`, role);
    return login(normalizedEmail, signupPayload.password, role);
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem('refreshToken');
    try {
      if (refreshToken) {
        await axiosClient.post('/auth/logout', { refreshToken });
      }
    } catch {
      // Proceed with local cleanup even if token was already expired
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('userEmail');
      localStorage.removeItem('userRole');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}