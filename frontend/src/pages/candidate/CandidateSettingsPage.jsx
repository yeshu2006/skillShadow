import React, { useEffect, useState } from 'react';
import { ShieldCheck, Save } from 'lucide-react';
import AppShell from '../../components/AppShell';
import SubNavTabs from '../../components/SubNavTabs';
import { PROFILE_TABS } from '../../utils/navTabs';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';

export default function CandidateSettingsPage() {
  const { setProfile, notify } = useAuth();
  const [recruiterVisibility, setRecruiterVisibility] = useState(false);
  const [shareSubmissions, setShareSubmissions] = useState(false);
  const [aiConsent, setAiConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/candidates/profile');
        if (data.profile) {
          setRecruiterVisibility(Boolean(data.profile.recruiterVisibility));
          setShareSubmissions(Boolean(data.profile.shareSubmissionsWithRecruiters));
          setAiConsent(Boolean(data.profile.aiConsentGiven));
        }
      } catch (err) {
        setError(getErrorMessage(err));
      }
    })();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { data } = await api.put('/candidates/profile', {
        recruiterVisibility,
        shareSubmissionsWithRecruiters: shareSubmissions,
        aiConsentGiven: aiConsent,
      });
      setProfile(data.profile);
      notify('Privacy & AI consent settings saved', 'success');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Privacy & AI Consent Settings"
      subtitle="Control recruiter profile visibility, submission sharing, and external AI processing consent"
    >
      <SubNavTabs tabs={PROFILE_TABS} />
      {error && <div className="alert alert-danger">{error}</div>}
      <form onSubmit={handleSave} className="card" style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <label className="card-subtle" style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={recruiterVisibility}
            onChange={(e) => setRecruiterVisibility(e.target.checked)}
            style={{ marginTop: 3 }}
          />
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>Enable Recruiter Profile Visibility</div>
            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
              When disabled, recruiters cannot discover you in the Candidate Directory or inspect your evidence profile. You can revoke this anytime.
            </div>
          </div>
        </label>

        <label className="card-subtle" style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={shareSubmissions}
            onChange={(e) => setShareSubmissions(e.target.checked)}
            style={{ marginTop: 3 }}
          />
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>Share Code Submissions with Authorized Recruiters</div>
            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
              Allows recruiters to inspect the code behind your verified assessments. Private resumes are never shared publicly.
            </div>
          </div>
        </label>

        <label className="card-subtle" style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={aiConsent}
            onChange={(e) => setAiConsent(e.target.checked)}
            style={{ marginTop: 3 }}
          />
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>Allow External AI Processing (Gemini / OpenRouter)</div>
            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
              Required for AI resume analysis. All AI requests pass exclusively through the SkillShadow backend.
            </div>
          </div>
        </label>

        <div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <ShieldCheck size={15} /> {saving ? 'Saving...' : 'Save Privacy Settings'}
          </button>
        </div>
      </form>
    </AppShell>
  );
}
