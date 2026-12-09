import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award } from 'lucide-react';
import AppShell from '../../components/AppShell';
import SubNavTabs from '../../components/SubNavTabs';
import { EVIDENCE_TABS } from '../../utils/navTabs';
import SkillEvidenceGraphView from '../../components/SkillEvidenceGraphView';
import { api, getErrorMessage } from '../../services/api';

export default function EvidencePortfolioPage() {
  const [graph, setGraph] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [evRes, profRes] = await Promise.all([
          api.get('/candidates/evidence'),
          api.get('/candidates/profile'),
        ]);
        setGraph(evRes.data);
        setProfile(profRes.data.profile);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load skill evidence portfolio.'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <AppShell
      title="Skill Evidence Portfolio"
      subtitle="Candidate → Skills → Learning Modules → Assignments → Submissions → Assessment Results"
      actions={
        <Link to="/candidate/credentials" className="btn btn-primary btn-sm">
          <Award size={14} /> Issue Credential
        </Link>
      }
    >
      <SubNavTabs tabs={EVIDENCE_TABS} />
      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <div className="card">Loading evidence graph...</div>
      ) : (
        <>
          <SkillEvidenceGraphView graph={graph} />

          <div className="card">
            <div className="card-title" style={{ marginBottom: 10 }}>
              Portfolio Projects ({profile?.projects?.length || 0})
            </div>
            {profile?.projects?.length ? (
              <div className="grid-2">
                {profile.projects.map((p, i) => (
                  <div key={i} className="card-subtle">
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{p.title}</div>
                    <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 4 }}>{p.description}</p>
                    {p.repoUrl && (
                      <a href={p.repoUrl} target="_blank" rel="noreferrer" style={{ fontSize: 12.5, color: 'var(--accent)' }}>
                        Repository Link
                      </a>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                No projects added yet. Add projects or import GitHub repos from your Profile page.
              </p>
            )}
          </div>
        </>
      )}
    </AppShell>
  );
}
