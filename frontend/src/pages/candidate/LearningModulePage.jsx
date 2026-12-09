import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookOpen, Code2, ExternalLink, CheckSquare } from 'lucide-react';
import AppShell from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';

export default function LearningModulePage() {
  const { id } = useParams();
  const { notify } = useAuth();
  const [moduleDoc, setModuleDoc] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [completedTasks, setCompletedTasks] = useState([]);
  const [status, setStatus] = useState('not_started');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [modRes, roadRes] = await Promise.all([
          api.get(`/learning/modules/${id}`),
          api.get('/candidates/roadmap'),
        ]);
        if (!active) return;
        setModuleDoc(modRes.data.module);
        setAssignments(modRes.data.assignments || []);
        const entry = roadRes.data.roadmap?.modules?.find(
          (m) => String(m.moduleId?._id || m.moduleId) === String(id)
        );
        if (entry) {
          setStatus(entry.status);
          setCompletedTasks(entry.completedTaskIds || []);
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Failed to load learning module.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const toggleTask = async (taskId) => {
    const next = completedTasks.includes(taskId)
      ? completedTasks.filter((t) => t !== taskId)
      : [...completedTasks, taskId];
    setCompletedTasks(next);
    try {
      await api.put('/candidates/roadmap/progress', {
        moduleId: id,
        status: status === 'not_started' ? 'in_progress' : status,
        completedTaskIds: next,
      });
      if (status === 'not_started') setStatus('in_progress');
      notify('Activity progress saved', 'success');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const updateModuleStatus = async (nextStatus) => {
    try {
      await api.put('/candidates/roadmap/progress', {
        moduleId: id,
        status: nextStatus,
        completedTaskIds: completedTasks,
      });
      setStatus(nextStatus);
      notify(`Module marked ${nextStatus.replace('_', ' ')}`, 'success');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <AppShell
      title={moduleDoc?.title || 'Learning Module'}
      subtitle={moduleDoc ? `${moduleDoc.competencyName} • ${moduleDoc.difficulty} • ~${moduleDoc.estimatedHours} hrs` : ''}
    >
      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <div className="card">Loading module details...</div>
      ) : (
        moduleDoc && (
          <>
            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <p style={{ fontSize: 14, color: 'var(--ink-secondary)', maxWidth: 740 }}>{moduleDoc.summary}</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <span className="badge badge-accent">{status.replace('_', ' ')}</span>
                {status !== 'completed' && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => updateModuleStatus('completed')}>
                    Mark Module Complete
                  </button>
                )}
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <div className="card-title" style={{ marginBottom: 10 }}>Learning Objectives</div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {(moduleDoc.learningObjectives || []).map((obj, i) => <li key={i}>{obj}</li>)}
                </ul>
                <div style={{ fontWeight: 600, fontSize: 13, marginTop: 14, marginBottom: 6 }}>Key Concepts</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {(moduleDoc.concepts || []).map((c) => <span key={c} className="badge">{c}</span>)}
                </div>
              </div>

              <div className="card">
                <div className="card-title" style={{ marginBottom: 10 }}>Free Learning Resources</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {(moduleDoc.resources || []).map((res, i) => (
                    <a
                      key={i}
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="card-subtle"
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13.5 }}>{res.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{res.provider} • {res.type}</div>
                      </div>
                      <ExternalLink size={15} color="var(--accent)" />
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <div className="card-title" style={{ marginBottom: 10 }}>
                  <CheckSquare size={15} /> Practical Activities
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {(moduleDoc.practicalTasks || []).map((task) => {
                    const checked = completedTasks.includes(task.id);
                    return (
                      <label
                        key={task.id}
                        className="card-subtle"
                        style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTask(task.id)}
                          style={{ marginTop: 3 }}
                        />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13.5 }}>{task.title}</div>
                          <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>{task.description}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="card">
                <div className="card-title" style={{ marginBottom: 10 }}>
                  <BookOpen size={15} /> Assessment Criteria & Linked Assignments
                </div>
                <ul style={{ margin: '0 0 14px', paddingLeft: 18, fontSize: 13 }}>
                  {(moduleDoc.assessmentCriteria || []).map((c, i) => <li key={i}>{c}</li>)}
                </ul>
                {assignments.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {assignments.map((a) => (
                      <div key={a._id} className="card-subtle" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13.5 }}>{a.title}</div>
                          <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{a.difficulty} • {a.estimatedMinutes} mins</div>
                        </div>
                        <Link to={`/candidate/workspace/${a._id}`} className="btn btn-primary btn-sm">
                          <Code2 size={13} /> Solve Assignment
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <Link to="/candidate/assignments" className="btn btn-secondary btn-sm">
                    Browse All Practical Assignments
                  </Link>
                )}
              </div>
            </div>
          </>
        )
      )}
    </AppShell>
  );
}
