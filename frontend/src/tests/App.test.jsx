import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import App from '../App';
import { getSandboxCapabilities } from '../utils/sandboxRunner';

vi.mock('../services/api', () => ({
  getStoredToken: () => '',
  setStoredToken: vi.fn(),
  getErrorMessage: (e, fb) => e?.message || fb,
  api: {
    get: vi.fn().mockRejectedValue(new Error('Not logged in')),
    post: vi.fn().mockRejectedValue(new Error('Mocked')),
    interceptors: { request: { use: vi.fn() } },
  },
}));

describe('SkillShadow Frontend Routing & Sandbox Capabilities', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/');
  });

  it('renders public landing page with SkillShadow branding and orange CTA', () => {
    render(<App />);
    expect(screen.getByText(/Prove your engineering skills through real code/i)).toBeInTheDocument();
    expect(screen.getByText(/Verify a Credential/i)).toBeInTheDocument();
  });

  it('switches registration form dynamically between Candidate and Recruiter fields', () => {
    window.history.pushState({}, '', '/register');
    render(<App />);
    expect(screen.queryByLabelText(/Company Name/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Recruiter' }));
    expect(screen.getByLabelText(/Company Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Professional Email/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated users from protected candidate dashboard to login', () => {
    window.history.pushState({}, '', '/candidate/dashboard');
    render(<App />);
    expect(screen.getByText(/Sign in to SkillShadow/i)).toBeInTheDocument();
  });

  it('shows Easy Demo Sign-In options for seeded candidate and recruiter on Login page', () => {
    window.history.pushState({}, '', '/login');
    render(<App />);
    expect(screen.getByText(/Easy Demo Sign-In/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign in as Candidate/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign in as Recruiter/i })).toBeInTheDocument();
  });

  it('reports sandbox fallback notice cleanly when crossOriginIsolated is false', () => {
    const caps = getSandboxCapabilities();
    expect(caps.fallbackNotice).toMatch(/WebContainers|Web Worker/i);
  });
});
