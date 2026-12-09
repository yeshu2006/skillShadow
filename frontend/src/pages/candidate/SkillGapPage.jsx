import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Sparkles, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import AppShell from '../../components/AppShell';
import SubNavTabs from '../../components/SubNavTabs';
import { SKILL_DISCOVERY_TABS } from '../../utils/navTabs';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';

export default function SkillGapPage() {
  const { profile, notify } = useAuth();
  const [report, setReport] = useState(null);
  const [aiExplanation, setAiExplanation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [explaining, setExplaining] = useState(false);
  const [error, setError] = useState('');

  const runAnalysis = async (roleOverride) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/candidates/skill-gap', {
        targetRole: roleOverride || profile?.targetRole || 'Junior MERN Stack Developer',
      });
      setReport(data.report);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to generate skill-gap analysis.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runAnalysis();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAIExplain = async () => {
    setExplaining(true);
    setError('');
    try {
      const { data } = await api.post('/ai/skill-gap-explanation', {
        targetRole: report?.targetRole,
      });
      setAiExplanation({ ...data.explanation, meta: data.aiMeta });
      notify(`AI explanation generated via ${data.aiMeta?.provider}`, 'success');
    } catch (err) {
      setError(getErrorMessage(err, 'AI explanation unavailable. Deterministic report above remains valid.'));
    } finally {
      setExplaining(false);
    }
  };

  return (
    <AppShell
      title="Skill Gap Analysis"
      subtitle="Deterministic competency comparison against target role requirements"
      actions={
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => runAnalysis()} disabled={loading}>
            <RefreshCw size={13} /> Refresh Analysis
          </button>
          <Link to="/candidate/roadmap" className="btn btn-primary btn-sm">
            View Roadmap <ArrowRight size={13} />
          </Link>
        </div>
      }
    >
      {error && <div className="alert alert-danger">{error}</div>}
      <SubNavTabs tabs={SKILL_DISCOVERY_TABS} />

      {loading && !report ? (
        <div className="card">Running deterministic competency framework comparison...</div>
      ) : (
        report && (
          <>
            <div className="grid-3">
              <div className="stat-card">
                <div className="stat-label">Target Role Readiness</div>
                <div className="stat-value">{report.readinessPercent}%</div>
                <div className="stat-hint">{report.targetRole}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Demonstrated Competencies</div>
                <div className="stat-value">{report.demonstratedSkills?.length || 0}</div>
                <div className="stat-hint">Verified by passed assessments</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Missing or Unverified</div>
                <div className="stat-value">
                  {(report.missingCompetencies?.length || 0) + (report.skillsRequiringImprovement?.length || 0)}
                </div>
                <div className="stat-hint">Claimed skills still require assessment proof</div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Competency Matrix ({report.targetRole})</div>
                  <div className="card-subtitle">
                    Resume claims never count as demonstrated competencies until verified
                  </div>
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleAIExplain} disabled={explaining}>
                  <Sparkles size={13} /> {explaining ? 'Explaining...' : 'Explain Gaps with AI'}
                </button>
              </div>

              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Competency</th>
                      <th>Required Level</th>
                      <th>Status</th>
                      <th>Verified Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(report.competencyBreakdown || []).map((row) => (
                      <tr key={row.competencyName}>
                        <td style={{ fontWeight: 600 }}>{row.competencyName}</td>
                        <td style={{ textTransform: 'capitalize' }}>{row.requiredLevel}</td>
                        <td>
                          {row.status === 'demonstrated' ? (
                            <span className="badge badge-success">
                              <CheckCircle2 size={12} /> Demonstrated
                            </span>
                          ) : row.status === 'claimed_unverified' ? (
                            <span className="badge badge-warning">Claimed Only (Unverified)</span>
                          ) : row.status === 'practiced' ? (
                            <span className="badge badge-blue">Practiced</span>
                          ) : row.status === 'needs_improvement' ? (
                            <span className="badge badge-warning">Needs Improvement</span>
                          ) : (
                            <span className="badge badge-danger">
                              <AlertCircle size={12} /> Missing
                            </span>
                          )}
                        </td>
                        <td>{row.verifiedScore !== null ? `${row.verifiedScore}/100` : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <div className="card-title" style={{ marginBottom: 10 }}>Skills Requiring Verification / Improvement</div>
                {(report.skillsRequiringImprovement || []).length === 0 ? (
                  <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>None flagged.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {report.skillsRequiringImprovement.map((item, idx) => (
                      <div key={idx} className="card-subtle">
                        <div style={{ fontWeight: 600, fontSize: 13.5 }}>{item.competencyName}</div>
                        <div style={{ fontSize: 12, color: 'var(--accent)' }}>{item.currentStatus}</div>
                        <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 4 }}>{item.gapNote}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card">
                <div className="card-title" style={{ marginBottom: 10 }}>Suggested Next Steps</div>
                <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13.5 }}>
                  {(report.suggestedNextSteps || []).map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
              </div>
            </div>

            {aiExplanation && (
              <div className="card">
                <div className="card-header">
                  <div>
                    <div className="card-title">AI Advisor Explanation</div>
                    <div className="card-subtitle">
                      Generated via {aiExplanation.meta?.provider} ({aiExplanation.meta?.model})
                    </div>
                  </div>
                </div>
                <p style={{ fontSize: 13.5, marginBottom: 12 }}>{aiExplanation.overview}</p>
                <div className="grid-2">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4 }}>Priority Gaps</div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
                      {(aiExplanation.priorityGaps || []).map((g, i) => <li key={i}>{g}</li>)}
                    </ul>
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4 }}>Actionable Advice</div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
                      {(aiExplanation.actionableAdvice || []).map((a, i) => <li key={i}>{a}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </>
        )
      )}
    </AppShell>
  );
}
