import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Code2, Clock } from 'lucide-react';
import AppShell from '../../components/AppShell';
import { api, getErrorMessage } from '../../services/api';

export default function AssignmentsPage() {
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [aRes, sRes] = await Promise.all([
          api.get('/learning/assignments'),
          api.get('/learning/submissions'),
        ]);
        setAssignments(aRes.data.assignments || []);
        setSubmissions(sRes.data.submissions || []);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load assignments.'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <AppShell
      title="Practical Assignments"
      subtitle="Demonstrate competencies with real code, automated tests, and rubric evaluations"
    >
      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <div className="card">Loading assignments...</div>
      ) : (
        <div className="grid-2">
          {assignments.map((a) => {
            const attempts = submissions.filter(
              (s) => String(s.assignmentId?._id || s.assignmentId) === String(a._id)
            );
            return (
              <div key={a._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>{a.title}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                      Competency: <strong>{a.competencyName}</strong>
                    </div>
                  </div>
                  <span className="badge badge-accent">{a.difficulty}</span>
                </div>
                <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>{a.description}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 6 }}>
                  <span style={{ fontSize: 12.5, color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={13} /> ~{a.estimatedMinutes} mins • {attempts.length} attempt(s)
                  </span>
                  <Link to={`/candidate/workspace/${a._id}`} className="btn btn-primary btn-sm">
                    <Code2 size={14} /> Open Workspace
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
