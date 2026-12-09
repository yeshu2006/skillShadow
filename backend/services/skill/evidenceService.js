import { SkillEvidence } from '../../models/SkillEvidence.js';
import { CandidateProfile } from '../../models/CandidateProfile.js';
import { Competency } from '../../models/Competency.js';
import { computeProfileCompletion } from './competencyFramework.js';

/**
 * Records verifiable SkillEvidence linking Candidate -> Skill -> Module -> Assignment -> Submission -> Assessment
 * and updates CandidateProfile practicedSkills / demonstratedSkills deterministically.
 */
export async function recordSkillEvidenceFromAssessment({
  candidateId,
  assignment,
  submission,
  assessment,
}) {
  const competency = await Competency.findOne({
    name: assignment.competencyName,
    role: assignment.role,
  }).lean();

  const verificationStatus =
    assessment.passed && submission.testsExecuted
      ? 'verified'
      : assessment.totalScore >= 50
        ? 'partial'
        : 'unverified';

  const evidenceReference = `assessment:${assessment._id}|submission:${submission._id}|attempt:${submission.attemptNumber}`;

  const evidence = await SkillEvidence.create({
    candidateId,
    skillName: assignment.competencyName,
    competencyId: competency?._id,
    learningModuleId: assignment.moduleId,
    assignmentId: assignment._id,
    submissionId: submission._id,
    assessmentId: assessment._id,
    projectTitle: assignment.title,
    testResultsSummary: {
      passed: submission.testResults?.passed || 0,
      total: submission.testResults?.total || 0,
      executed: Boolean(submission.testsExecuted),
    },
    score: assessment.totalScore,
    maxScore: assessment.maxScore,
    assessmentDate: assessment.evaluatedAt,
    assessmentMethod: assessment.evaluationMethod,
    assistanceLevel: submission.assistanceUsed || 'none',
    evidenceReference,
    verificationStatus,
  });

  const profile = await CandidateProfile.findOne({ userId: candidateId });
  if (profile) {
    const level =
      assessment.totalScore >= 85
        ? 'advanced'
        : assessment.totalScore >= 65
          ? 'intermediate'
          : 'beginner';

    // Always add to practicedSkills
    const practicedIdx = profile.practicedSkills.findIndex(
      (s) => s.name.toLowerCase() === assignment.competencyName.toLowerCase()
    );
    const practicedEntry = {
      name: assignment.competencyName,
      level,
      source: 'learning-module',
      verifiedScore: assessment.totalScore,
      lastUpdatedAt: new Date(),
    };
    if (practicedIdx >= 0) {
      profile.practicedSkills[practicedIdx] = practicedEntry;
    } else {
      profile.practicedSkills.push(practicedEntry);
    }

    // Only promote to demonstratedSkills if assessment passed AND tests were actually executed
    if (assessment.passed && submission.testsExecuted) {
      const demoIdx = profile.demonstratedSkills.findIndex(
        (s) => s.name.toLowerCase() === assignment.competencyName.toLowerCase()
      );
      const demoEntry = {
        name: assignment.competencyName,
        level,
        source: 'verified-assessment',
        verifiedScore: Math.max(
          assessment.totalScore,
          demoIdx >= 0 ? profile.demonstratedSkills[demoIdx].verifiedScore || 0 : 0
        ),
        lastUpdatedAt: new Date(),
      };
      if (demoIdx >= 0) {
        profile.demonstratedSkills[demoIdx] = demoEntry;
      } else {
        profile.demonstratedSkills.push(demoEntry);
      }
    }

    profile.profileCompletion = computeProfileCompletion(profile);
    await profile.save();
  }

  return evidence;
}

export async function buildSkillEvidenceGraph(candidateId) {
  const [profile, evidenceList] = await Promise.all([
    CandidateProfile.findOne({ userId: candidateId }).lean(),
    SkillEvidence.find({ candidateId })
      .populate('learningModuleId', 'title slug competencyName')
      .populate('assignmentId', 'title difficulty competencyName')
      .populate('assessmentId', 'totalScore passed evaluatedAt evaluationMethod')
      .sort({ assessmentDate: -1 })
      .lean(),
  ]);

  const nodes = [];
  const edges = [];

  const candidateNodeId = `candidate-${candidateId}`;
  nodes.push({
    id: candidateNodeId,
    type: 'candidate',
    label: profile?.fullName || 'Candidate',
    meta: { targetRole: profile?.targetRole || 'Junior MERN Stack Developer' },
  });

  const seenSkills = new Set();
  const seenModules = new Set();

  for (const ev of evidenceList) {
    const skillNodeId = `skill-${ev.skillName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    if (!seenSkills.has(skillNodeId)) {
      seenSkills.add(skillNodeId);
      nodes.push({
        id: skillNodeId,
        type: 'skill',
        label: ev.skillName,
        meta: { status: ev.verificationStatus, bestScore: ev.score },
      });
      edges.push({ from: candidateNodeId, to: skillNodeId, label: ev.verificationStatus });
    }

    if (ev.learningModuleId) {
      const modNodeId = `module-${ev.learningModuleId._id}`;
      if (!seenModules.has(modNodeId)) {
        seenModules.add(modNodeId);
        nodes.push({
          id: modNodeId,
          type: 'module',
          label: ev.learningModuleId.title,
        });
        edges.push({ from: skillNodeId, to: modNodeId, label: 'learned in' });
      }
      const assignNodeId = `assignment-${ev.assignmentId?._id || ev.assignmentId}`;
      nodes.push({
        id: assignNodeId,
        type: 'assignment',
        label: ev.assignmentId?.title || ev.projectTitle,
        meta: {
          score: ev.score,
          passed: ev.assessmentId?.passed,
          tests: ev.testResultsSummary,
        },
      });
      edges.push({ from: modNodeId, to: assignNodeId, label: `${ev.score}/100` });
    } else {
      const assignNodeId = `assignment-${ev.assignmentId?._id || ev.assignmentId}-${ev._id}`;
      nodes.push({
        id: assignNodeId,
        type: 'assignment',
        label: ev.assignmentId?.title || ev.projectTitle,
        meta: { score: ev.score, tests: ev.testResultsSummary },
      });
      edges.push({ from: skillNodeId, to: assignNodeId, label: `${ev.score}/100` });
    }
  }

  return {
    nodes,
    edges,
    evidenceList,
  };
}
