import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, Save, CheckCircle2, FileText } from 'lucide-react';
import AppShell from '../../components/AppShell';
import SubNavTabs from '../../components/SubNavTabs';
import { SKILL_DISCOVERY_TABS } from '../../utils/navTabs';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';

export default function CandidateOnboardingPage() {
  const { setProfile, notify } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [headline, setHeadline] = useState('');
  const [location, setLocation] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [educationText, setEducationText] = useState('');
  const [projectsText, setProjectsText] = useState('');
  const [certificationsText, setCertificationsText] = useState('');
  const [achievementsText, setAchievementsText] = useState('');
  const [resumeInfo, setResumeInfo] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/candidates/profile');
        const p = data.profile;
        if (p) {
          setFullName(p.fullName || '');
          setHeadline(p.headline || '');
          setLocation(p.location || '');
          setSkillsText((p.claimedSkills || []).map((s) => s.name).join(', '));
          setEducationText(
            (p.education || [])
              .map((e) => [e.institution, e.degree, e.year].filter(Boolean).join(' - '))
              .join('\n')
          );
          setProjectsText(
            (p.projects || []).map((pr) => `${pr.title}: ${pr.description || ''}`).join('\n')
          );
          setCertificationsText((p.certifications || []).join('\n'));
          setAchievementsText((p.achievements || []).join('\n'));
          if (p.resumeMeta?.fileName) {
            setResumeInfo({ meta: p.resumeMeta });
          }
        }
      } catch {
        // Ignore initial load error
      }
    })();
  }, []);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('resume', file);
      const { data } = await api.post('/candidates/resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResumeInfo({ meta: data.resumeMeta, notice: data.notice });
      const prev = data.parsedPreview;
      if (prev.fullName && !fullName) setFullName(prev.fullName);
      if (prev.claimedSkills?.length) {
        setSkillsText(prev.claimedSkills.map((s) => s.name).join(', '));
      }
      if (prev.education?.length) {
        setEducationText(prev.education.map((ed) => ed.institution).filter(Boolean).join('\n'));
      }
      if (prev.projects?.length) {
        setProjectsText(prev.projects.map((pr) => pr.title).filter(Boolean).join('\n'));
      }
      if (prev.certifications?.length) setCertificationsText(prev.certifications.join('\n'));
      if (prev.achievements?.length) setAchievementsText(prev.achievements.join('\n'));
      notify('Resume text extracted. Review & verify your details below before saving.', 'success');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to upload and parse resume.'));
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const claimedSkills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((name) => ({
          name,
          level: 'beginner',
          source: resumeInfo ? 'resume' : 'manual',
        }));

      const education = educationText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((line) => {
          const [institution, degree, year] = line.split('-').map((x) => x.trim());
          return { institution: institution || line, degree: degree || '', year: year || '' };
        });

      const projects = projectsText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((line) => {
          const [title, ...rest] = line.split(':');
          return { title: title.trim(), description: rest.join(':').trim(), technologies: [] };
        });

      const certifications = certificationsText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const achievements = achievementsText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);

      const { data } = await api.put('/candidates/profile', {
        fullName,
        headline,
        location,
        claimedSkills,
        education,
        projects,
        certifications,
        achievements,
        verifiedByCandidate: true,
      });

      setProfile(data.profile);
      notify('Verified profile saved! Next, select your target career role.', 'success');
      navigate('/candidate/career-goals');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Candidate Onboarding"
      subtitle="Upload a PDF/DOCX resume or enter your profile manually, then review and verify"
    >
      <SubNavTabs tabs={SKILL_DISCOVERY_TABS} />
      <div className="alert alert-accent">
        <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Evidence-First Rule:</strong> Resume keywords and manual entries are saved as{' '}
          <strong>Claimed Skills</strong> only. To earn <strong>Demonstrated Skill</strong> status, complete practical assignments in the coding workspace.
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Option A: Upload PDF or DOCX Resume (Max 5 MB)</div>
            <div className="card-subtitle">
              Parsed directly in memory without storing files on ephemeral server disk
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
            <UploadCloud size={15} /> {uploading ? 'Extracting text...' : 'Choose PDF or DOCX'}
            <input
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
              disabled={uploading}
            />
          </label>
          {resumeInfo?.meta?.fileName && (
            <span className="badge badge-success">
              <FileText size={12} /> {resumeInfo.meta.fileName} ({resumeInfo.meta.extractionMethod})
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleSave} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="card-title">Option B / Review & Correct Extracted Information</div>
            <div className="card-subtitle">Edit any inaccurate details before saving your verified profile</div>
          </div>
        </div>

        <div className="grid-3">
          <div className="form-group">
            <label className="form-label" htmlFor="onb-name">Full Name</label>
            <input
              id="onb-name"
              type="text"
              className="input"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="onb-headline">Headline</label>
            <input
              id="onb-headline"
              type="text"
              className="input"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Aspiring Junior MERN Developer"
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="onb-location">Location</label>
            <input
              id="onb-location"
              type="text"
              className="input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Bengaluru / Remote"
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="onb-skills">
            Technical Skills (comma-separated — saved as Claimed Skills)
          </label>
          <input
            id="onb-skills"
            type="text"
            className="input"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            placeholder="HTML5, CSS3, JavaScript, React, Node.js, Express.js, MongoDB"
          />
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="onb-edu">Education (one per line: Institution - Degree - Year)</label>
            <textarea
              id="onb-edu"
              className="textarea"
              value={educationText}
              onChange={(e) => setEducationText(e.target.value)}
              placeholder="ABC University - B.Tech CSE - 2026"
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="onb-proj">Projects (one per line: Title: Description)</label>
            <textarea
              id="onb-proj"
              className="textarea"
              value={projectsText}
              onChange={(e) => setProjectsText(e.target.value)}
              placeholder="Task Tracker: Built with Express and MongoDB"
            />
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="onb-cert">Certifications (one per line)</label>
            <textarea
              id="onb-cert"
              className="textarea"
              value={certificationsText}
              onChange={(e) => setCertificationsText(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="onb-ach">Achievements (one per line)</label>
            <textarea
              id="onb-ach"
              className="textarea"
              value={achievementsText}
              onChange={(e) => setAchievementsText(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Verify & Save Profile'}
          </button>
        </div>
      </form>
    </AppShell>
  );
}
