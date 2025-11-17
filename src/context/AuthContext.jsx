import React from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const AuthContext = React.createContext(null);

const readStoredAuth = () => {
  try {
    const rawUser = localStorage.getItem("auth:user");
    const token = localStorage.getItem("auth:token");
    if (!token || !rawUser) {
      return { user: null, token: null };
    }
    return { user: JSON.parse(rawUser), token };
  } catch (err) {
    console.warn("Failed to read stored auth", err);
    return { user: null, token: null };
  }
};

const writeStoredAuth = (user, token) => {
  try {
    if (user && token) {
      localStorage.setItem("auth:user", JSON.stringify(user));
      localStorage.setItem("auth:token", token);
    } else {
      localStorage.removeItem("auth:user");
      localStorage.removeItem("auth:token");
    }
  } catch (err) {
    console.warn("Failed to persist auth", err);
  }
};

export function AuthProvider({ children }) {
  const [{ user, token }, setAuth] = React.useState(() => readStoredAuth());
  const [initialised, setInitialised] = React.useState(false);

  React.useEffect(() => {
    if (!initialised) {
      setInitialised(true);
      return;
    }
    writeStoredAuth(user, token);
  }, [user, token, initialised]);

  React.useEffect(() => {
    let cancelled = false;
    const hydrateUser = async () => {
      if (!token || user) {
        return;
      }
      try {
        const res = await fetch(`${API_URL}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        if (!res.ok) {
          throw new Error("Token invalid");
        }
        const data = await res.json();
        if (!cancelled && data?.user) {
          setAuth({ user: data.user, token });
        }
      } catch (err) {
        console.warn("Failed to hydrate user", err);
        if (!cancelled) {
          setAuth({ user: null, token: null });
          writeStoredAuth(null, null);
        }
      }
    };

    hydrateUser();
    return () => {
      cancelled = true;
    };
  }, [token, user, setAuth]);

  const callAuthEndpoint = React.useCallback(async (path, payload) => {
    try {
      const res = await fetch(`${API_URL}/api/auth/${path}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json().catch(() => ({ error: "Invalid server response" }));
      if (!res.ok) {
        const message = data?.error || "Request failed";
        throw new Error(message);
      }
      if (!data?.token || !data?.user) {
        throw new Error("Unexpected response from server");
      }

      setAuth({ user: data.user, token: data.token });
      return data;
    } catch (err) {
      console.error(`Auth request to ${path} failed`, err);
      if (err instanceof Error) {
        throw err;
      }
      throw new Error("Network error. Please try again.");
    }
  }, [setAuth]);

  const login = React.useCallback((email, password) => callAuthEndpoint("login", { email, password }), [callAuthEndpoint]);
  const signup = React.useCallback((name, email, password) => callAuthEndpoint("signup", { name, email, password }), [callAuthEndpoint]);

  const logout = React.useCallback(() => {
    setAuth({ user: null, token: null });
    writeStoredAuth(null, null);
  }, []);

  const value = React.useMemo(() => ({
    user,
    token,
    login,
    signup,
    logout,
    isAuthenticated: Boolean(user && token)
  }), [user, token, login, signup, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
};
