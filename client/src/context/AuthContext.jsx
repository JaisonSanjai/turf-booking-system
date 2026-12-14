import React, { createContext, useContext, useState, useCallback } from 'react';

const AuthContext = createContext(null);

const USER_TOKEN_KEY = 'tbs_user_token';
const USER_DATA_KEY = 'tbs_user_data';
const ADMIN_TOKEN_KEY = 'tbs_admin_token';
const ADMIN_DATA_KEY = 'tbs_admin_data';

function readStoredJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readStoredJson(USER_DATA_KEY));
  const [userToken, setUserToken] = useState(() => localStorage.getItem(USER_TOKEN_KEY));
  const [admin, setAdmin] = useState(() => readStoredJson(ADMIN_DATA_KEY));
  const [adminToken, setAdminToken] = useState(() => localStorage.getItem(ADMIN_TOKEN_KEY));
  const [flash, setFlash] = useState(null);

  const showFlash = useCallback((type, message) => {
    setFlash({ type, message, id: Date.now() });
  }, []);

  const clearFlash = useCallback(() => setFlash(null), []);

  const loginUser = useCallback((token, userData) => {
    localStorage.setItem(USER_TOKEN_KEY, token);
    localStorage.setItem(USER_DATA_KEY, JSON.stringify(userData));
    setUserToken(token);
    setUser(userData);
  }, []);

  const updateUser = useCallback((userData) => {
    localStorage.setItem(USER_DATA_KEY, JSON.stringify(userData));
    setUser(userData);
  }, []);

  const logoutUser = useCallback(() => {
    localStorage.removeItem(USER_TOKEN_KEY);
    localStorage.removeItem(USER_DATA_KEY);
    setUserToken(null);
    setUser(null);
  }, []);

  const loginAdmin = useCallback((token, adminData) => {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
    localStorage.setItem(ADMIN_DATA_KEY, JSON.stringify(adminData));
    setAdminToken(token);
    setAdmin(adminData);
  }, []);

  const logoutAdmin = useCallback(() => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem(ADMIN_DATA_KEY);
    setAdminToken(null);
    setAdmin(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        userToken,
        isUserLoggedIn: Boolean(userToken && user),
        loginUser,
        updateUser,
        logoutUser,
        admin,
        adminToken,
        isAdminLoggedIn: Boolean(adminToken && admin),
        loginAdmin,
        logoutAdmin,
        flash,
        showFlash,
        clearFlash,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
