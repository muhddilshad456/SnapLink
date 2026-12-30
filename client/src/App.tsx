import { useEffect, useState } from "react";

import AuthForm from "./pages/Auth";
import api from "./services/api";
import type { User } from "./types/auth.types";
import Dashboard from "./pages/Dashboard";

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const verifyUser = async () => {
      const token = localStorage.getItem("accessToken");

      if (!token) {
        setCheckingAuth(false);
        return;
      }

      try {
        const response = await api.get("/auth/profile");

        const result = response.data.data ?? response.data;

        setUser(result.user ?? result);
      } catch {
        localStorage.removeItem("accessToken");
        setUser(null);
      } finally {
        setCheckingAuth(false);
      }
    };

    verifyUser();
  }, []);

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading...
      </div>
    );
  }

  if (!user) {
    return <AuthForm onLogin={setUser} />;
  }

  const handleLogout = () => {
    localStorage.removeItem("accessToken");
    setUser(null);
  };

  return <Dashboard user={user} onLogout={handleLogout} />;
}

export default App;
