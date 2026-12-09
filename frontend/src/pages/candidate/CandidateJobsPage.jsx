import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Code2, BookOpen, CheckCircle2, AlertCircle, ArrowRight, X, Sparkles } from 'lucide-react';
import AppShell from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';

export default function CandidateJobsPage() {
  const { notify } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [applyingJob, setApplyingJob] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const [jobsRes, appsRes] = await Promise.all([
        api.get('/candidates/jobs'),
        api.get('/candidates/applications'),
      ]);
      setJobs(jobsRes.data.jobs || []);
      setApplications(appsRes.data.applications || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load job opportunities.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const confirmApply = async (jobId) => {
    setError('');
    setSubmitting(true);
    try {
      await api.post(`/candidates/jobs/${jobId}/apply`);
      notify('Application submitted! Complete recommended learning to raise your profile match.', 'success');
      setApplyingJob(null);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not apply to job.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async (appId) => {
    try {
      await api.put(`/candidates/applications/${appId}/withdraw`);
      notify('Application withdrawn');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const modalMatch = applyingJob?.profileMatch;
  const gapSkills = modalMatch?.whatToLearnItems || [];

  return (
    <AppShell
      title="Job Opportunities"
      subtitle="Compare your profile readiness against each role and click Apply Now for a detailed learning plan"
    >
      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <div className="card">Loading published roles...</div>
      ) : (
        <>
          <div className="grid-2">
            {jobs.map((job) => {
              const pm = job.profileMatch || {
                currentPercentage: 0,
                requiredPercentage: 70,
                gapPercentage: 70,
                competencyBreakdown: [],
              };
              const meetsOverall = pm.currentPercentage >= pm.requiredPercentage;

              return (
                <div key={job._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 16 }}>{job.title}</div>
                      <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 2 }}>
                        {job.companyName} • {job.location} • {job.employmentType} ({job.experienceLevel})
                      </div>
                    </div>
                    <span className={`badge ${meetsOverall ? 'badge-success' : 'badge-accent'}`}>
                      {pm.currentPercentage}% / {pm.requiredPercentage}% Req
                    </span>
                  </div>

                  <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>{job.description}</p>

                  {/* Compact Current vs Required Strip */}
                  <div className="card-subtle" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                      <span>
                        <strong>Current Match:</strong> {pm.currentPercentage}%
                      </span>
                      <span style={{ color: 'var(--ink-muted)' }}>
                        <strong>Required:</strong> {pm.requiredPercentage}%
                        {pm.gapPercentage > 0 ? ` (${pm.gapPercentage}% gap)` : ' (Met)'}
                      </span>
                    </div>
                    <div className="progress-track" style={{ height: 7 }}>
                      <div
                        className="progress-fill"
                        style={{
                          width: `${pm.currentPercentage}%`,
                          background: meetsOverall ? 'var(--success)' : 'var(--accent)',
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                      {(pm.competencyBreakdown || []).map((c) => {
                        const met = c.currentPercentage >= c.requiredPercentage;
                        return (
                          <span
                            key={c.name}
                            className={`badge ${met ? 'badge-success' : c.currentPercentage > 0 ? 'badge-warning' : ''}`}
                          >
                            {met ? <CheckCircle2 size={11} /> : <AlertCircle size={11} />}
                            {c.name} ({c.currentPercentage}% / {c.requiredPercentage}%)
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      marginTop: 'auto',
                      paddingTop: 8,
                      borderTop: '1px solid var(--border-default)',
                      flexWrap: 'wrap',
                    }}
                  >
                    {job.assessmentId ? (
                      <Link
                        to={`/candidate/workspace/${job.assessmentId._id || job.assessmentId}`}
                        className="btn btn-secondary btn-sm"
                      >
                        <Code2 size={13} /> Practice Assessment
                      </Link>
                    ) : (
                      <span />
                    )}

                    {job.myApplication ? (
                      <span className="badge badge-accent">
                        Applied ({job.myApplication.status.replace('_', ' ')})
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setApplyingJob(job)}
                      >
                        <Briefcase size={13} /> Apply Now
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {applications.length > 0 && (
            <div className="card">
              <div className="card-title" style={{ marginBottom: 10 }}>My Applications ({applications.length})</div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Job</th>
                      <th>Company</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((app) => (
                      <tr key={app._id}>
                        <td style={{ fontWeight: 600 }}>{app.jobId?.title}</td>
                        <td>{app.jobId?.companyName}</td>
                        <td><span className="badge badge-accent">{app.status.replace('_', ' ')}</span></td>
                        <td>
                          {app.status !== 'withdrawn' && (
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleWithdraw(app._id)}>
                              Withdraw
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Detailed Yet Simple Apply Modal */}
      {applyingJob && modalMatch && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="apply-modal-title">
          <div className="modal-panel" style={{ maxWidth: 680, gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <span className="badge badge-accent" style={{ marginBottom: 6 }}>Application & Readiness Breakdown</span>
                <h2 id="apply-modal-title" style={{ fontSize: 19, fontWeight: 800 }}>
                  {applyingJob.title}
                </h2>
                <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                  {applyingJob.companyName} • {applyingJob.location} • {applyingJob.experienceLevel}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setApplyingJob(null)}
                aria-label="Close modal"
              >
                <X size={17} />
              </button>
            </div>

            {/* 1. Overall Profile Match vs Required */}
            <div className="card-subtle" style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 16 }}>
              <div className="grid-3" style={{ gap: 12 }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>Your Current Profile</div>
                  <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--accent)' }}>
                    {modalMatch.currentPercentage}%
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>Job Required Match</div>
                  <div style={{ fontSize: 26, fontWeight: 800 }}>
                    {modalMatch.requiredPercentage}%
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>Remaining Gap</div>
                  <div style={{ fontSize: 26, fontWeight: 800, color: modalMatch.gapPercentage === 0 ? 'var(--success)' : 'var(--warning)' }}>
                    {modalMatch.gapPercentage}%
                  </div>
                </div>
              </div>

              <div style={{ position: 'relative' }}>
                <div className="progress-track" style={{ height: 10 }}>
                  <div
                    className="progress-fill"
                    style={{
                      width: `${modalMatch.currentPercentage}%`,
                      background:
                        modalMatch.currentPercentage >= modalMatch.requiredPercentage
                          ? 'var(--success)'
                          : 'var(--accent)',
                    }}
                  />
                </div>
                <div
                  title={`Required benchmark: ${modalMatch.requiredPercentage}%`}
                  style={{
                    position: 'absolute',
                    top: -2,
                    bottom: -2,
                    left: `${modalMatch.requiredPercentage}%`,
                    width: 2,
                    background: 'var(--ink-primary)',
                  }}
                />
              </div>

              <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                {modalMatch.gapPercentage === 0
                  ? `Your verified profile meets the ${modalMatch.requiredPercentage}% threshold for this role.`
                  : `Your verified skills currently cover ${modalMatch.currentPercentage}% against the ${modalMatch.requiredPercentage}% target. Review each skill and the learning steps below.`}
              </div>
            </div>

            {/* 2. Skill-by-Skill Table */}
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 8 }}>
                Required Skills Comparison
              </div>
              <div className="table-wrap" style={{ border: '1px solid var(--border-default)', borderRadius: 10 }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Required Skill</th>
                      <th>Your Current %</th>
                      <th>Required %</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(modalMatch.competencyBreakdown || []).map((c) => {
                      const met = c.currentPercentage >= c.requiredPercentage;
                      return (
                        <tr key={c.name}>
                          <td style={{ fontWeight: 600 }}>
                            {c.name}{' '}
                            <span style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontWeight: 400 }}>
                              ({c.requiredLevel})
                            </span>
                          </td>
                          <td style={{ fontWeight: 700 }}>{c.currentPercentage}%</td>
                          <td>{c.requiredPercentage}%</td>
                          <td>
                            {met ? (
                              <span className="badge badge-success">Met</span>
                            ) : c.status === 'needs_improvement' ? (
                              <span className="badge badge-warning">Needs +{c.gapPercentage}%</span>
                            ) : c.status === 'claimed_only' ? (
                              <span className="badge badge-warning">Claimed Only (0% Verified)</span>
                            ) : (
                              <span className="badge badge-danger">Missing ({c.gapPercentage}% gap)</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 3. Detailed Learning Steps */}
            {gapSkills.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Sparkles size={15} color="var(--accent)" /> What to Learn to Qualify ({gapSkills.length} Skill{gapSkills.length > 1 ? 's' : ''})
                </div>

                {gapSkills.map((item, idx) => (
                  <div
                    key={item.competencyName}
                    style={{
                      border: '1px solid var(--border-default)',
                      borderRadius: 10,
                      padding: '12px 14px',
                      background: 'var(--bg-surface)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>
                        {idx + 1}. {item.competencyName}
                      </div>
                      <span className="badge badge-warning">
                        {item.currentPercentage}% <ArrowRight size={11} /> {item.requiredPercentage}% needed
                      </span>
                    </div>

                    <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                      <div>
                        <strong>Recommended Module:</strong> {item.moduleTitle}
                      </div>
                      {item.concepts?.length > 0 && (
                        <div style={{ marginTop: 2 }}>
                          <strong>Core Concepts:</strong> {item.concepts.join(', ')}
                        </div>
                      )}
                      {item.topics?.length > 0 && (
                        <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: 12.5, color: 'var(--ink-muted)' }}>
                          {item.topics.map((t, i) => <li key={i}>{t}</li>)}
                        </ul>
                      )}
                      {item.assignmentTitle && (
                        <div style={{ marginTop: 4, fontSize: 12.5 }}>
                          <strong>Verify by Solving:</strong> {item.assignmentTitle}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {item.moduleId && (
                        <Link
                          to={`/candidate/modules/${item.moduleId}`}
                          className="btn btn-secondary btn-sm"
                          onClick={() => setApplyingJob(null)}
                        >
                          <BookOpen size={12} /> Study Module
                        </Link>
                      )}
                      {item.assignmentId && (
                        <Link
                          to={`/candidate/workspace/${item.assignmentId}`}
                          className="btn btn-primary btn-sm"
                          onClick={() => setApplyingJob(null)}
                        >
                          <Code2 size={12} /> Practice & Verify
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 10,
                paddingTop: 10,
                borderTop: '1px solid var(--border-default)',
              }}
            >
              <button type="button" className="btn btn-secondary" onClick={() => setApplyingJob(null)}>
                {gapSkills.length > 0 ? 'Learn First' : 'Cancel'}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={submitting}
                onClick={() => confirmApply(applyingJob._id)}
              >
                <Briefcase size={14} />{' '}
                {submitting
                  ? 'Submitting...'
                  : gapSkills.length > 0
                    ? 'Confirm & Apply Anyway'
                    : 'Confirm & Submit Application'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
