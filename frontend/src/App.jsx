import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import ToastContainer from './components/ToastContainer';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import FeaturesPage from './pages/public/FeaturesPage';
import HowItWorksPage from './pages/public/HowItWorksPage';
import CredentialVerifyPage from './pages/public/CredentialVerifyPage';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Candidate Pages
import CandidateDashboardPage from './pages/candidate/CandidateDashboardPage';
import CandidateOnboardingPage from './pages/candidate/CandidateOnboardingPage';
import CandidateProfilePage from './pages/candidate/CandidateProfilePage';
import CareerGoalsPage from './pages/candidate/CareerGoalsPage';
import SkillGapPage from './pages/candidate/SkillGapPage';
import LearningRoadmapPage from './pages/candidate/LearningRoadmapPage';
import LearningModulePage from './pages/candidate/LearningModulePage';
import AssignmentsPage from './pages/candidate/AssignmentsPage';
import CodingWorkspacePage from './pages/candidate/CodingWorkspacePage';
import AssessmentResultsPage from './pages/candidate/AssessmentResultsPage';
import EvidencePortfolioPage from './pages/candidate/EvidencePortfolioPage';
import CredentialsPage from './pages/candidate/CredentialsPage';
import CandidateJobsPage from './pages/candidate/CandidateJobsPage';
import CandidateSettingsPage from './pages/candidate/CandidateSettingsPage';

// Recruiter Pages
import RecruiterDashboardPage from './pages/recruiter/RecruiterDashboardPage';
import CompanyProfilePage from './pages/recruiter/CompanyProfilePage';
import RecruiterJobsPage from './pages/recruiter/RecruiterJobsPage';
import JobFormPage from './pages/recruiter/JobFormPage';
import RecruiterAssessmentsPage from './pages/recruiter/RecruiterAssessmentsPage';
import CandidateDirectoryPage from './pages/recruiter/CandidateDirectoryPage';
import CandidateEvidencePage from './pages/recruiter/CandidateEvidencePage';
import CandidateComparisonPage from './pages/recruiter/CandidateComparisonPage';
import ApplicationPipelinePage from './pages/recruiter/ApplicationPipelinePage';
import RecruiterSettingsPage from './pages/recruiter/RecruiterSettingsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/verify" element={<CredentialVerifyPage />} />
          <Route path="/verify/:credentialId" element={<CredentialVerifyPage />} />

          {/* Auth */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Candidate */}
          <Route path="/candidate/dashboard" element={<ProtectedRoute allowedRoles={['candidate']}><CandidateDashboardPage /></ProtectedRoute>} />
          <Route path="/candidate/onboarding" element={<ProtectedRoute allowedRoles={['candidate']}><CandidateOnboardingPage /></ProtectedRoute>} />
          <Route path="/candidate/profile" element={<ProtectedRoute allowedRoles={['candidate']}><CandidateProfilePage /></ProtectedRoute>} />
          <Route path="/candidate/career-goals" element={<ProtectedRoute allowedRoles={['candidate']}><CareerGoalsPage /></ProtectedRoute>} />
          <Route path="/candidate/skill-gap" element={<ProtectedRoute allowedRoles={['candidate']}><SkillGapPage /></ProtectedRoute>} />
          <Route path="/candidate/roadmap" element={<ProtectedRoute allowedRoles={['candidate']}><LearningRoadmapPage /></ProtectedRoute>} />
          <Route path="/candidate/modules/:id" element={<ProtectedRoute allowedRoles={['candidate']}><LearningModulePage /></ProtectedRoute>} />
          <Route path="/candidate/assignments" element={<ProtectedRoute allowedRoles={['candidate']}><AssignmentsPage /></ProtectedRoute>} />
          <Route path="/candidate/workspace" element={<ProtectedRoute allowedRoles={['candidate']}><CodingWorkspacePage /></ProtectedRoute>} />
          <Route path="/candidate/workspace/:assignmentId" element={<ProtectedRoute allowedRoles={['candidate']}><CodingWorkspacePage /></ProtectedRoute>} />
          <Route path="/candidate/assessments" element={<ProtectedRoute allowedRoles={['candidate']}><AssessmentResultsPage /></ProtectedRoute>} />
          <Route path="/candidate/assessments/:id" element={<ProtectedRoute allowedRoles={['candidate']}><AssessmentResultsPage /></ProtectedRoute>} />
          <Route path="/candidate/portfolio" element={<ProtectedRoute allowedRoles={['candidate']}><EvidencePortfolioPage /></ProtectedRoute>} />
          <Route path="/candidate/credentials" element={<ProtectedRoute allowedRoles={['candidate']}><CredentialsPage /></ProtectedRoute>} />
          <Route path="/candidate/jobs" element={<ProtectedRoute allowedRoles={['candidate']}><CandidateJobsPage /></ProtectedRoute>} />
          <Route path="/candidate/settings" element={<ProtectedRoute allowedRoles={['candidate']}><CandidateSettingsPage /></ProtectedRoute>} />

          {/* Recruiter */}
          <Route path="/recruiter/dashboard" element={<ProtectedRoute allowedRoles={['recruiter']}><RecruiterDashboardPage /></ProtectedRoute>} />
          <Route path="/recruiter/company" element={<ProtectedRoute allowedRoles={['recruiter']}><CompanyProfilePage /></ProtectedRoute>} />
          <Route path="/recruiter/jobs" element={<ProtectedRoute allowedRoles={['recruiter']}><RecruiterJobsPage /></ProtectedRoute>} />
          <Route path="/recruiter/jobs/new" element={<ProtectedRoute allowedRoles={['recruiter']}><JobFormPage /></ProtectedRoute>} />
          <Route path="/recruiter/jobs/:id/edit" element={<ProtectedRoute allowedRoles={['recruiter']}><JobFormPage /></ProtectedRoute>} />
          <Route path="/recruiter/assessments" element={<ProtectedRoute allowedRoles={['recruiter']}><RecruiterAssessmentsPage /></ProtectedRoute>} />
          <Route path="/recruiter/assessments/new" element={<ProtectedRoute allowedRoles={['recruiter']}><RecruiterAssessmentsPage /></ProtectedRoute>} />
          <Route path="/recruiter/candidates" element={<ProtectedRoute allowedRoles={['recruiter']}><CandidateDirectoryPage /></ProtectedRoute>} />
          <Route path="/recruiter/candidates/:id" element={<ProtectedRoute allowedRoles={['recruiter']}><CandidateEvidencePage /></ProtectedRoute>} />
          <Route path="/recruiter/compare" element={<ProtectedRoute allowedRoles={['recruiter']}><CandidateComparisonPage /></ProtectedRoute>} />
          <Route path="/recruiter/pipeline" element={<ProtectedRoute allowedRoles={['recruiter']}><ApplicationPipelinePage /></ProtectedRoute>} />
          <Route path="/recruiter/settings" element={<ProtectedRoute allowedRoles={['recruiter']}><RecruiterSettingsPage /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AuthProvider>
  );
}
