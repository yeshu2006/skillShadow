import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, CheckCircle2, Award, Eye } from 'lucide-react';
import AppShell from '../../components/AppShell';
import { api, getErrorMessage } from '../../services/api';

export default function CandidateDirectoryPage() {
  const [candidates, setCandidates] = useState([]);
  const [search, setSearch] = useState('');
  const [skill, setSkill] = useState('');
  const [role, setRole] = useState('');
  const [minScore, setMinScore] = useState('');
  const [hasCredential, setHasCredential] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchCandidates = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (skill.trim()) params.set('skill', skill.trim());
      if (role) params.set('role', role);
      if (minScore) params.set('minScore', minScore);
      if (hasCredential) params.set('hasCredential', 'true');

      const { data } = await api.get(`/recruiters/candidates?${params.toString()}`);
      setCandidates(data.candidates || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load candidate directory.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCandidates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchCandidates();
  };

  return (
    <AppShell
      title="Candidate Directory"
      subtitle="Evaluate authorized candidates by total score, skill-level percentages, and rubric strengths"
    >
      <form onSubmit={handleFilterSubmit} className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
        <div className="form-group" style={{ flex: 1, minWidth: 180 }}>
          <label className="form-label">Search</label>
          <input className="input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, project, or skill" />
        </div>
        <div className="form-group" style={{ width: 170 }}>
          <label className="form-label">Demonstrated Skill</label>
          <input className="input" value={skill} onChange={(e) => setSkill(e.target.value)} placeholder="e.g. REST API" />
        </div>
        <div className="form-group" style={{ width: 210 }}>
          <label className="form-label">Target Role</label>
          <select className="select" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All Roles</option>
            <option value="Junior MERN Stack Developer">Junior MERN Stack Developer</option>
            <option value="Frontend Developer">Frontend Developer</option>
            <option value="Backend Developer">Backend Developer</option>
            <option value="Full-Stack Developer">Full-Stack Developer</option>
          </select>
        </div>
        <div className="form-group" style={{ width: 110 }}>
          <label className="form-label">Min Total %</label>
          <input className="input" type="number" min={0} max={100} value={minScore} onChange={(e) => setMinScore(e.target.value)} placeholder="65" />
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, paddingBottom: 8 }}>
          <input type="checkbox" checked={hasCredential} onChange={(e) => setHasCredential(e.target.checked)} />
          Has Credential
        </label>
        <button type="submit" className="btn btn-primary">
          <Search size={14} /> Filter
        </button>
      </form>

      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <div className="card">Loading authorized candidates...</div>
      ) : candidates.length === 0 ? (
        <div className="card">No visible candidates match these criteria.</div>
      ) : (
        <div className="grid-2">
          {candidates.map((c) => (
            <div key={c.candidateId} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{c.fullName}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                    {c.targetRole} • {c.experienceLevel}
                  </div>
                </div>
                <span className="badge badge-accent" style={{ fontSize: 13 }}>
                  Total: {c.totalPercentage ?? c.averageAssessmentScore}%
                </span>
              </div>

              {(c.skillBreakdown || []).length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {c.skillBreakdown.slice(0, 3).map((sk) => (
                    <div key={sk.skillName} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                        <span style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <CheckCircle2 size={12} color={sk.percentage >= 65 ? 'var(--success)' : 'var(--warning)'} />
                          {sk.skillName}
                        </span>
                        <span style={{ fontWeight: 700 }}>{sk.percentage}%</span>
                      </div>
                      <div className="progress-track" style={{ height: 6 }}>
                        <div className="progress-fill" style={{ width: `${sk.percentage}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>No assessed skills yet</span>
              )}

              {c.strongestAspect && (
                <div className="card-subtle" style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <span>
                    <strong>Top Aspect:</strong> {c.strongestAspect.criterion} ({c.strongestAspect.percentage}%)
                  </span>
                  {c.weakestAspect && c.weakestAspect.key !== c.strongestAspect.key && (
                    <span style={{ color: 'var(--ink-muted)' }}>
                      <strong>Lowest:</strong> {c.weakestAspect.criterion} ({c.weakestAspect.percentage}%)
                    </span>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 4, fontSize: 12.5 }}>
                <span style={{ color: 'var(--ink-muted)' }}>
                  {c.assessmentsCompleted} assessment(s) • {c.projectsCount} project(s) •{' '}
                  <Award size={12} style={{ verticalAlign: 'middle' }} /> {c.credentialsCount}
                </span>
                <Link to={`/recruiter/candidates/${c.candidateId}`} className="btn btn-primary btn-sm">
                  <Eye size={13} /> Inspect Evidence
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
