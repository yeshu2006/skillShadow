import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/PublicLayout';

const STEPS = [
  {
    step: '01',
    title: 'Onboard & Select Target Role',
    desc: 'Upload a PDF/DOCX resume or enter your background manually. Select your target track (such as Junior MERN Stack Developer).',
  },
  {
    step: '02',
    title: 'Run Deterministic Skill-Gap Analysis',
    desc: 'Compare your claimed and demonstrated competencies against the role framework to see exact gaps and priority next steps.',
  },
  {
    step: '03',
    title: 'Follow Personalized Roadmap & AI Tutor',
    desc: 'Study structured modules with free curated resources and ask the contextual AI tutor in Learn, Hint, or Review mode.',
  },
  {
    step: '04',
    title: 'Complete Practical Assignments & Verify',
    desc: 'Implement real solutions in Monaco Editor, run automated sandbox tests, earn 100-point rubric evaluations, and issue verifiable credentials.',
  },
];

export default function HowItWorksPage() {
  return (
    <PublicLayout>
      <section className="public-container">
        <div style={{ maxWidth: 680, marginBottom: 32 }}>
          <span className="badge badge-accent">Workflow</span>
          <h1 style={{ fontSize: 32, fontWeight: 800, marginTop: 10 }}>How SkillShadow Works</h1>
          <p style={{ color: 'var(--ink-muted)', marginTop: 8 }}>
            From initial skill discovery to recruiter-ready verified evidence in four clear stages.
          </p>
        </div>

        <div className="grid-2">
          {STEPS.map((s) => (
            <div key={s.step} className="card">
              <span className="badge badge-accent">Step {s.step}</span>
              <h3 style={{ fontSize: 17, fontWeight: 700, marginTop: 10 }}>{s.title}</h3>
              <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginTop: 6 }}>{s.desc}</p>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 32, display: 'flex', gap: 12 }}>
          <Link to="/register" className="btn btn-primary">
            Get Started
          </Link>
          <Link to="/verify" className="btn btn-secondary">
            Verify a Credential
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
