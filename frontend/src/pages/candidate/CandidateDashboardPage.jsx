import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { ArrowRight, Award, CheckCircle2, Code2, Target, Compass } from 'lucide-react';
import AppShell from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';

export default function CandidateDashboardPage() {
  const { user, notify } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.get('/candidates/dashboard');
        if (active) setData(res.data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Failed to load dashboard.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [notify]);

  const profile = data?.profile;
  const gapReport = data?.gapReport;
  const roadmap = data?.roadmap;
  const assessments = data?.assessments || [];
  const credentials = data?.credentials || [];
  const activityLogs = data?.activityLogs || [];

  const chartData = (assessments || [])
    .slice(0, 6)
    .reverse()
    .map((a, idx) => ({
      name: a.assignmentId?.competencyName?.slice(0, 14) || `Attempt ${idx + 1}`,
      score: a.totalScore,
    }));

  return (
    <AppShell
      title={`Welcome, ${profile?.fullName || user?.name || 'Candidate'}`}
      subtitle={`Target Role: ${profile?.targetRole || 'Junior MERN Stack Developer'}`}
      actions={
        <Link to="/candidate/workspace" className="btn btn-primary btn-sm">
          <Code2 size={14} /> Open Coding Workspace
        </Link>
      }
    >
      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <div className="card">Loading your dashboard from MongoDB...</div>
      ) : (
        <>
          <div className="grid-4">
            <div className="stat-card">
              <div className="stat-label">Profile Completion</div>
              <div className="stat-value">{profile?.profileCompletion ?? 0}%</div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${profile?.profileCompletion ?? 0}%` }} />
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Role Readiness</div>
              <div className="stat-value">{gapReport?.readinessPercent ?? 0}%</div>
              <div className="stat-hint">
                {gapReport?.demonstratedSkills?.length || 0} demonstrated /{' '}
                {(gapReport?.demonstratedSkills?.length || 0) +
                  (gapReport?.missingCompetencies?.length || 0) +
                  (gapReport?.skillsRequiringImprovement?.length || 0)}{' '}
                competencies
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Roadmap Progress</div>
              <div className="stat-value">{roadmap?.progressPercent ?? 0}%</div>
              <div className="stat-hint">{roadmap?.modules?.length || 0} learning modules</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Verified Evidence & Credentials</div>
              <div className="stat-value">{data?.evidence?.length || 0}</div>
              <div className="stat-hint">{credentials.length} issued credential(s)</div>
            </div>
          </div>

          <div className="grid-2">
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="card-header" style={{ marginBottom: 4 }}>
                <div>
                  <div className="card-title">Claimed vs. Demonstrated Skills</div>
                  <div className="card-subtitle">
                    Resume claims stay separate until verified by practical tests
                  </div>
                </div>
                <Link to="/candidate/skill-gap" className="btn btn-secondary btn-sm">
                  <Compass size={13} /> Skill Gap
                </Link>
              </div>

              <div>
                <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                  Demonstrated Skills ({profile?.demonstratedSkills?.length || 0})
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {profile?.demonstratedSkills?.length ? (
                    profile.demonstratedSkills.map((s) => (
                      <span key={s.name} className="badge badge-success">
                        <CheckCircle2 size={12} /> {s.name} ({s.verifiedScore}%)
                      </span>
                    ))
                  ) : (
                    <span style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                      No demonstrated skills yet. Pass an assignment in the coding workspace to verify.
                    </span>
                  )}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                  Claimed Skills ({profile?.claimedSkills?.length || 0})
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {profile?.claimedSkills?.length ? (
                    profile.claimedSkills.map((s, idx) => (
                      <span key={`${s.name}-${idx}`} className="badge">
                        {s.name} ({s.source})
                      </span>
                    ))
                  ) : (
                    <span style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                      No claimed skills added yet.{' '}
                      <Link to="/candidate/onboarding" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                        Complete onboarding
                      </Link>
                    </span>
                  )}
                </div>
              </div>

              {gapReport?.suggestedNextSteps?.length > 0 && (
                <div className="card-subtle">
                  <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>Recommended Next Steps</div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: 'var(--ink-secondary)' }}>
                    {gapReport.suggestedNextSteps.slice(0, 3).map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="card-header" style={{ marginBottom: 4 }}>
                <div>
                  <div className="card-title">Assessment Score History</div>
                  <div className="card-subtitle">Real scores from evaluated submissions</div>
                </div>
                <Link to="/candidate/assessments" className="btn btn-secondary btn-sm">
                  View All
                </Link>
              </div>
              {chartData.length > 0 ? (
                <div style={{ width: '100%', height: 220 }}>
                  <ResponsiveContainer>
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="score" fill="#2563eb" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="card-subtle" style={{ padding: 28, textAlign: 'center', fontSize: 13, color: 'var(--ink-muted)' }}>
                  No assessments evaluated yet. Complete an assignment to populate your score history.
                </div>
              )}
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Recent Activity</div>
                  <div className="card-subtitle">Persisted actions across your learning journey</div>
                </div>
                <Link to="/candidate/roadmap" className="btn btn-ghost btn-sm">
                  Roadmap <ArrowRight size={13} />
                </Link>
              </div>
              {activityLogs.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {activityLogs.slice(0, 6).map((log) => (
                    <div
                      key={log._id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 10,
                        paddingBottom: 8,
                        borderBottom: '1px solid var(--border-default)',
                        fontSize: 13,
                      }}
                    >
                      <span>{log.summary}</span>
                      <span style={{ color: 'var(--ink-muted)', fontSize: 12, whiteSpace: 'nowrap' }}>
                        {new Date(log.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>No activity recorded yet.</p>
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Career Goal & Credentials</div>
                  <div className="card-subtitle">Quick links to goals, portfolio, and job matches</div>
                </div>
                <Link to="/candidate/credentials" className="btn btn-secondary btn-sm">
                  <Award size={13} /> Credentials
                </Link>
              </div>
              <div className="card-subtle" style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 13.5 }}>
                  <Target size={15} color="var(--accent)" />
                  {profile?.careerGoal || 'Set your career goal to tailor your learning roadmap.'}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 4 }}>
                  Experience: {profile?.experienceLevel} • Pace: {profile?.learningPace}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Link to="/candidate/career-goals" className="btn btn-secondary btn-sm">
                  Edit Career Goals
                </Link>
                <Link to="/candidate/portfolio" className="btn btn-secondary btn-sm">
                  Evidence Portfolio
                </Link>
                <Link to="/candidate/jobs" className="btn btn-secondary btn-sm">
                  Browse Jobs ({data?.recommendedJobs?.length || 0})
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
