import React, { useEffect, useState } from 'react';
import { X, Shield, AlertCircle, Loader2 } from 'lucide-react';
import { apiRequest, setStoredToken, type AuthUser, type TokenResponse } from '../lib/api';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'login' | 'signup';
  onClose: () => void;
  onAuthSuccess: (user: AuthUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode,
  onClose,
  onAuthSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [roleTab, setRoleTab] = useState<'user' | 'admin'>('user');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'signup' && fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = mode === 'signup' ? '/api/auth/register' : '/api/auth/login';
      const body =
        mode === 'signup'
          ? { full_name: fullName.trim(), email: email.trim(), password }
          : { email: email.trim(), password };

      const res = await apiRequest<TokenResponse>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });

      if (mode === 'login' && roleTab === 'admin' && res.user.role !== 'admin') {
        setError('This account does not have administrator privileges.');
        return;
      }

      setStoredToken(res.access_token);
      onAuthSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 id="auth-modal-title">
              {mode === 'login'
                ? 'Sign in to SetHealth AI'
                : 'Create your SetHealth AI account'}
            </h3>
            <p>Secured with bcrypt password hashing &amp; JWT role-based access</p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close authentication modal"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div className="tabs-bar" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={`tab-btn ${mode === 'signup' ? 'active' : ''}`}
              onClick={() => {
                setMode('signup');
                setRoleTab('user');
                setError('');
              }}
            >
              Sign Up
            </button>
          </div>

          {mode === 'login' && (
            <div className="form-group">
              <span className="form-label">Portal</span>
              <div className="tabs-bar" style={{ marginBottom: 0 }}>
                <button
                  type="button"
                  className={`tab-btn ${roleTab === 'user' ? 'active' : ''}`}
                  onClick={() => {
                    setRoleTab('user');
                    setError('');
                  }}
                >
                  User Account
                </button>
                <button
                  type="button"
                  className={`tab-btn ${roleTab === 'admin' ? 'active' : ''}`}
                  onClick={() => {
                    setRoleTab('admin');
                    setError('');
                  }}
                >
                  Admin Account
                </button>
              </div>
              {roleTab === 'admin' && (
                <span
                  className="form-hint"
                  style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 6 }}
                >
                  <Shield size={13} aria-hidden="true" />
                  Server-side RBAC enforced. Local dev seeded admin:{' '}
                  <code>admin@sethealth.org</code> / <code>Admin@SetHealth2026</code>
                </span>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {mode === 'signup' && (
              <div className="form-group">
                <label htmlFor="auth-fullname" className="form-label">
                  Full Name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  className="form-input"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="auth-email" className="form-label">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                className="form-input"
                placeholder={roleTab === 'admin' ? 'admin@sethealth.org' : 'you@example.com'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label htmlFor="auth-password" className="form-label">
                Password
                <span className="form-unit">Min. 8 characters</span>
              </label>
              <input
                id="auth-password"
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              />
            </div>

            {error && (
              <div className="alert-box alert-danger" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              id="auth-submit-btn"
              type="submit"
              className="btn btn-primary btn-block"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                  Signing in...
                </>
              ) : mode === 'login' ? (
                `Sign In as ${roleTab === 'admin' ? 'Admin' : 'User'}`
              ) : (
                'Create Free Account'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
