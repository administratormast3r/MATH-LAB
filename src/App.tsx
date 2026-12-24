import { useEffect, useState } from 'react';
import { DashboardScreen } from './components/DashboardScreen';
import { LoginScreen } from './components/LoginScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  getSavedSession,
  getSavedTheme,
  saveSession,
  saveTheme,
} from './services/licenseApi';
import { fetchSiteConfigFromSpreadsheet } from './services/siteConfig';
import type { UserSession } from './types/license';

export default function App() {
  const [session, setSession] = useState<UserSession | null>(() => getSavedSession());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => getSavedTheme());

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    void fetchSiteConfigFromSpreadsheet(session?.username);
  }, [session?.username]);

  const handleLoginSuccess = (newSession: UserSession) => {
    saveSession(newSession);
    setSession(newSession);
  };

  const handleUpdateSessionMode = (mode: 'gas' | 'demo') => {
    if (!session) return;
    const updated: UserSession = { ...session, mode };
    saveSession(updated);
    setSession(updated);
  };

  const handleUpdateSessionUsername = (username: string) => {
    if (!session) return;
    const updated: UserSession = { ...session, username };
    saveSession(updated);
    setSession(updated);
  };

  const handleSwitchUser = (target: { username: string; role: UserSession['role'] }) => {
    const nextSession: UserSession = {
      username: target.username,
      role: target.role,
      mode: session?.mode || 'demo',
      loggedInAt: new Date().toISOString(),
    };
    saveSession(nextSession);
    setSession(nextSession);
  };

  const handleLogout = () => {
    saveSession(null);
    setSession(null);
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <>
      {session ? (
        <DashboardScreen
          session={session}
          onUpdateSessionMode={handleUpdateSessionMode}
          onUpdateSessionUsername={handleUpdateSessionUsername}
          onSwitchUser={handleSwitchUser}
          onLogout={handleLogout}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      ) : (
        <LoginScreen
          onLoginSuccess={handleLoginSuccess}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      )}
      <OfflineIndicator />
    </>
  );
}
