import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Sparkles, ArrowRight, CheckCircle2, PlayCircle } from 'lucide-react';
import AppShell from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';

export default function LearningRoadmapPage() {
  const { notify } = useAuth();
  const [roadmap, setRoadmap] = useState(null);
  const [guidance, setGuidance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState('');

  const loadRoadmap = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/candidates/roadmap');
      setRoadmap(data.roadmap);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load roadmap.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoadmap();
  }, []);

  const handleRegenerate = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/candidates/roadmap', {});
      setRoadmap(data.roadmap);
      notify('Learning roadmap updated from your latest skill gaps', 'success');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not regenerate roadmap.'));
    } finally {
      setLoading(false);
    }
  };

  const handleAIGuidance = async () => {
    setAiLoading(true);
    setError('');
    try {
      const { data } = await api.post('/ai/roadmap', {});
      setRoadmap(data.roadmap);
      setGuidance({ ...data.guidance, meta: data.aiMeta });
      notify('AI study guidance added to your roadmap', 'success');
    } catch (err) {
      setError(getErrorMessage(err, 'AI roadmap guidance unavailable.'));
    } finally {
      setAiLoading(false);
    }
  };

  const handleStatusChange = async (moduleId, status) => {
    try {
      const { data } = await api.put('/candidates/roadmap/progress', { moduleId, status });
      setRoadmap(data.roadmap);
      notify(`Module marked ${status.replace('_', ' ')}`, 'success');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update progress.'));
    }
  };

  return (
    <AppShell
      title="Personalized Learning Roadmap"
      subtitle="Modules ordered deterministically by your current skill gaps"
      actions={
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleRegenerate} disabled={loading}>
            <RefreshCw size={13} /> Regenerate Roadmap
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleAIGuidance} disabled={aiLoading}>
            <Sparkles size={13} /> {aiLoading ? 'Generating...' : 'AI Study Tips'}
          </button>
        </div>
      }
    >
      {error && <div className="alert alert-danger">{error}</div>}

      {loading && !roadmap ? (
        <div className="card">Loading personalized roadmap...</div>
      ) : (
        roadmap && (
          <>
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <div>
                  <div className="card-title">{roadmap.targetRole} Track</div>
                  <div className="card-subtitle">
                    Pace: {roadmap.learningPace || 'Standard'} • Experience: {roadmap.experienceLevel || 'Fresher'}
                  </div>
                </div>
                <span className="badge badge-accent">{roadmap.progressPercent}% Complete</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${roadmap.progressPercent}%` }} />
              </div>
              {(guidance?.roadmapSummary || roadmap.aiSummary) && (
                <div className="card-subtle" style={{ marginTop: 12, fontSize: 13 }}>
                  <strong>AI Study Guidance:</strong> {guidance?.roadmapSummary || roadmap.aiSummary}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {(roadmap.modules || []).map((entry) => {
                const modObj = entry.moduleId;
                const modId = modObj?._id || entry.moduleId;
                return (
                  <div key={modId} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 240 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span className="badge">#{entry.order}</span>
                        <span style={{ fontWeight: 700, fontSize: 15 }}>{entry.title}</span>
                        <span
                          className={`badge ${
                            entry.status === 'completed'
                              ? 'badge-success'
                              : entry.status === 'in_progress'
                                ? 'badge-blue'
                                : ''
                          }`}
                        >
                          {entry.status === 'completed' && <CheckCircle2 size={12} />}
                          {entry.status === 'in_progress' && <PlayCircle size={12} />}
                          {entry.status.replace('_', ' ')}
                        </span>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 4 }}>
                        Competency: <strong>{entry.competencyName}</strong> • {entry.priorityReason}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {entry.status === 'not_started' && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleStatusChange(modId, 'in_progress')}
                        >
                          Start Module
                        </button>
                      )}
                      {entry.status === 'in_progress' && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleStatusChange(modId, 'completed')}
                        >
                          Mark Complete
                        </button>
                      )}
                      <Link to={`/candidate/modules/${modId}`} className="btn btn-primary btn-sm">
                        Open Module <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )
      )}
    </AppShell>
  );
}
