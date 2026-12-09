import { CandidateProfile } from '../models/CandidateProfile.js';
import { LearningRoadmap } from '../models/LearningRoadmap.js';
import { Assessment } from '../models/Assessment.js';
import { SkillEvidence } from '../models/SkillEvidence.js';
import { Job } from '../models/Job.js';
import { AIUsage } from '../models/AIUsage.js';
import { env } from '../config/env.js';
import { executeStructuredAIRequest } from '../services/ai/aiService.js';
import {
  buildInterviewQuestionsPrompt,
  buildRecruiterSummaryPrompt,
  buildRoadmapPrompt,
  buildSkillGapExplanationPrompt,
} from '../services/ai/promptTemplates.js';
import { computeSkillGapReport } from '../services/skill/skillGapService.js';
import { generateDeterministicRoadmap } from '../services/skill/roadmapService.js';

export async function aiSkillGapExplanation(req, res) {
  const profile = await CandidateProfile.findOne({ userId: req.user._id });
  if (!profile) return res.status(404).json({ error: 'Candidate profile not found.' });

  const targetRole = req.body.targetRole || profile.targetRole || 'Junior MERN Stack Developer';
  const gapReport = await computeSkillGapReport(profile, targetRole);

  const result = await executeStructuredAIRequest({
    userId: req.user._id,
    feature: 'skill_gap_explanation',
    schemaKey: 'skillGapExplanation',
    prompt: buildSkillGapExplanationPrompt({ targetRole, gapReport }),
  });

  profile.latestSkillGapReport = {
    ...gapReport,
    aiExplanation: result.data.overview,
  };
  await profile.save();

  res.json({ explanation: result.data, gapReport, aiMeta: result.meta });
}

export async function aiRoadmapGuidance(req, res) {
  const profile = await CandidateProfile.findOne({ userId: req.user._id });
  if (!profile) return res.status(404).json({ error: 'Candidate profile not found.' });

  const { roadmap, gapReport } = await generateDeterministicRoadmap(profile);
  const result = await executeStructuredAIRequest({
    userId: req.user._id,
    feature: 'roadmap_guidance',
    schemaKey: 'roadmap',
    prompt: buildRoadmapPrompt({
      targetRole: profile.targetRole,
      experienceLevel: profile.experienceLevel,
      learningPace: profile.learningPace,
      gapReport,
    }),
  });

  await LearningRoadmap.findByIdAndUpdate(roadmap._id, {
    generatedBy: 'ai-assisted',
    aiSummary: result.data.roadmapSummary,
  });

  const populated = await LearningRoadmap.findById(roadmap._id).populate('modules.moduleId').lean();
  res.json({ roadmap: populated, guidance: result.data, aiMeta: result.meta });
}

async function getAuthorizedCandidateEvidence(candidateId) {
  const profile = await CandidateProfile.findOne({ userId: candidateId }).lean();
  if (!profile || !profile.recruiterVisibility) {
    const err = new Error('Candidate has not authorized recruiter visibility.');
    err.statusCode = 403;
    throw err;
  }

  const [evidence, assessments] = await Promise.all([
    SkillEvidence.find({ candidateId }).sort({ assessmentDate: -1 }).lean(),
    Assessment.find({ candidateId })
      .populate('assignmentId', 'title competencyName')
      .sort({ evaluatedAt: -1 })
      .lean(),
  ]);

  return {
    targetRole: profile.targetRole,
    experienceLevel: profile.experienceLevel,
    claimedSkills: profile.claimedSkills.map((s) => s.name),
    demonstratedSkills: profile.demonstratedSkills,
    projects: profile.projects.map((p) => ({ title: p.title, technologies: p.technologies })),
    evidence: evidence.map((e) => ({
      skillName: e.skillName,
      score: e.score,
      tests: e.testResultsSummary,
      assistanceLevel: e.assistanceLevel,
      verificationStatus: e.verificationStatus,
    })),
    assessments: assessments.map((a) => ({
      assignmentTitle: a.assignmentId?.title,
      totalScore: a.totalScore,
      passed: a.passed,
      evaluationMethod: a.evaluationMethod,
    })),
  };
}

export async function aiRecruiterSummary(req, res) {
  const { candidateId, jobId } = req.body;
  const candidateEvidence = await getAuthorizedCandidateEvidence(candidateId);
  const job = jobId
    ? await Job.findOne({ _id: jobId, recruiterId: req.user._id }).lean()
    : { title: candidateEvidence.targetRole, requiredCompetencies: [] };

  if (jobId && !job) {
    return res.status(404).json({ error: 'Job not found or not owned by your recruiter account.' });
  }

  const result = await executeStructuredAIRequest({
    userId: req.user._id,
    feature: 'recruiter_summary',
    schemaKey: 'recruiterSummary',
    prompt: buildRecruiterSummaryPrompt({ job, candidateEvidence }),
  });

  res.json({ summary: result.data, aiMeta: result.meta });
}

export async function aiInterviewQuestions(req, res) {
  const { candidateId, jobId } = req.body;
  const candidateEvidence = await getAuthorizedCandidateEvidence(candidateId);
  const job = jobId
    ? await Job.findOne({ _id: jobId, recruiterId: req.user._id }).lean()
    : { title: candidateEvidence.targetRole, requiredCompetencies: [] };

  if (jobId && !job) {
    return res.status(404).json({ error: 'Job not found or not owned by your recruiter account.' });
  }

  const result = await executeStructuredAIRequest({
    userId: req.user._id,
    feature: 'interview_questions',
    schemaKey: 'interviewQuestions',
    prompt: buildInterviewQuestionsPrompt({ job, candidateEvidence }),
  });

  res.json({ questions: result.data.questions, aiMeta: result.meta });
}

export async function getMyAIUsage(req, res) {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const [history, usedToday] = await Promise.all([
    AIUsage.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(20).lean(),
    AIUsage.countDocuments({
      userId: req.user._id,
      createdAt: { $gte: startOfDay },
      status: { $in: ['success', 'fallback_success'] },
    }),
  ]);

  res.json({
    usedToday,
    dailyLimit: env.ai.dailyLimitPerUser,
    remainingToday: Math.max(0, env.ai.dailyLimitPerUser - usedToday),
    primaryProvider: env.ai.primaryProvider,
    fallbackEnabled: env.ai.enableFallback,
    history,
  });
}
