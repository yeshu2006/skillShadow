import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { Play, Save, Send, CheckCircle2, XCircle, Info } from 'lucide-react';
import AppShell from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';
import { getSandboxCapabilities, runJavaScriptTestsInSandbox } from '../../utils/sandboxRunner';

export default function CodingWorkspacePage() {
  const { assignmentId } = useParams();
  const navigate = useNavigate();
  const { notify } = useAuth();

  const [assignments, setAssignments] = useState([]);
  const [selectedId, setSelectedId] = useState(assignmentId || '');
  const [assignment, setAssignment] = useState(null);

  useEffect(() => {
    if (assignmentId) {
      setSelectedId(assignmentId);
    }
  }, [assignmentId]);
  const [submissions, setSubmissions] = useState([]);
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [writtenAnswers, setWrittenAnswers] = useState({});
  const [sandboxReport, setSandboxReport] = useState(null);
  const [runningTests, setRunningTests] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const capabilities = getSandboxCapabilities();

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/learning/assignments');
        const list = data.assignments || [];
        setAssignments(list);
        if (!selectedId && list.length > 0) {
          setSelectedId(list[0]._id);
        }
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load assignments.'));
      }
    })();
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    (async () => {
      try {
        const { data } = await api.get(`/learning/assignments/${selectedId}`);
        if (!active) return;
        setAssignment(data.assignment);
        setSubmissions(data.submissions || []);
        const latestDraft = data.submissions?.[0];
        setCode(latestDraft?.code || data.assignment.starterCode || '');
        const initialAnswers = {};
        for (const q of data.assignment.writtenQuestions || []) {
          const prev = latestDraft?.writtenAnswers?.find((w) => w.questionId === q.id);
          initialAnswers[q.id] = prev?.answer || '';
        }
        setWrittenAnswers(initialAnswers);
        setSandboxReport(null);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Could not load assignment workspace.'));
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedId]);

  const handleRunTests = async () => {
    if (!assignment) return;
    setRunningTests(true);
    setError('');
    try {
      const report = await runJavaScriptTestsInSandbox({
        code,
        testSuiteCode: assignment.testSuiteCode,
      });
      setSandboxReport(report);
      if (report.executed) {
        notify(`Sandbox ran: ${report.passed}/${report.total} tests passed`, report.passed === report.total ? 'success' : 'default');
      }
    } finally {
      setRunningTests(false);
    }
  };

  const buildPayload = (status) => ({
    assignmentId: assignment._id,
    code,
    language,
    writtenAnswers: (assignment.writtenQuestions || []).map((q) => ({
      questionId: q.id,
      prompt: q.prompt,
      answer: writtenAnswers[q.id] || '',
    })),
    executionEnvironment: sandboxReport?.executed ? sandboxReport.environment : 'not-executed',
    testsExecuted: Boolean(sandboxReport?.executed),
    testResults: sandboxReport?.executed
      ? {
          passed: sandboxReport.passed,
          total: sandboxReport.total,
          cases: sandboxReport.cases,
        }
      : { passed: 0, total: 0, cases: [] },
    assistanceUsed: 'none',
    status,
  });

  const handleSaveDraft = async () => {
    if (!assignment) return;
    setError('');
    try {
      const { data } = await api.post('/learning/submissions', buildPayload('draft'));
      setSubmissions((prev) => [data.submission, ...prev]);
      notify('Code draft saved to MongoDB', 'success');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save draft.'));
    }
  };

  const handleSubmitAndEvaluate = async () => {
    if (!assignment) return;
    setError('');
    setSubmitting(true);
    try {
      let currentReport = sandboxReport;
      if (!currentReport && assignment.testSuiteCode) {
        currentReport = await runJavaScriptTestsInSandbox({
          code,
          testSuiteCode: assignment.testSuiteCode,
        });
        setSandboxReport(currentReport);
      }

      const subPayload = {
        ...buildPayload('submitted'),
        executionEnvironment: currentReport?.executed ? currentReport.environment : 'not-executed',
        testsExecuted: Boolean(currentReport?.executed),
        testResults: currentReport?.executed
          ? { passed: currentReport.passed, total: currentReport.total, cases: currentReport.cases }
          : { passed: 0, total: 0, cases: [] },
      };

      const subRes = await api.post('/learning/submissions', subPayload);
      const evalRes = await api.post('/assessments/evaluate', {
        submissionId: subRes.data.submission._id,
      });

      notify(`Assessment evaluated: ${evalRes.data.assessment.totalScore}/100`, 'success');
      navigate(`/candidate/assessments/${evalRes.data.assessment._id}`);
    } catch (err) {
      setError(getErrorMessage(err, 'Submission or evaluation failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Practical Coding Workspace"
      subtitle={assignment ? `${assignment.title} (${assignment.competencyName})` : 'Select an assignment'}
      actions={
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select
            className="select"
            style={{ width: 240, padding: '6px 10px' }}
            value={selectedId}
            onChange={(e) => navigate(`/candidate/workspace/${e.target.value}`)}
          >
            {assignments.map((a) => (
              <option key={a._id} value={a._id}>{a.title}</option>
            ))}
          </select>
        </div>
      }
    >
      <div className="alert">
        <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
        <span>
          <strong>Sandbox Runtime:</strong> {capabilities.fallbackNotice} Monaco Editor provides code editing only; tests run inside an isolated browser Web Worker (or optional Judge0 CE if configured), never inside the Express server.
        </span>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {assignment && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">{assignment.title}</div>
                  <div className="card-subtitle">
                    Passing Score: {assignment.passingScore}/100 • {assignment.difficulty}
                  </div>
                </div>
                <span className="badge badge-accent">{assignment.competencyName}</span>
              </div>
              <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)', marginBottom: 12 }}>
                {assignment.description}
              </p>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 6 }}>Requirements</div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {(assignment.requirements || []).map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>

            {(assignment.writtenQuestions || []).length > 0 && (
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="card-title">Written Explanation Questions (20% of Rubric)</div>
                {assignment.writtenQuestions.map((q) => (
                  <div key={q.id} className="form-group">
                    <label className="form-label">{q.prompt}</label>
                    <textarea
                      className="textarea"
                      rows={3}
                      value={writtenAnswers[q.id] || ''}
                      onChange={(e) => setWrittenAnswers({ ...writtenAnswers, [q.id]: e.target.value })}
                      placeholder="Explain your engineering reasoning..."
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="card">
              <div className="card-title" style={{ marginBottom: 8 }}>Previous Submissions ({submissions.length})</div>
              {submissions.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>No submissions for this assignment yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {submissions.slice(0, 5).map((s) => (
                    <div
                      key={s._id}
                      className="card-subtle"
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}
                    >
                      <span>
                        Attempt #{s.attemptNumber} ({s.status}) •{' '}
                        {s.testsExecuted ? `${s.testResults?.passed}/${s.testResults?.total} tests` : 'Unexecuted'}
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setCode(s.code)}
                      >
                        Load Code
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div
                style={{
                  padding: '10px 14px',
                  borderBottom: '1px solid var(--border-default)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <select
                    className="select"
                    style={{ width: 130, padding: '5px 8px', fontSize: 12.5 }}
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                  >
                    <option value="javascript">JavaScript</option>
                  </select>
                  <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Monaco Editor</span>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleRunTests} disabled={runningTests}>
                    <Play size={13} /> {runningTests ? 'Running...' : 'Run Tests'}
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleSaveDraft}>
                    <Save size={13} /> Save Draft
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={handleSubmitAndEvaluate} disabled={submitting}>
                    <Send size={13} /> {submitting ? 'Evaluating...' : 'Submit & Evaluate'}
                  </button>
                </div>
              </div>

              <Editor
                height="410px"
                language={language}
                value={code}
                onChange={(val) => setCode(val || '')}
                options={{
                  minimap: { enabled: false },
                  fontSize: 13.5,
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                }}
              />
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div className="card-title">Automated Test Results</div>
              </div>

              {!sandboxReport ? (
                <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                  Click <strong>Run Tests</strong> to execute the assignment test suite in the isolated browser sandbox.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className={`badge ${sandboxReport.passed === sandboxReport.total && sandboxReport.total > 0 ? 'badge-success' : 'badge-warning'}`}>
                      {sandboxReport.passed}/{sandboxReport.total} Passed ({sandboxReport.environment})
                    </span>
                  </div>
                  {(sandboxReport.cases || []).map((c) => (
                    <div
                      key={c.id}
                      className="card-subtle"
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: 13 }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {c.passed ? <CheckCircle2 size={14} color="var(--success)" /> : <XCircle size={14} color="var(--danger)" />}
                        {c.name}
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{c.message}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
