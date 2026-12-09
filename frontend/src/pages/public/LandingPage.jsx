import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Code2, ShieldCheck, BarChart3, Award } from 'lucide-react';
import PublicLayout from '../../components/PublicLayout';

export default function LandingPage() {
  return (
    <PublicLayout>
      <section className="public-container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: 32,
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <span className="badge badge-accent" style={{ alignSelf: 'flex-start' }}>
              Evidence-First Skill Verification
            </span>
            <h1 style={{ fontSize: 'clamp(28px, 4vw, 44px)', fontWeight: 800, lineHeight: 1.12, letterSpacing: '-0.03em' }}>
              Prove your engineering skills through real code, not resume buzzwords.
            </h1>
            <p style={{ fontSize: 16, color: 'var(--ink-secondary)', maxWidth: 560 }}>
              SkillShadow separates claimed skills from demonstrated abilities. Candidates learn through role-aligned roadmaps, pass real sandboxed coding assignments, and build verifiable portfolios. Recruiters evaluate actual evidence.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/register" className="btn btn-primary">
                Start as Candidate or Recruiter <ArrowRight size={16} />
              </Link>
              <Link to="/verify" className="btn btn-secondary">
                Verify a Credential
              </Link>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontWeight: 700, fontSize: 15 }}>How SkillShadow Verifies Competency</div>
            <div className="card-subtle" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <CheckCircle2 size={18} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>Claimed vs. Practiced vs. Demonstrated</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  Resume uploads never auto-verify skills. Only passed practical tests earn demonstrated status.
                </div>
              </div>
            </div>
            <div className="card-subtle" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <Code2 size={18} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>Monaco Workspace & Deterministic Rubrics</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  100-point rubric calculated deterministically from automated test passes, static checks, and written explanations.
                </div>
              </div>
            </div>
            <div className="card-subtle" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <ShieldCheck size={18} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>Candidate-Controlled Privacy & Explainable AI</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  Explicit AI consent, recruiter visibility controls, and evidence-linked interview assistance with zero automated rejection.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid-3" style={{ marginTop: 48 }}>
          <div className="card">
            <BarChart3 size={20} color="var(--accent)" />
            <h3 style={{ fontSize: 16, fontWeight: 700, marginTop: 10 }}>Competency Skill-Gap Engine</h3>
            <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginTop: 6 }}>
              Maps your verified work against Junior MERN Stack, Frontend, Backend, and Full-Stack competency frameworks.
            </p>
          </div>
          <div className="card">
            <Code2 size={20} color="var(--accent)" />
            <h3 style={{ fontSize: 16, fontWeight: 700, marginTop: 10 }}>Practical Coding & AI Tutor</h3>
            <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginTop: 6 }}>
              Get contextual guidance in Learn, Hint, or Code Review mode powered by Gemini with OpenRouter fallback.
            </p>
          </div>
          <div className="card">
            <Award size={20} color="var(--accent)" />
            <h3 style={{ fontSize: 16, fontWeight: 700, marginTop: 10 }}>Verifiable SkillShadow Credentials</h3>
            <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginTop: 6 }}>
              Generate tamper-evident SkillShadow credential IDs linked directly to your underlying assessment evidence.
            </p>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
