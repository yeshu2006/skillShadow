import React, { useEffect, useState } from 'react';
import { PlusCircle } from 'lucide-react';
import AppShell from '../../components/AppShell';
import SubNavTabs from '../../components/SubNavTabs';
import { RECRUITER_WORK_TABS } from '../../utils/navTabs';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';

export default function RecruiterAssessmentsPage() {
  const { notify } = useAuth();
  const [assessments, setAssessments] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [title, setTitle] = useState('');
  const [competencyName, setCompetencyName] = useState('REST API development');
  const [description, setDescription] = useState('');
  const [requirementsText, setRequirementsText] = useState(
    'Implement CRUD endpoints with Express\nValidate inputs and return proper HTTP status codes'
  );
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(60);
  const [passingScore, setPassingScore] = useState(65);
  const [jobId, setJobId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const [aRes, jRes] = await Promise.all([
        api.get('/recruiters/assessments'),
        api.get('/recruiters/jobs'),
      ]);
      setAssessments(aRes.data.assessments || []);
      setJobs(jRes.data.jobs || []);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/recruiters/assessments', {
        title,
        competencyName,
        description,
        requirements: requirementsText.split('\n').map((s) => s.trim()).filter(Boolean),
        timeLimitMinutes: Number(timeLimitMinutes),
        passingScore: Number(passingScore),
        jobId: jobId || undefined,
      });
      setTitle('');
      setDescription('');
      notify('Practical assessment created and ready for candidates', 'success');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create assessment.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Assessment Builder"
      subtitle="Create practical coding assessments linked to your jobs and competencies"
    >
      <SubNavTabs tabs={RECRUITER_WORK_TABS} />
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <form onSubmit={handleCreate} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="card-title">Create Practical Assessment</div>
          <div className="form-group">
            <label className="form-label">Assessment Title</label>
            <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Build a Task Management API with Express" />
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Expected Competency</label>
              <input className="input" required value={competencyName} onChange={(e) => setCompetencyName(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Attach to Job (optional)</label>
              <select className="select" value={jobId} onChange={(e) => setJobId(e.target.value)}>
                <option value="">Standalone Assessment</option>
                {jobs.map((j) => <option key={j._id} value={j._id}>{j.title}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description (min 15 chars)</label>
            <textarea className="textarea" required minLength={15} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Requirements (one per line)</label>
            <textarea className="textarea" value={requirementsText} onChange={(e) => setRequirementsText(e.target.value)} />
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Time Limit (mins)</label>
              <input className="input" type="number" min={10} max={360} value={timeLimitMinutes} onChange={(e) => setTimeLimitMinutes(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Passing Score (/100)</label>
              <input className="input" type="number" min={1} max={100} value={passingScore} onChange={(e) => setPassingScore(e.target.value)} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <PlusCircle size={15} /> {saving ? 'Creating...' : 'Publish Practical Assessment'}
          </button>
        </form>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="card-title">Available Assessments ({assessments.length})</div>
          {assessments.map((a) => (
            <div key={a._id} className="card-subtle">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 700, fontSize: 14 }}>{a.title}</span>
                <span className="badge badge-accent">{a.competencyName}</span>
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 4 }}>
                Passing: {a.passingScore}/100 • Time Limit: {a.timeLimitMinutes} mins {a.isSeededDemo ? '• Seeded Platform Task' : ''}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
