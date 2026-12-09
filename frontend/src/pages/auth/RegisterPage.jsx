import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import PublicLayout from '../../components/PublicLayout';
import { useAuth } from '../../context/AuthContext';

export default function RegisterPage() {
  const { register, getErrorMessage } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('candidate');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('Software & Technology');
  const [roleTitle, setRoleTitle] = useState('Technical Recruiter');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        name,
        email,
        password,
        role,
        ...(role === 'recruiter' ? { companyName, industry, roleTitle } : {}),
      };
      const data = await register(payload);
      navigate(data.user.role === 'recruiter' ? '/recruiter/dashboard' : '/candidate/onboarding', {
        replace: true,
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="public-container" style={{ maxWidth: 520 }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800 }}>Create your SkillShadow account</h1>
            <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginTop: 4 }}>
              Choose your role to start verifying skills or evaluating evidence.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <button
              type="button"
              className={`btn ${role === 'candidate' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setRole('candidate')}
            >
              Candidate
            </button>
            <button
              type="button"
              className={`btn ${role === 'recruiter' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setRole('recruiter')}
            >
              Recruiter
            </button>
          </div>

          {error && <div className="alert alert-danger">{error}</div>}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-name">Full Name</label>
              <input
                id="reg-name"
                type="text"
                className="input"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={role === 'recruiter' ? 'Elena Vance' : 'Priya Sharma'}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">
                {role === 'recruiter' ? 'Professional Email' : 'Email'}
              </label>
              <input
                id="reg-email"
                type="email"
                className="input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={role === 'recruiter' ? 'elena@company.com' : 'priya@example.com'}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-password">
                Password (min 8 chars, include letters & numbers)
              </label>
              <input
                id="reg-password"
                type="password"
                className="input"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
              />
            </div>

            {role === 'recruiter' && (
              <>
                <div className="form-group">
                  <label className="form-label" htmlFor="reg-company">Company Name</label>
                  <input
                    id="reg-company"
                    type="text"
                    className="input"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="TechNova Solutions"
                  />
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-title">Your Role Title</label>
                    <input
                      id="reg-title"
                      type="text"
                      className="input"
                      value={roleTitle}
                      onChange={(e) => setRoleTitle(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="reg-industry">Industry</label>
                    <input
                      id="reg-industry"
                      type="text"
                      className="input"
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                    />
                  </div>
                </div>
              </>
            )}

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <UserPlus size={15} /> {submitting ? 'Creating account...' : `Register as ${role === 'recruiter' ? 'Recruiter' : 'Candidate'}`}
            </button>
          </form>

          <p style={{ fontSize: 13, color: 'var(--ink-muted)', textAlign: 'center' }}>
            Already registered?{' '}
            <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>
              Log in
            </Link>
          </p>
        </div>
      </section>
    </PublicLayout>
  );
}
