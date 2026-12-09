import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function PublicLayout({ children }) {
  const { isAuthenticated, user } = useAuth();
  const dashPath = user?.role === 'recruiter' ? '/recruiter/dashboard' : '/candidate/dashboard';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-page)' }}>
      <header className="public-header">
        <div className="public-header-inner">
          <Link to="/" className="brand-mark">
            <span className="brand-icon">
              <Layers size={16} />
            </span>
            <span>SkillShadow</span>
          </Link>

          <nav className="public-nav-links" aria-label="Public Navigation">
            <NavLink to="/features">Features</NavLink>
            <NavLink to="/how-it-works">How It Works</NavLink>
            <NavLink to="/verify">Verify Credential</NavLink>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isAuthenticated ? (
              <Link to={dashPath} className="btn btn-primary btn-sm">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary btn-sm">
                  Log In
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>{children}</main>

      <footer
        style={{
          borderTop: '1px solid var(--border-default)',
          background: 'var(--bg-surface)',
          padding: '24px',
          fontSize: 13,
          color: 'var(--ink-muted)',
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <span>SkillShadow — Evidence-Based Career Development & Skill Verification</span>
          <div style={{ display: 'flex', gap: 16 }}>
            <Link to="/features">Features</Link>
            <Link to="/how-it-works">How It Works</Link>
            <Link to="/verify">Verify Credential</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
