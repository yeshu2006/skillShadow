import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, PlusCircle, Trash2 } from 'lucide-react';
import AppShell from '../../components/AppShell';
import SubNavTabs from '../../components/SubNavTabs';
import { RECRUITER_WORK_TABS } from '../../utils/navTabs';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';

export default function RecruiterJobsPage() {
  const { notify } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadJobs = async () => {
    try {
      const { data } = await api.get('/recruiters/jobs');
      setJobs(data.jobs || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handleDelete = async (id) => {
    try {
      await api.delete(`/recruiters/jobs/${id}`);
      notify('Job deleted');
      loadJobs();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <AppShell
      title="Manage Jobs"
      subtitle="Create, edit, publish, or archive role postings with required competencies"
      actions={
        <Link to="/recruiter/jobs/new" className="btn btn-primary btn-sm">
          <PlusCircle size={14} /> New Job
        </Link>
      }
    >
      <SubNavTabs tabs={RECRUITER_WORK_TABS} />
      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <div className="card">Loading jobs...</div>
      ) : jobs.length === 0 ? (
        <div className="card">
          <p style={{ marginBottom: 10 }}>No jobs created yet.</p>
          <Link to="/recruiter/jobs/new" className="btn btn-primary btn-sm">Create Your First Job</Link>
        </div>
      ) : (
        <div className="grid-2">
          {jobs.map((job) => (
            <div key={job._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{job.title}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                    {job.location} • {job.employmentType} • {job.experienceLevel}
                  </div>
                </div>
                <span className={`badge ${job.status === 'published' ? 'badge-success' : job.status === 'archived' ? 'badge-warning' : ''}`}>
                  {job.status}
                </span>
              </div>
              <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>{job.description}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {(job.requiredCompetencies || []).map((c) => (
                  <span key={c.name} className="badge badge-accent">{c.name} ({c.requiredLevel})</span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                <Link to={`/recruiter/jobs/${job._id}/edit`} className="btn btn-secondary btn-sm">
                  <Edit3 size={13} /> Edit
                </Link>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(job._id)}>
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
