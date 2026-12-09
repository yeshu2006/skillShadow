import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Users, Briefcase, ClipboardList } from 'lucide-react';
import AppShell from '../../components/AppShell';
import { api, getErrorMessage } from '../../services/api';

export default function RecruiterDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/recruiters/dashboard');
        setData(res.data);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load recruiter dashboard.'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const stats = data?.stats || {};

  return (
    <AppShell
      title={`Recruiter Overview — ${data?.profile?.companyName || 'Company'}`}
      subtitle="Evaluate candidates using verified coding evidence, test results, and transparent rubrics"
      actions={
        <Link to="/recruiter/jobs/new" className="btn btn-primary btn-sm">
          <PlusCircle size={14} /> Create Job
        </Link>
      }
    >
      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <div className="card">Loading recruiter workspace...</div>
      ) : (
        <>
          <div className="grid-4">
            <div className="stat-card">
              <div className="stat-label">Published Jobs</div>
              <div className="stat-value">{stats.publishedJobs ?? 0}</div>
              <div className="stat-hint">{stats.totalJobs ?? 0} total jobs created</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Custom Assessments</div>
              <div className="stat-value">{stats.customAssessments ?? 0}</div>
              <div className="stat-hint">Practical role evaluations</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Authorized Candidates</div>
              <div className="stat-value">{stats.visibleCandidatesCount ?? 0}</div>
              <div className="stat-hint">Opted into recruiter visibility</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Active Pipeline</div>
              <div className="stat-value">{stats.totalApplications ?? 0}</div>
              <div className="stat-hint">{stats.shortlistedCount ?? 0} shortlisted / interview</div>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Your Jobs</div>
                  <div className="card-subtitle">Manage published roles and competency requirements</div>
                </div>
                <Link to="/recruiter/jobs" className="btn btn-secondary btn-sm">
                  <Briefcase size={13} /> All Jobs
                </Link>
              </div>
              {(data?.jobs || []).length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>No jobs created yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {data.jobs.slice(0, 5).map((j) => (
                    <div key={j._id} className="card-subtle" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13.5 }}>{j.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{j.location} • {j.experienceLevel}</div>
                      </div>
                      <span className={`badge ${j.status === 'published' ? 'badge-success' : ''}`}>{j.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Quick Actions</div>
                  <div className="card-subtitle">Evidence-based hiring tools</div>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <Link to="/recruiter/candidates" className="btn btn-secondary" style={{ justifyContent: 'flex-start' }}>
                  <Users size={15} /> Discover Authorized Candidates
                </Link>
                <Link to="/recruiter/assessments" className="btn btn-secondary" style={{ justifyContent: 'flex-start' }}>
                  <ClipboardList size={15} /> Build Practical Assessment
                </Link>
                <Link to="/recruiter/pipeline" className="btn btn-secondary" style={{ justifyContent: 'flex-start' }}>
                  <Briefcase size={15} /> Review Application Pipeline
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
