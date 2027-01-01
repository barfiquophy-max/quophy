import { useEffect, useState } from 'react';
import { fetchMeApi, getToken, setToken, type AuthUser } from './api';
import { AuthPage } from './components/AuthPage';
import { Dashboard } from './components/Dashboard';

export function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setChecking(false);
      return;
    }

    fetchMeApi()
      .then((res) => setUser(res.user))
      .catch(() => {
        setToken(null);
        setUser(null);
      })
      .finally(() => setChecking(false));
  }, []);

  function handleLogout() {
    setToken(null);
    setUser(null);
  }

  if (checking) {
    return null;
  }

  if (!user) {
    return <AuthPage onAuthenticated={setUser} />;
  }

  return <Dashboard user={user} onLogout={handleLogout} />;
}
