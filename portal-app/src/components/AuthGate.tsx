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
    <div className="zeb-auth-screen">
      <div className="zeb-auth-card">
        <div style={{ marginBottom: 18 }}>
          <ZebLogo height={30} />
        </div>
        <h1 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 700, color: '#0B1B34' }}>
          Sign in to your portal
        </h1>
        <p style={{ margin: '0 0 20px', fontSize: 13.5, color: 'rgba(11, 27, 52, 0.72)' }}>
          Audit your vendor rules, review Schedule C summaries, and chat with your tax-prep assistant.
        </p>

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%', marginBottom: 16 }}
          onClick={startGoogleOAuth}
        >
          Continue with Google
        </button>

        <div
          style={{
            textAlign: 'center',
            fontSize: 12,
            color: 'rgba(11, 27, 52, 0.54)',
            margin: '12px 0 16px',
          }}
        >
          or sign in with email
        </div>

        <form onSubmit={handleSubmit}>
          <div className="zeb-auth-field">
            <label htmlFor="zeb-email">Email</label>
            <input
              id="zeb-email"
              className="zeb-input"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
            />
          </div>
          <div className="zeb-auth-field">
            <label htmlFor="zeb-password">Password</label>
            <input
              id="zeb-password"
              className="zeb-input"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <div className="zeb-notice zeb-notice-navy" style={{ marginBottom: 14, padding: '10px 12px' }}>
              <span style={{ fontSize: 13 }}>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-navy"
            style={{ width: '100%' }}
            disabled={submitting}
          >
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
};
