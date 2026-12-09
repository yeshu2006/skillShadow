import React, { useEffect, useState } from 'react';
import { CheckCircle2, GitBranch, Save } from 'lucide-react';
import AppShell from '../../components/AppShell';
import SubNavTabs from '../../components/SubNavTabs';
import { PROFILE_TABS } from '../../utils/navTabs';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';

export default function CandidateProfilePage() {
  const { setProfile, notify } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [githubUsername, setGithubUsername] = useState('');
  const [repos, setRepos] = useState([]);
  const [loadingRepos, setLoadingRepos] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/candidates/profile');
        setProfileData(data.profile);
        setGithubUsername(data.profile?.githubUsername || '');
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load profile.'));
      }
    })();
  }, []);

  const handleSaveBasic = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.put('/candidates/profile', {
        fullName: profileData.fullName,
        headline: profileData.headline,
        location: profileData.location,
        githubUsername,
        githubUrl: profileData.githubUrl,
        portfolioUrl: profileData.portfolioUrl,
        claimedSkills: profileData.claimedSkills,
      });
      setProfileData(data.profile);
      setProfile(data.profile);
      notify('Profile updated in MongoDB', 'success');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update profile.'));
    }
  };

  const handleFetchGithub = async () => {
    if (!githubUsername.trim()) return;
    setLoadingRepos(true);
    setError('');
    try {
      const { data } = await api.get(`/github/repos/${encodeURIComponent(githubUsername.trim())}`);
      setRepos(data.repos || []);
      notify(`Loaded ${data.repos?.length || 0} public GitHub repos`, 'success');
    } catch (err) {
      setError(getErrorMessage(err, 'GitHub lookup failed.'));
    } finally {
      setLoadingRepos(false);
    }
  };

  const handleImportRepo = async (repo) => {
    const nextProjects = [
      ...(profileData?.projects || []),
      {
        title: repo.name,
        description: repo.description || 'Imported GitHub repository',
        technologies: repo.language && repo.language !== 'Unknown' ? [repo.language] : [],
        repoUrl: repo.url,
      },
    ];
    try {
      const { data } = await api.put('/candidates/profile', { projects: nextProjects });
      setProfileData(data.profile);
      setProfile(data.profile);
      notify(`Added "${repo.name}" to your projects`, 'success');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (!profileData) {
    return (
      <AppShell title="Candidate Profile">
        <div className="card">Loading profile...</div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Candidate Profile" subtitle="Manage personal info, skill categories, and GitHub projects">
      <SubNavTabs tabs={PROFILE_TABS} />
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="grid-3">
        <div className="card">
          <div className="card-title">Claimed Skills ({profileData.claimedSkills?.length || 0})</div>
          <div className="card-subtitle">From resume or manual entry</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
            {(profileData.claimedSkills || []).map((s, i) => (
              <span key={i} className="badge">{s.name}</span>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-title">Practiced Skills ({profileData.practicedSkills?.length || 0})</div>
          <div className="card-subtitle">Modules started or attempts made</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
            {(profileData.practicedSkills || []).map((s, i) => (
              <span key={i} className="badge badge-blue">{s.name}</span>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-title">Demonstrated Skills ({profileData.demonstratedSkills?.length || 0})</div>
          <div className="card-subtitle">Verified by passed practical tests</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
            {(profileData.demonstratedSkills || []).map((s, i) => (
              <span key={i} className="badge badge-success">
                <CheckCircle2 size={12} /> {s.name} ({s.verifiedScore}%)
              </span>
            ))}
          </div>
        </div>
      </div>

      <form onSubmit={handleSaveBasic} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="card-title">Profile Details</div>
        <div className="grid-3">
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              className="input"
              value={profileData.fullName || ''}
              onChange={(e) => setProfileData({ ...profileData, fullName: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Headline</label>
            <input
              className="input"
              value={profileData.headline || ''}
              onChange={(e) => setProfileData({ ...profileData, headline: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Location</label>
            <input
              className="input"
              value={profileData.location || ''}
              onChange={(e) => setProfileData({ ...profileData, location: e.target.value })}
            />
          </div>
        </div>
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Portfolio URL</label>
            <input
              className="input"
              value={profileData.portfolioUrl || ''}
              onChange={(e) => setProfileData({ ...profileData, portfolioUrl: e.target.value })}
              placeholder="https://yourportfolio.dev"
            />
          </div>
          <div className="form-group">
            <label className="form-label">GitHub Profile URL</label>
            <input
              className="input"
              value={profileData.githubUrl || ''}
              onChange={(e) => setProfileData({ ...profileData, githubUrl: e.target.value })}
              placeholder="https://github.com/username"
            />
          </div>
        </div>
        <div>
          <button type="submit" className="btn btn-primary">
            <Save size={15} /> Save Changes
          </button>
        </div>
      </form>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="card-title">Optional GitHub Repository Integration</div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            className="input"
            style={{ maxWidth: 280 }}
            value={githubUsername}
            onChange={(e) => setGithubUsername(e.target.value)}
            placeholder="GitHub username"
          />
          <button type="button" className="btn btn-secondary" onClick={handleFetchGithub} disabled={loadingRepos}>
            <GitBranch size={15} /> {loadingRepos ? 'Fetching...' : 'Fetch Public Repos'}
          </button>
        </div>

        {repos.length > 0 && (
          <div className="grid-2">
            {repos.map((r) => (
              <div key={r.name} className="card-subtle" style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{r.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{r.description || r.language}</div>
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleImportRepo(r)}>
                  Add Project
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
