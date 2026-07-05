import { useEffect, useState } from 'react';
import { debug, error as logError } from '../lib/logger';

interface Me {
  username?: string;
  userName?: string;
  name?: string;
  [k: string]: unknown;
}

/** Establishes a session cookie via POST /api/login so the WS handshake authenticates. */
export function AuthPanel() {
  const [me, setMe] = useState<Me | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshMe = async () => {
    try {
      const res = await fetch('/api/v1/users/me', { credentials: 'include' });
      debug('auth', `GET /api/v1/users/me → ${res.status}`);
      if (res.ok) setMe(await res.json());
      else setMe(null);
    } catch (e) {
      logError('auth', '/users/me failed', e);
      setMe(null);
    }
  };

  useEffect(() => {
    void refreshMe();
  }, []);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username, password }),
      });
      debug('auth', `POST /api/login → ${res.status}`);
      if (!res.ok) {
        setError(`Login failed (${res.status})`);
        return;
      }
      setPassword('');
      await refreshMe();
    } catch {
      setError('Network error — is the backend reachable?');
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/logout', { method: 'POST', credentials: 'include' });
    } catch {
      /* noop */
    }
    setMe(null);
  };

  const label = me?.username || me?.userName || me?.name || 'authenticated';

  if (me) {
    return (
      <div className="auth auth--in">
        <span className="dot dot--connected" />
        <span className="auth__user">{label}</span>
        <button className="btn btn--ghost" onClick={logout}>
          Log out
        </button>
      </div>
    );
  }

  return (
    <form className="auth" onSubmit={login}>
      <input
        className="input"
        placeholder="username"
        value={username}
        autoComplete="username"
        onChange={(e) => setUsername(e.target.value)}
      />
      <input
        className="input"
        type="password"
        placeholder="password"
        value={password}
        autoComplete="current-password"
        onChange={(e) => setPassword(e.target.value)}
      />
      <button className="btn" disabled={busy || !username}>
        {busy ? '…' : 'Log in'}
      </button>
      {error && <span className="auth__err">{error}</span>}
    </form>
  );
}
