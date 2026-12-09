import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  Map as MapIcon,
  Code2,
  BarChart3,
  Briefcase,
  User,
  PlusCircle,
  ClipboardList,
  Users,
  GitCompare,
  BookmarkCheck,
  Building2,
  LogOut,
  Menu,
  X,
  Layers,
  Award,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const CANDIDATE_NAV = [
  {
    to: '/candidate/dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    match: ['/candidate/dashboard'],
  },
  {
    to: '/candidate/skill-gap',
    label: 'Skill Discovery',
    icon: Compass,
    match: ['/candidate/skill-gap', '/candidate/onboarding', '/candidate/career-goals'],
  },
  {
    to: '/candidate/roadmap',
    label: 'Learning Roadmap',
    icon: MapIcon,
    match: ['/candidate/roadmap', '/candidate/modules'],
  },
  {
    to: '/candidate/assignments',
    label: 'Challenges & Editor',
    icon: Code2,
    badgeKey: 'assignments',
    match: ['/candidate/assignments', '/candidate/workspace'],
  },
  {
    to: '/candidate/assessments',
    label: 'Evidence & Reports',
    icon: BarChart3,
    match: ['/candidate/assessments', '/candidate/portfolio', '/candidate/credentials'],
  },
  {
    to: '/candidate/jobs',
    label: 'Job Opportunities',
    icon: Briefcase,
    badgeKey: 'jobs',
    match: ['/candidate/jobs'],
  },
  {
    to: '/candidate/profile',
    label: 'Profile & Privacy',
    icon: User,
    match: ['/candidate/profile', '/candidate/settings'],
  },
];

const RECRUITER_NAV = [
  {
    to: '/recruiter/dashboard',
    label: 'Recruiter Overview',
    icon: LayoutDashboard,
    match: ['/recruiter/dashboard'],
  },
  {
    to: '/recruiter/jobs/new',
    label: 'Post Job',
    icon: PlusCircle,
    match: ['/recruiter/jobs/new'],
  },
  {
    to: '/recruiter/jobs',
    label: 'Jobs & Assessments',
    icon: ClipboardList,
    badgeKey: 'recruiterJobs',
    exactOrPrefix: ['/recruiter/jobs', '/recruiter/assessments'],
  },
  {
    to: '/recruiter/candidates',
    label: 'Candidate Directory',
    icon: Users,
    badgeKey: 'candidates',
    match: ['/recruiter/candidates'],
  },
  {
    to: '/recruiter/compare',
    label: 'Candidate Comparison',
    icon: GitCompare,
    match: ['/recruiter/compare'],
  },
  {
    to: '/recruiter/pipeline',
    label: 'Pipeline & Shortlist',
    icon: BookmarkCheck,
    badgeKey: 'applications',
    match: ['/recruiter/pipeline'],
  },
  {
    to: '/recruiter/company',
    label: 'Company & Settings',
    icon: Building2,
    match: ['/recruiter/company', '/recruiter/settings'],
  },
];

export default function AppShell({ title, subtitle, actions, children }) {
  const { user, profile, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [counts, setCounts] = useState({});

  const isRecruiter = user?.role === 'recruiter';
  const navItems = isRecruiter ? RECRUITER_NAV : CANDIDATE_NAV;

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (isRecruiter) {
          const { data } = await api.get('/recruiters/dashboard');
          if (active && data?.stats) {
            setCounts({
              recruiterJobs: data.stats.totalJobs,
              candidates: data.stats.visibleCandidatesCount,
              applications: data.stats.totalApplications,
            });
          }
        } else {
          const [asgRes, jobRes] = await Promise.all([
            api.get('/learning/assignments'),
            api.get('/candidates/jobs'),
          ]);
          if (active) {
            setCounts({
              assignments: asgRes.data?.assignments?.length || 0,
              jobs: jobRes.data?.jobs?.length || 0,
            });
          }
        }
      } catch {
        // Non-blocking badge fetch
      }
    })();
    return () => {
      active = false;
    };
  }, [isRecruiter, user?.id]);

  const initials = (user?.name || 'SS')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const isNavItemActive = (item) => {
    const p = location.pathname;
    if (item.exactOrPrefix) {
      if (p === '/recruiter/jobs/new') return false;
      return item.exactOrPrefix.some((prefix) => p === prefix || p.startsWith(`${prefix}/`));
    }
    return (item.match || [item.to]).some((prefix) => p === prefix || p.startsWith(`${prefix}/`));
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <Link to="/" className="brand-mark">
            <span className="brand-icon">
              <Layers size={16} />
            </span>
            <span>SkillShadow</span>
          </Link>
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Workspace Navigation">
          <div>
            <div className="nav-section-label">
              {isRecruiter ? 'Recruiter Workspace' : 'Candidate Workspace'}
            </div>
            <div className="nav-list">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isNavItemActive(item);
                const badgeVal = item.badgeKey ? counts[item.badgeKey] : undefined;

                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`nav-item ${active ? 'active' : ''}`}
                    onClick={() => setMobileOpen(false)}
                  >
                    <span className="nav-item-main">
                      <Icon size={16} />
                      <span>{item.label}</span>
                    </span>
                    {badgeVal !== undefined && <span className="nav-badge">{badgeVal}</span>}
                  </Link>
                );
              })}
            </div>
          </div>

          <div>
            <div className="nav-section-label">Verification</div>
            <div className="nav-list">
              <Link to="/verify" className="nav-item" onClick={() => setMobileOpen(false)}>
                <span className="nav-item-main">
                  <Award size={16} />
                  <span>Public Credential Lookup</span>
                </span>
              </Link>
            </div>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
              <span className="avatar" style={{ width: 32, height: 32, fontSize: 11.5 }}>
                {initials}
              </span>
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {user?.name}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: 'var(--ink-muted)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {isRecruiter ? profile?.companyName || 'Recruiter' : profile?.targetRole || 'Candidate'}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <div>
              <div className="topbar-title">{title}</div>
              {subtitle && <div className="topbar-subtitle">{subtitle}</div>}
            </div>
          </div>

          <div className="topbar-actions">
            <span className="badge badge-accent">
              {isRecruiter ? 'Recruiter' : 'Candidate'}
            </span>
            {actions}
          </div>
        </header>

        <main className="page-container">{children}</main>
      </div>
    </div>
  );
}
