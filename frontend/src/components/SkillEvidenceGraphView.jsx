import React from 'react';
import { CheckCircle2, AlertTriangle, Code2, BookOpen, User } from 'lucide-react';

export default function SkillEvidenceGraphView({ graph }) {
  const evidenceList = graph?.evidenceList || [];
  const nodes = graph?.nodes || [];

  if (evidenceList.length === 0) {
    return (
      <div className="card-subtle" style={{ textAlign: 'center', padding: 28 }}>
        <p style={{ fontWeight: 600, marginBottom: 6 }}>No Verified Skill Evidence Recorded Yet</p>
        <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
          Complete a practical coding assignment and run automated tests to build your Skill Evidence Graph.
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card-subtle" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <span className="badge badge-accent">
          <User size={12} /> Candidate
        </span>
        <span style={{ color: 'var(--ink-muted)' }}>→</span>
        <span className="badge badge-blue">
          Skills ({nodes.filter((n) => n.type === 'skill').length})
        </span>
        <span style={{ color: 'var(--ink-muted)' }}>→</span>
        <span className="badge">
          <BookOpen size={12} /> Learning Modules ({nodes.filter((n) => n.type === 'module').length})
        </span>
        <span style={{ color: 'var(--ink-muted)' }}>→</span>
        <span className="badge badge-success">
          <Code2 size={12} /> Verified Submissions ({evidenceList.length})
        </span>
      </div>

      <div className="grid-2">
        {evidenceList.map((ev) => (
          <div key={ev._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{ev.skillName}</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  Assignment: {ev.assignmentId?.title || ev.projectTitle}
                </div>
              </div>
              <span
                className={`badge ${
                  ev.verificationStatus === 'verified'
                    ? 'badge-success'
                    : ev.verificationStatus === 'partial'
                      ? 'badge-warning'
                      : 'badge-danger'
                }`}
              >
                {ev.verificationStatus === 'verified' ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
                {ev.verificationStatus}
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 12.5 }}>
              <span className="badge">Score: {ev.score}/{ev.maxScore}</span>
              <span className="badge">
                Tests: {ev.testResultsSummary?.executed ? `${ev.testResultsSummary.passed}/${ev.testResultsSummary.total} passed` : 'Not executed'}
              </span>
              <span className="badge">Assistance: {ev.assistanceLevel || 'none'}</span>
            </div>

            <div style={{ fontSize: 12, color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}>
              Ref: {ev.evidenceReference}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
