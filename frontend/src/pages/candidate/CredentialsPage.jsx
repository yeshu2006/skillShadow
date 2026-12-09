import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, ExternalLink, PlusCircle } from 'lucide-react';
import AppShell from '../../components/AppShell';
import SubNavTabs from '../../components/SubNavTabs';
import { EVIDENCE_TABS } from '../../utils/navTabs';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';

export default function CredentialsPage() {
  const { notify } = useAuth();
  const [credentials, setCredentials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const loadCredentials = async () => {
    try {
      const { data } = await api.get('/candidates/credentials');
      setCredentials(data.credentials || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load credentials.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCredentials();
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    try {
      const { data } = await api.post('/candidates/credentials', {});
      setCredentials((prev) => [data.credential, ...prev]);
      notify(`Issued credential ${data.credential.credentialId}`, 'success');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not generate credential.'));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <AppShell
      title="SkillShadow Credentials"
      subtitle="Generate verifiable platform credentials backed by your passed assessments"
      actions={
        <button type="button" className="btn btn-primary btn-sm" onClick={handleGenerate} disabled={generating}>
          <PlusCircle size={14} /> {generating ? 'Generating...' : 'Generate Credential'}
        </button>
      }
    >
      <SubNavTabs tabs={EVIDENCE_TABS} />
      <div className="alert alert-warning">
        <span>
          <strong>Disclosure:</strong> Credentials issued here are <strong>SkillShadow-issued platform credentials</strong> verifying practical assignments completed on SkillShadow. They are not government-accredited qualifications or universally recognized certifications.
        </span>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <div className="card">Loading credentials...</div>
      ) : credentials.length === 0 ? (
        <div className="card">
          <p style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
            No credentials issued yet. Pass at least one practical assignment with executed automated tests, then click <strong>Generate Credential</strong>.
          </p>
        </div>
      ) : (
        <div className="grid-2">
          {credentials.map((cred) => (
            <div key={cred._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Award size={20} color="var(--accent)" />
                  <span style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{cred.credentialId}</span>
                </div>
                <span className="badge badge-success">Active</span>
              </div>
              <div style={{ fontSize: 13.5 }}>
                <strong>Role:</strong> {cred.targetRole}
                <br />
                <strong>Issued:</strong> {new Date(cred.assessmentDate).toLocaleDateString()}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {(cred.competenciesDemonstrated || []).map((c) => (
                  <span key={c} className="badge badge-accent">{c}</span>
                ))}
              </div>
              <Link to={cred.verificationUrl} className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }}>
                <ExternalLink size={13} /> Open Public Verification Page
              </Link>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
