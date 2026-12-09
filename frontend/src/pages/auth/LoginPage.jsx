import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, User, Briefcase } from 'lucide-react';
import PublicLayout from '../../components/PublicLayout';
import { useAuth } from '../../context/AuthContext';

const SEEDED_DEMO_ACCOUNTS = [
  {
    role: 'candidate',
    label: 'Demo Candidate',
    name: 'Alex Morgan',
    email: 'candidate.demo@skillshadow.app',
    password: 'DemoPass123!',
    note: 'Includes verified JS evidence, roadmap & SS-CRED-DEMO2026',
    icon: User,
  },
  {
    role: 'recruiter',
    label: 'Demo Recruiter',
    name: 'Elena Vance (TechNova Labs)',
    email: 'recruiter.demo@skillshadow.app',
    password: 'DemoPass123!',
    note: 'Includes published MERN job, pipeline & candidate directory',
    icon: Briefcase,
  },
];

export default function LoginPage() {
  const { login, getErrorMessage } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const performLogin = async (loginEmail, loginPassword) => {
    setError('');
    setSubmitting(true);
    try {
      const data = await login({ email: loginEmail, password: loginPassword });
      const fallbackPath = data.user.role === 'recruiter' ? '/recruiter/dashboard' : '/candidate/dashboard';
      navigate(location.state?.from || fallbackPath, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const handleQuickDemoLogin = async (account) => {
    setEmail(account.email);
    setPassword(account.password);
    await performLogin(account.email, account.password);
  };

  return (
    <PublicLayout>
      <section className="public-container" style={{ maxWidth: 520 }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800 }}>Sign in to SkillShadow</h1>
            <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginTop: 4 }}>
              Access your candidate learning workspace or recruiter evaluation console.
            </p>
          </div>

          {error && <div className="alert alert-danger">{error}</div>}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                className="input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                className="input"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <LogIn size={15} /> {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div
            style={{
              borderTop: '1px solid var(--border-default)',
              paddingTop: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink-primary)' }}>
                Easy Demo Sign-In (Seeded Accounts)
              </span>
              <span className="badge badge-accent">Real JWT Auth</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {SEEDED_DEMO_ACCOUNTS.map((acct) => {
                const Icon = acct.icon;
                return (
                  <div
                    key={acct.role}
                    className="card-subtle"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Icon size={14} color="var(--accent)" /> {acct.label}: {acct.name}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}>
                        {acct.email} / {acct.password}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 2 }}>{acct.note}</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={submitting}
                      onClick={() => handleQuickDemoLogin(acct)}
                    >
                      Sign in as {acct.role === 'candidate' ? 'Candidate' : 'Recruiter'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <p style={{ fontSize: 13, color: 'var(--ink-muted)', textAlign: 'center' }}>
            New to SkillShadow?{' '}
            <Link to="/register" style={{ color: 'var(--accent)', fontWeight: 600 }}>
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </PublicLayout>
  );
}
