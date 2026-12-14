import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export const AUTH_STORAGE_KEY = 'plinth_key_demo_user_v1';

const DEMO_MEMBER = {
  name: 'Maya Lin',
  email: 'maya.lin@example.com',
  initials: 'ML',
  isDemo: true,
};

function nameFromEmail(email) {
  const local = String(email || '').split('@')[0] || 'Guest';
  const words = local
    .replace(/[._-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'Studio Member';
  return words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function initialsFromName(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'PK';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function loadStoredUser() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.email !== 'string' || typeof parsed.name !== 'string') {
      return null;
    }
    return {
      name: parsed.name,
      email: parsed.email,
      initials: initialsFromName(parsed.name),
      isDemo: Boolean(parsed.isDemo),
    };
  } catch {
    return null;
  }
}

const fallbackAuth = {
  user: null,
  signIn: () => {},
  signInDemo: () => {},
  signOut: () => {},
};

const AuthContext = createContext(fallbackAuth);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadStoredUser);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors in restricted browser environments
    }
  }, [user]);

  const value = useMemo(
    () => ({
      user,
      signIn: ({ name, email }) => {
        const cleanEmail = String(email || '').trim().toLowerCase();
        const cleanName = String(name || '').trim() || nameFromEmail(cleanEmail);
        const nextUser = {
          name: cleanName,
          email: cleanEmail,
          initials: initialsFromName(cleanName),
          isDemo: false,
        };
        setUser(nextUser);
        return nextUser;
      },
      signInDemo: () => {
        setUser(DEMO_MEMBER);
        return DEMO_MEMBER;
      },
      signOut: () => setUser(null),
    }),
    [user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
