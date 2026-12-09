import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import AppShell from '../../components/AppShell';
import SubNavTabs from '../../components/SubNavTabs';
import { EVIDENCE_TABS } from '../../utils/navTabs';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';

export default function AssessmentResultsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [history, setHistory] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    (async () => {
      try {
        const histRes = await api.get(`/assessments/history/${user.id}`);
        if (!active) return;
        const list = histRes.data.assessments || [];
        setHistory(list);
        const targetId = id || list[0]?._id;
        if (targetId) {
          const detRes = await api.get(`/assessments/${targetId}`);
          if (active) setSelected(detRes.data.assessment);
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Failed to load assessment results.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, user?.id]);

  return (
    <AppShell
      title="Assessment Results & Feedback"
      subtitle="Transparent breakdown of automated test results and deterministic rubric scoring"
    >
      <SubNavTabs tabs={EVIDENCE_TABS} />
      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <div className="card">Loading assessment history...</div>
      ) : history.length === 0 ? (
        <div className="card">
          <p style={{ marginBottom: 12 }}>You have not completed any assessed submissions yet.</p>
          <Link to="/candidate/assignments" className="btn btn-primary btn-sm">
            Start an Assignment
          </Link>
        </div>
      ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="card-title">Immutable Submission History ({history.length})</div>
            {history.map((item) => (
              <Link
                key={item._id}
                to={`/candidate/assessments/${item._id}`}
                className="card-subtle"
                style={{
                  borderColor: selected?._id === item._id ? 'var(--accent)' : 'var(--border-default)',
                  background: selected?._id === item._id ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{item.assignmentId?.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    Attempt #{item.submissionId?.attemptNumber || 1} • {new Date(item.evaluatedAt).toLocaleString()}
                  </div>
                </div>
                <span className={`badge ${item.passed ? 'badge-success' : 'badge-danger'}`}>
                  {item.totalScore}/{item.maxScore}
                </span>
              </Link>
            ))}
          </div>

          {selected && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="card">
                <div className="card-header">
                  <div>
                    <div className="card-title">{selected.assignmentId?.title}</div>
                    <div className="card-subtitle">
                      Evaluation Method: {selected.evaluationMethod}
                    </div>
                  </div>
                  <span className={`badge ${selected.passed ? 'badge-success' : 'badge-danger'}`}>
                    {selected.passed ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                    {selected.totalScore}/{selected.maxScore} ({selected.passed ? 'Passed' : 'Retry Recommended'})
                  </span>
                </div>

                <div className="card-subtle" style={{ marginBottom: 10, fontSize: 13 }}>
                  <strong>1. Automatically Verified Results:</strong> {selected.automaticallyVerifiedSummary}
                </div>
                <div className="card-subtle" style={{ marginBottom: 14, fontSize: 13 }}>
                  <strong>2. Rubric-Based Evaluation:</strong> {selected.rubricEvaluationSummary}
                </div>

                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Criterion</th>
                        <th>Basis</th>
                        <th>Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(selected.rubricBreakdown || []).map((r) => (
                        <tr key={r.key}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{r.criterion}</div>
                            <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{r.explanation}</div>
                          </td>
                          <td><span className="badge">{r.basis}</span></td>
                          <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{r.score}/{r.maxScore}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                  <Link to={`/candidate/workspace/${selected.assignmentId?._id}`} className="btn btn-primary btn-sm">
                    <RotateCcw size={13} /> Retry / Improve Submission
                  </Link>
                </div>
              </div>

              {selected.humanReviewNotes && (
                <div className="card">
                  <div className="card-title">Human-Reviewed Feedback</div>
                  <p style={{ fontSize: 13.5, marginTop: 6 }}>{selected.humanReviewNotes}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
