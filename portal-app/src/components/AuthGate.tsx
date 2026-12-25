import React, { useState } from 'react';
import { signInWithPassword, startGoogleOAuth } from '../lib/auth';
import type { ZebSession } from '../lib/types';
import { ZebLogo } from './ZebLogo';

interface AuthGateProps {
  onSignedIn: (session: ZebSession) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onSignedIn }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const session = await signInWithPassword(email, password);
      onSignedIn(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <ZebLogo height={30} />
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)' }}>
            Client Portal
          </span>
        </div>

        <h1 style={{ fontSize: 22, marginBottom: 6 }}>Sign in to your portal</h1>
        <p style={{ margin: '0 0 20px', fontSize: 14, color: 'var(--muted)' }}>
          Review vendor clusters, audit rules, export Schedule C summaries, and chat with your
          tax-prep assistant.
        </p>

        <button
          type="button"
          className="btn btn-blue btn-full"
          onClick={startGoogleOAuth}
        >
          Continue with Google
        </button>

        <div className="divider">or sign in with email</div>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="zeb-email">Email</label>
            <input
              id="zeb-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
            />
          </div>

          <div className="field">
            <label htmlFor="zeb-password">Password</label>
            <input
              id="zeb-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <div className="alert alert-err" role="alert">
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-navy btn-full"
            disabled={submitting}
          >
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
};
