import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Award, CheckCircle2, Send, Sparkles } from 'lucide-react';
import AppShell from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';

export default function CandidateEvidencePage() {
  const { id } = useParams();
  const { notify } = useAuth();
  const [data, setData] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [aiQuestions, setAiQuestions] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [candRes, jobsRes] = await Promise.all([
          api.get(`/recruiters/candidates/${id}`),
          api.get('/recruiters/jobs'),
        ]);
        setData(candRes.data);
        const jList = jobsRes.data.jobs || [];
        setJobs(jList);
        if (jList.length) setSelectedJobId(jList[0]._id);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load candidate evidence profile.'));
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const handleAIQuestions = async () => {
    setAiLoading(true);
    setError('');
    try {
      const res = await api.post('/ai/interview-questions', {
        candidateId: id,
        jobId: selectedJobId || undefined,
      });
      setAiQuestions(res.data.questions || []);
      notify('Evidence-linked interview questions generated', 'success');
    } catch (err) {
      setError(getErrorMessage(err, 'AI interview question generation unavailable.'));
    } finally {
      setAiLoading(false);
    }
  };

  const handleInvite = async () => {
    if (!selectedJobId) return;
    try {
      await api.post('/recruiters/applications/invite', {
        jobId: selectedJobId,
        candidateId: id,
        note: 'Invited after evidence review',
      });
      notify('Candidate invited to job assessment in pipeline', 'success');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const metrics = data?.metrics;
  const aspectChartData = (metrics?.aspectBreakdown || []).map((a) => ({
    aspect: a.criterion.replace(' implementation', '').replace(' and ', ' & '),
    percentage: a.percentage,
  }));

  return (
    <AppShell
      title={data?.candidate?.fullName || 'Candidate Evidence Profile'}
      subtitle={data?.candidate ? `${data.candidate.targetRole} • ${data.candidate.experienceLevel}` : ''}
      actions={
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select
            className="select"
            style={{ width: 210, padding: '6px 10px' }}
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
          >
            <option value="">General Role Context</option>
            {jobs.map((j) => <option key={j._id} value={j._id}>{j.title}</option>)}
          </select>
          {selectedJobId && (
            <button type="button" className="btn btn-primary btn-sm" onClick={handleInvite}>
              <Send size={13} /> Invite to Job
            </button>
          )}
        </div>
      }
    >
      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <div className="card">Loading authorized evidence...</div>
      ) : (
        data && (
          <>
            <div className="grid-4">
              <div className="stat-card">
                <div className="stat-label">Overall Total Score</div>
                <div className="stat-value">{metrics?.totalPercentage ?? 0}%</div>
                <div className="stat-hint">Across {data.assessments?.length || 0} assessment(s)</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Verified Skills</div>
                <div className="stat-value">{metrics?.skillBreakdown?.length || 0}</div>
                <div className="stat-hint">Measured from sandboxed code</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Strongest Aspect</div>
                <div className="stat-value">{metrics?.strongestAspect ? `${metrics.strongestAspect.percentage}%` : '—'}</div>
                <div className="stat-hint">{metrics?.strongestAspect?.criterion || 'N/A'}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Lowest Aspect</div>
                <div className="stat-value">{metrics?.weakestAspect ? `${metrics.weakestAspect.percentage}%` : '—'}</div>
                <div className="stat-hint">{metrics?.weakestAspect?.criterion || 'N/A'}</div>
              </div>
            </div>

            <div className="grid-2">
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="card-title">Skill-by-Skill Percentage Breakdown</div>
                {(metrics?.skillBreakdown || []).length === 0 ? (
                  <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>No assessed skills yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {metrics.skillBreakdown.map((sk) => (
                      <div key={sk.skillName}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                          <span style={{ fontWeight: 600 }}>
                            <CheckCircle2 size={13} color="var(--success)" style={{ verticalAlign: 'middle', marginRight: 5 }} />
                            {sk.skillName} ({sk.level})
                          </span>
                          <strong>{sk.percentage}%</strong>
                        </div>
                        <div className="progress-track">
                          <div className="progress-fill" style={{ width: `${sk.percentage}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="card-title" style={{ marginTop: 8 }}>Unverified Claims (Require Further Evaluation)</div>
                {(data.areasRequiringFurtherEvaluation || []).length === 0 ? (
                  <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>All claimed skills have been evaluated.</p>
                ) : (
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
                    {data.areasRequiringFurtherEvaluation.map((area, i) => <li key={i}>{area}</li>)}
                  </ul>
                )}
              </div>

              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="card-title">Aspect-Wise Rubric Radar (%)</div>
                <div className="card-subtitle">Normalized percentage across all 6 evaluation criteria</div>
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer>
                    <RadarChart data={aspectChartData}>
                      <PolarGrid stroke="#cbd5e1" />
                      <PolarAngleAxis dataKey="aspect" tick={{ fontSize: 10.5, fill: '#334155' }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                      <Radar
                        name={data.candidate.fullName}
                        dataKey="percentage"
                        stroke="#2563eb"
                        fill="#2563eb"
                        fillOpacity={0.22}
                      />
                      <Tooltip formatter={(val) => `${val}%`} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Assessment Evidence & Test Verification ({data.assessments?.length || 0})</div>
                  <div className="card-subtitle">Actual automated test counts and deterministic rubric totals</div>
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleAIQuestions} disabled={aiLoading}>
                  <Sparkles size={13} /> {aiLoading ? 'Generating...' : 'Suggest Follow-Up Interview Questions'}
                </button>
              </div>

              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Assignment</th>
                      <th>Skill</th>
                      <th>Total Score</th>
                      <th>Automated Test Summary</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.assessments || []).map((a) => (
                      <tr key={a._id}>
                        <td style={{ fontWeight: 600 }}>{a.assignmentId?.title}</td>
                        <td>{a.assignmentId?.competencyName}</td>
                        <td>
                          <span className={`badge ${a.passed ? 'badge-success' : 'badge-warning'}`}>
                            {a.totalScore}% ({a.passed ? 'Passed' : 'Partial'})
                          </span>
                        </td>
                        <td style={{ fontSize: 12.5 }}>{a.automaticallyVerifiedSummary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="card-title">Credentials & Projects</div>
              {(data.credentials || []).map((c) => (
                <div key={c._id} className="card-subtle" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5 }}>
                    <Award size={13} style={{ verticalAlign: 'middle' }} /> {c.credentialId}
                  </span>
                  <Link to={c.verificationUrl} className="btn btn-secondary btn-sm">Verify</Link>
                </div>
              ))}
              {(data.candidate.projects || []).map((p, i) => (
                <div key={i} className="card-subtle">
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{p.title}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>{p.description}</div>
                </div>
              ))}
            </div>

            {aiQuestions.length > 0 && (
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="card-title">Evidence-Linked Interview Questions</div>
                {aiQuestions.map((q, i) => (
                  <div key={i} className="card-subtle">
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{q.question}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--accent)', marginTop: 3 }}>
                      Competency: {q.competency} • Evidence Link: {q.evidenceLink}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 3 }}>
                      What to look for: {q.whatToLookFor}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )
      )}
    </AppShell>
  );
}
