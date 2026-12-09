import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppShell from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';

const STATUSES = [
  'applied',
  'assessment_invited',
  'assessment_completed',
  'shortlisted',
  'interview_scheduled',
  'selected',
  'rejected',
  'withdrawn',
];

export default function ApplicationPipelinePage() {
  const { notify } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadApps = async () => {
    try {
      const { data } = await api.get('/recruiters/applications');
      setApplications(data.applications || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApps();
  }, []);

  const handleStatusChange = async (appId, status) => {
    try {
      await api.put(`/recruiters/applications/${appId}/status`, {
        status,
        note: `Pipeline stage updated to ${status}`,
      });
      notify(`Updated status to ${status.replace('_', ' ')}`, 'success');
      loadApps();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <AppShell
      title="Application Pipeline"
      subtitle="Track candidate stages from application and assessment invitation through final selection"
    >
      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <div className="card">Loading pipeline...</div>
      ) : applications.length === 0 ? (
        <div className="card">
          No applications or invitations yet. Invite authorized candidates from the{' '}
          <Link to="/recruiter/candidates" style={{ color: 'var(--accent)', fontWeight: 600 }}>
            Candidate Directory
          </Link>.
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Job</th>
                  <th>Assessment Result</th>
                  <th>Pipeline Status</th>
                  <th>History</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app._id}>
                    <td>
                      <Link
                        to={`/recruiter/candidates/${app.candidateId?._id || app.candidateId}`}
                        style={{ fontWeight: 600, color: 'var(--accent)' }}
                      >
                        {app.candidateId?.name || 'Candidate'}
                      </Link>
                    </td>
                    <td>{app.jobId?.title}</td>
                    <td>
                      {app.latestAssessmentResultId
                        ? `${app.latestAssessmentResultId.totalScore}/100 (${app.latestAssessmentResultId.passed ? 'Passed' : 'Needs Review'})`
                        : 'Pending'}
                    </td>
                    <td>
                      <select
                        className="select"
                        style={{ width: 190, padding: '5px 8px' }}
                        value={app.status}
                        onChange={(e) => handleStatusChange(app._id, e.target.value)}
                      >
                        {STATUSES.map((st) => (
                          <option key={st} value={st}>{st.replace('_', ' ')}</option>
                        ))}
                      </select>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                      {app.activityHistory?.length || 0} log entry(s)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppShell>
  );
}
