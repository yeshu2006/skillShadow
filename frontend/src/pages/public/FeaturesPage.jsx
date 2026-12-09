import React from 'react';
import { Link } from 'react-router-dom';
import { Code2, FileSearch, GitBranch, Users, Shield, Bot } from 'lucide-react';
import PublicLayout from '../../components/PublicLayout';

const FEATURES = [
  {
    icon: FileSearch,
    title: 'Resume Extraction & Verification',
    desc: 'Upload PDF or DOCX resumes or enter details manually. Skills are marked as claimed until proven in code.',
  },
  {
    icon: Code2,
    title: 'Monaco Coding Workspace & Sandbox',
    desc: 'Write JavaScript solutions, run automated unit tests in an isolated Web Worker sandbox, and submit written design explanations.',
  },
  {
    icon: Bot,
    title: '3-Mode Contextual AI Tutor',
    desc: 'Switch between Learn, Hint (no spoilers), and Review modes backed by Gemini 2.5 Flash and OpenRouter fallback.',
  },
  {
    icon: GitBranch,
    title: 'Skill Evidence Graph',
    desc: 'Every demonstrated competency links directly to the module, assignment, submission attempt, test results, and score.',
  },
  {
    icon: Users,
    title: 'Recruiter Evidence & Comparison',
    desc: 'Compare 2–3 authorized candidates side by side with clear notices when assessments are not directly comparable.',
  },
  {
    icon: Shield,
    title: 'Consent & Privacy Controls',
    desc: 'Candidates control recruiter visibility, code-sharing permissions, and external AI processing consent at all times.',
  },
];

export default function FeaturesPage() {
  return (
    <PublicLayout>
      <section className="public-container">
        <div style={{ maxWidth: 680, marginBottom: 32 }}>
          <span className="badge badge-accent">Platform Capabilities</span>
          <h1 style={{ fontSize: 32, fontWeight: 800, marginTop: 10 }}>
            Built for transparent skill development and hiring
          </h1>
          <p style={{ color: 'var(--ink-muted)', marginTop: 8 }}>
            Every metric on SkillShadow comes from persisted database records, deterministic rubrics, and real sandbox execution.
          </p>
        </div>

        <div className="grid-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="card">
                <Icon size={20} color="var(--accent)" />
                <h3 style={{ fontSize: 16, fontWeight: 700, marginTop: 10 }}>{f.title}</h3>
                <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginTop: 6 }}>{f.desc}</p>
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: 32 }}>
          <Link to="/register" className="btn btn-primary">
            Create Your Free Account
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
