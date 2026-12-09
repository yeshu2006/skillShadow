import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save } from 'lucide-react';
import AppShell from '../../components/AppShell';
import SubNavTabs from '../../components/SubNavTabs';
import { RECRUITER_WORK_TABS } from '../../utils/navTabs';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';

export default function JobFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { notify } = useAuth();

  const [title, setTitle] = useState('');
  const [targetRole, setTargetRole] = useState('Junior MERN Stack Developer');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('Remote');
  const [employmentType, setEmploymentType] = useState('Full-time');
  const [experienceLevel, setExperienceLevel] = useState('0-1 Years');
  const [requiredText, setRequiredText] = useState('JavaScript fundamentals, React, Express.js, REST API development, MongoDB');
  const [preferredText, setPreferredText] = useState('Authentication and authorization, Git and GitHub');
  const [assessmentId, setAssessmentId] = useState('');
  const [status, setStatus] = useState('published');
  const [assessments, setAssessments] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const asmtRes = await api.get('/recruiters/assessments');
        setAssessments(asmtRes.data.assessments || []);
        if (isEdit) {
          const { data } = await api.get(`/recruiters/jobs/${id}`);
          const j = data.job;
          setTitle(j.title);
          setTargetRole(j.targetRole || 'Junior MERN Stack Developer');
          setDescription(j.description);
          setLocation(j.location || 'Remote');
          setEmploymentType(j.employmentType || 'Full-time');
          setExperienceLevel(j.experienceLevel || '0-1 Years');
          setRequiredText((j.requiredCompetencies || []).map((c) => c.name).join(', '));
          setPreferredText((j.preferredCompetencies || []).map((c) => c.name).join(', '));
          setAssessmentId(j.assessmentId?._id || j.assessmentId || '');
          setStatus(j.status || 'draft');
        }
      } catch (err) {
        setError(getErrorMessage(err));
      }
    })();
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        title,
        targetRole,
        description,
        location,
        employmentType,
        experienceLevel,
        requiredCompetencies: requiredText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((name) => ({ name, requiredLevel: 'intermediate' })),
        preferredCompetencies: preferredText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((name) => ({ name, requiredLevel: 'beginner' })),
        assessmentId: assessmentId || undefined,
        status,
      };

      if (isEdit) {
        await api.put(`/recruiters/jobs/${id}`, payload);
        notify('Job updated', 'success');
      } else {
        await api.post('/recruiters/jobs', payload);
        notify('Job created', 'success');
      }
      navigate('/recruiter/jobs');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save job.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell title={isEdit ? 'Edit Job' : 'Create Job'} subtitle="Define required competencies and attach a practical assessment">
      <SubNavTabs tabs={RECRUITER_WORK_TABS} />
      {error && <div className="alert alert-danger">{error}</div>}
      <form onSubmit={handleSubmit} className="card" style={{ maxWidth: 760, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Job Title</label>
            <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Junior MERN Stack Developer" />
          </div>
          <div className="form-group">
            <label className="form-label">Competency Track</label>
            <select className="select" value={targetRole} onChange={(e) => setTargetRole(e.target.value)}>
              <option value="Junior MERN Stack Developer">Junior MERN Stack Developer</option>
              <option value="Frontend Developer">Frontend Developer</option>
              <option value="Backend Developer">Backend Developer</option>
              <option value="Full-Stack Developer">Full-Stack Developer</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Job Description (min 20 characters)</label>
          <textarea className="textarea" required minLength={20} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>

        <div className="grid-3">
          <div className="form-group">
            <label className="form-label">Location</label>
            <input className="input" value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Employment Type</label>
            <select className="select" value={employmentType} onChange={(e) => setEmploymentType(e.target.value)}>
              {['Full-time', 'Internship', 'Contract', 'Part-time'].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Publish Status</label>
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Required Competencies (comma-separated)</label>
          <input className="input" required value={requiredText} onChange={(e) => setRequiredText(e.target.value)} />
        </div>

        <div className="form-group">
          <label className="form-label">Preferred Competencies (comma-separated)</label>
          <input className="input" value={preferredText} onChange={(e) => setPreferredText(e.target.value)} />
        </div>

        <div className="form-group">
          <label className="form-label">Linked Practical Assessment</label>
          <select className="select" value={assessmentId} onChange={(e) => setAssessmentId(e.target.value)}>
            <option value="">None attached yet</option>
            {assessments.map((a) => (
              <option key={a._id} value={a._id}>{a.title} ({a.competencyName})</option>
            ))}
          </select>
        </div>

        <div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : isEdit ? 'Update Job' : 'Save Job'}
          </button>
        </div>
      </form>
    </AppShell>
  );
}
