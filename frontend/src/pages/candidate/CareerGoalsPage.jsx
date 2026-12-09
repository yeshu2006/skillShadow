import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Target } from 'lucide-react';
import AppShell from '../../components/AppShell';
import SubNavTabs from '../../components/SubNavTabs';
import { SKILL_DISCOVERY_TABS } from '../../utils/navTabs';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';

const ROLES = [
  'Junior MERN Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Full-Stack Developer',
];

const EXPERIENCE_LEVELS = ['Student / Fresher', '0-1 Years', '1-2 Years', '2+ Years'];
const LEARNING_PACES = [
  'Relaxed (5 hrs/week)',
  'Standard (10 hrs/week)',
  'Intensive (20 hrs/week)',
];

export default function CareerGoalsPage() {
  const { setProfile, notify } = useAuth();
  const navigate = useNavigate();
  const [targetRole, setTargetRole] = useState('Junior MERN Stack Developer');
  const [careerGoal, setCareerGoal] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('Student / Fresher');
  const [learningPace, setLearningPace] = useState('Standard (10 hrs/week)');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/candidates/profile');
        const p = data.profile;
        if (p) {
          setTargetRole(p.targetRole || 'Junior MERN Stack Developer');
          setCareerGoal(p.careerGoal || '');
          setExperienceLevel(p.experienceLevel || 'Student / Fresher');
          setLearningPace(p.learningPace || 'Standard (10 hrs/week)');
        }
      } catch {
        // Ignore
      }
    })();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { data } = await api.put('/candidates/profile', {
        targetRole,
        careerGoal,
        experienceLevel,
        learningPace,
      });
      setProfile(data.profile);
      notify('Career goals saved. Generating your skill-gap report next.', 'success');
      navigate('/candidate/skill-gap');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update career goals.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Career Goals & Target Role"
      subtitle="Select the engineering track that drives your competency gap analysis and roadmap"
    >
      <SubNavTabs tabs={SKILL_DISCOVERY_TABS} />
      {error && <div className="alert alert-danger">{error}</div>}
      <form onSubmit={handleSave} className="card" style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="form-group">
          <label className="form-label" htmlFor="cg-role">Target Job Role</label>
          <select
            id="cg-role"
            className="select"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r} {r === 'Junior MERN Stack Developer' ? '(Prioritized Full Track)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="cg-goal">Career Goal Statement</label>
          <textarea
            id="cg-goal"
            className="textarea"
            value={careerGoal}
            onChange={(e) => setCareerGoal(e.target.value)}
            placeholder="E.g. Land a Junior MERN Stack Developer role by proving REST API, Express, MongoDB, and React skills."
          />
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="cg-exp">Experience Level</label>
            <select
              id="cg-exp"
              className="select"
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
            >
              {EXPERIENCE_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>{lvl}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="cg-pace">Preferred Learning Pace</label>
            <select
              id="cg-pace"
              className="select"
              value={learningPace}
              onChange={(e) => setLearningPace(e.target.value)}
            >
              {LEARNING_PACES.map((pace) => (
                <option key={pace} value={pace}>{pace}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Target size={15} /> {saving ? 'Saving...' : 'Save Career Goals & Analyze Gaps'}
          </button>
        </div>
      </form>
    </AppShell>
  );
}
