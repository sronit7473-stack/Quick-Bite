import { createContext, useContext, useState, useEffect } from "react";
import api from "../service/api.js";
import toast from "react-hot-toast";

const AuthContext = createContext();
const TOKEN_KEY = "quickbite_token";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On first load, check whether a saved token is still valid
  useEffect(() => {
    const checkAuth = async () => {
      if (!localStorage.getItem(TOKEN_KEY)) {
        setLoading(false);
        return;
      }
      try {
        const res = await api.get("/auth/me");
        setUser(res.data.user);
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  const register = async (formData) => {
    const res = await api.post("/auth/register", formData);
    localStorage.setItem(TOKEN_KEY, res.data.token);
    setUser(res.data.user);
    toast.success("Account created successfully!");
    return res.data.user;
  };

  const login = async (formData) => {
  const res = await api.post("/auth/login", formData);

  // Save the new account token
  localStorage.setItem(TOKEN_KEY, res.data.token);

  // Update the logged-in user immediately
  setUser(res.data.user);

  toast.success(`Welcome back, ${res.data.user.name}!`);

  return res.data.user;
};

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // even if the request fails, still log out locally
    }
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    toast.success("Logged out");
  };

  const updateUser = (updated) => setUser(updated);

  return (
    <AuthContext.Provider value={{ user, loading, register, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
