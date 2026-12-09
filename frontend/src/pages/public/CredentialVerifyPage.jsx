import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Award, CheckCircle2, Search, ShieldAlert } from 'lucide-react';
import PublicLayout from '../../components/PublicLayout';
import { api, getErrorMessage } from '../../services/api';

export default function CredentialVerifyPage() {
  const { credentialId: paramId } = useParams();
  const navigate = useNavigate();
  const [queryId, setQueryId] = useState(paramId || '');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const verifyId = async (idToVerify) => {
    const clean = String(idToVerify || '').trim();
    if (!clean) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const { data } = await api.get(`/credentials/${encodeURIComponent(clean)}/verify`);
      setResult(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Credential could not be verified.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramId) {
      setQueryId(paramId);
      verifyId(paramId);
    }
  }, [paramId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!queryId.trim()) return;
    navigate(`/verify/${encodeURIComponent(queryId.trim())}`);
  };

  return (
    <PublicLayout>
      <section className="public-container" style={{ maxWidth: 820 }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <span className="badge badge-accent">Public Verification</span>
            <h1 style={{ fontSize: 24, fontWeight: 800, marginTop: 8 }}>
              Verify a SkillShadow Credential
            </h1>
            <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginTop: 4 }}>
              Enter a SkillShadow credential ID (e.g., SS-CRED-XXXXXXXX) to inspect verified competencies and assessment evidence.
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              type="text"
              className="input"
              style={{ flex: 1, minWidth: 220 }}
              placeholder="Enter Credential ID (e.g. SS-CRED-A1B2C3D4)"
              value={queryId}
              onChange={(e) => setQueryId(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Search size={15} /> {loading ? 'Verifying...' : 'Verify'}
            </button>
          </form>

          {error && (
            <div className="alert alert-danger">
              <ShieldAlert size={18} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {result?.credential && (
            <div className="card-subtle" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Award size={22} color="var(--accent)" />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>{result.credential.candidateName}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                      Target Role: {result.credential.targetRole}
                    </div>
                  </div>
                </div>
                <span className={`badge ${result.verified ? 'badge-success' : 'badge-danger'}`}>
                  <CheckCircle2 size={13} />
                  {result.verified ? 'Verified SkillShadow Credential' : 'Revoked'}
                </span>
              </div>

              <div style={{ fontSize: 13 }}>
                <strong>Credential ID:</strong>{' '}
                <span style={{ fontFamily: 'var(--font-mono)' }}>{result.credential.credentialId}</span>
                <br />
                <strong>Issued Date:</strong> {new Date(result.credential.assessmentDate).toLocaleDateString()}
                <br />
                <strong>Methodology:</strong> {result.credential.assessmentMethodology}
              </div>

              <div>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Competencies Demonstrated</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {result.credential.competenciesDemonstrated.map((c) => (
                    <span key={c} className="badge badge-accent">
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Supporting Practical Assessments</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {result.credential.relevantAssessments.map((a, i) => (
                    <div
                      key={i}
                      style={{
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 8,
                        padding: '10px 12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 8,
                        fontSize: 13,
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>{a.assignmentTitle}</span>
                      <span>
                        Score: <strong>{a.score}/100</strong> • Automated Tests: {a.testsPassed}/{a.testsTotal} passed
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="alert alert-warning" style={{ fontSize: 12.5 }}>
                <span>{result.credential.issuerNotice}</span>
              </div>
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
