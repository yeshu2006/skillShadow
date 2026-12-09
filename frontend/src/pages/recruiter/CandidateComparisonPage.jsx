import React, { useEffect, useState } from 'react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { GitCompare, AlertTriangle, CheckCircle2 } from 'lucide-react';
import AppShell from '../../components/AppShell';
import { api, getErrorMessage } from '../../services/api';

const SERIES_COLORS = ['#2563eb', '#059669', '#0ea5e9'];

export default function CandidateComparisonPage() {
  const [candidates, setCandidates] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [jobId, setJobId] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [cRes, jRes] = await Promise.all([
          api.get('/recruiters/candidates'),
          api.get('/recruiters/jobs'),
        ]);
        const cList = cRes.data.candidates || [];
        const jList = jRes.data.jobs || [];
        setCandidates(cList);
        setJobs(jList);
        if (cList.length >= 2) {
          const initialIds = cList.slice(0, Math.min(3, cList.length)).map((c) => c.candidateId);
          setSelectedIds(initialIds);
          const initialJobId = jList[0]?._id || '';
          setJobId(initialJobId);
          const cmpRes = await api.post('/recruiters/compare', {
            candidateIds: initialIds,
            jobId: initialJobId || undefined,
          });
          setResult(cmpRes.data);
        } else if (jList.length > 0) {
          setJobId(jList[0]._id);
        }
      } catch (err) {
        setError(getErrorMessage(err));
      }
    })();
  }, []);

  const toggleCandidate = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const handleCompare = async () => {
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/recruiters/compare', {
        candidateIds: selectedIds,
        jobId: jobId || undefined,
      });
      setResult(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Comparison failed.'));
    } finally {
      setLoading(false);
    }
  };

  const aspectRows = result?.comparison?.[0]?.aspectBreakdown || [];
  const aspectRadarData = aspectRows.map((asp) => {
    const row = {
      aspect: asp.criterion
        .replace(' implementation', '')
        .replace('Validation and error handling', 'Validation & Errors')
        .replace('Technical understanding', 'Tech Understanding'),
    };
    for (const cand of result.comparison) {
      const found = cand.aspectBreakdown.find((a) => a.key === asp.key);
      row[cand.fullName] = found?.percentage ?? 0;
    }
    return row;
  });

  const allSkills = result
    ? [...new Set(result.comparison.flatMap((c) => (c.skillBreakdown || []).map((s) => s.skillName)))]
    : [];

  const skillRadarData = allSkills.map((sk) => {
    const row = { skill: sk.replace(' fundamentals', '').replace(' development', '').replace(' and authorization', '') };
    for (const cand of result?.comparison || []) {
      const found = (cand.skillBreakdown || []).find((s) => s.skillName === sk);
      row[cand.fullName] = found ? found.percentage : 0;
    }
    return row;
  });

  return (
    <AppShell
      title="Candidate Comparison"
      subtitle="Compare 2–3 authorized candidates with aspect-wise rubric and person-wise skill radar charts"
    >
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 10 }}>
          <div className="form-group" style={{ width: 300 }}>
            <label className="form-label">Target Job Role</label>
            <select className="select" value={jobId} onChange={(e) => setJobId(e.target.value)}>
              <option value="">General Competency Comparison</option>
              {jobs.map((j) => <option key={j._id} value={j._id}>{j.title}</option>)}
            </select>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={selectedIds.length < 2 || loading}
            onClick={handleCompare}
          >
            <GitCompare size={15} /> {loading ? 'Comparing...' : `Compare Selected (${selectedIds.length}/3)`}
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {candidates.map((c) => {
            const active = selectedIds.includes(c.candidateId);
            return (
              <button
                key={c.candidateId}
                type="button"
                className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => toggleCandidate(c.candidateId)}
              >
                {c.fullName} ({c.totalPercentage ?? c.averageAssessmentScore}%)
              </button>
            );
          })}
        </div>
      </div>

      {result && (
        <>
          <div className={`alert ${result.comparable ? 'alert-success' : 'alert-warning'}`}>
            {result.comparable ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
            <span>{result.comparabilityNote}</span>
          </div>

          <div className="grid-3">
            {result.comparison.map((c) => (
              <div key={c.candidateId} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>{c.fullName}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>{c.targetRole}</div>
                  </div>
                  <span className="badge badge-accent" style={{ fontSize: 13 }}>{c.totalPercentage}% Total</span>
                </div>

                <div style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div><strong>Job Competency Match:</strong> {c.jobMatchPercentage}% ({c.requiredCompetencyCoverage})</div>
                  <div><strong>Strongest Aspect:</strong> {c.strongestAspect ? `${c.strongestAspect.criterion} (${c.strongestAspect.percentage}%)` : '—'}</div>
                  <div><strong>Lowest Aspect:</strong> {c.weakestAspect ? `${c.weakestAspect.criterion} (${c.weakestAspect.percentage}%)` : '—'}</div>
                  <div><strong>Projects:</strong> {c.projectsCount} • <strong>Credentials:</strong> {c.credentialsCount}</div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                  {(c.skillBreakdown || []).map((s) => (
                    <div key={s.skillName}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                        <span>{s.skillName}</span>
                        <strong>{s.percentage}%</strong>
                      </div>
                      <div className="progress-track" style={{ height: 5 }}>
                        <div className="progress-fill" style={{ width: `${s.percentage}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-title">Aspect-Wise Rubric Radar (%)</div>
              <div className="card-subtitle" style={{ marginBottom: 10 }}>
                Rubric evaluation criteria percentage across selected candidates
              </div>
              <div style={{ width: '100%', height: 330 }}>
                <ResponsiveContainer>
                  <RadarChart data={aspectRadarData}>
                    <PolarGrid stroke="#cbd5e1" />
                    <PolarAngleAxis dataKey="aspect" tick={{ fontSize: 11, fill: '#334155' }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                    {result.comparison.map((c, idx) => {
                      const color = SERIES_COLORS[idx % SERIES_COLORS.length];
                      return (
                        <Radar
                          key={c.candidateId}
                          name={c.fullName}
                          dataKey={c.fullName}
                          stroke={color}
                          fill={color}
                          fillOpacity={0.18}
                        />
                      );
                    })}
                    <Tooltip formatter={(v) => `${v}%`} />
                    <Legend />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-title">Person-Wise Skill Radar (%)</div>
              <div className="card-subtitle" style={{ marginBottom: 10 }}>
                Individual verified skill percentages per candidate
              </div>
              {skillRadarData.length >= 3 ? (
                <div style={{ width: '100%', height: 330 }}>
                  <ResponsiveContainer>
                    <RadarChart data={skillRadarData}>
                      <PolarGrid stroke="#cbd5e1" />
                      <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11, fill: '#334155' }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                      {result.comparison.map((c, idx) => {
                        const color = SERIES_COLORS[idx % SERIES_COLORS.length];
                        return (
                          <Radar
                            key={c.candidateId}
                            name={c.fullName}
                            dataKey={c.fullName}
                            stroke={color}
                            fill={color}
                            fillOpacity={0.18}
                          />
                        );
                      })}
                      <Tooltip formatter={(v) => `${v}%`} />
                      <Legend />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p style={{ fontSize: 13, color: 'var(--ink-muted)', paddingTop: 20 }}>
                  Select candidates with at least 3 assessed skills across the group to display the skill radar polygon.
                </p>
              )}
            </div>
          </div>

          {allSkills.length > 0 && (
            <div className="card">
              <div className="card-title" style={{ marginBottom: 10 }}>Skill-Wise & Aspect-Wise Percentage Matrix</div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Metric / Skill</th>
                      {result.comparison.map((c) => <th key={c.candidateId}>{c.fullName}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ fontWeight: 700 }}>Overall Assessment Total</td>
                      {result.comparison.map((c) => (
                        <td key={c.candidateId} style={{ fontWeight: 700 }}>{c.totalPercentage}%</td>
                      ))}
                    </tr>
                    {aspectRows.map((asp) => (
                      <tr key={asp.key}>
                        <td>Aspect: {asp.criterion}</td>
                        {result.comparison.map((c) => {
                          const found = c.aspectBreakdown.find((a) => a.key === asp.key);
                          return <td key={c.candidateId}>{found ? `${found.percentage}%` : '—'}</td>;
                        })}
                      </tr>
                    ))}
                    {allSkills.map((sk) => (
                      <tr key={sk}>
                        <td style={{ fontWeight: 600 }}>Skill: {sk}</td>
                        {result.comparison.map((c) => {
                          const found = c.skillBreakdown.find((s) => s.skillName === sk);
                          return (
                            <td key={c.candidateId}>
                              {found ? (
                                <span className={`badge ${found.percentage >= 65 ? 'badge-success' : 'badge-warning'}`}>
                                  {found.percentage}%
                                </span>
                              ) : (
                                <span style={{ color: 'var(--ink-muted)' }}>Not assessed</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}
