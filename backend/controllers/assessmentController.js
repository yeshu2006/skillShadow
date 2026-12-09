import { Assignment } from '../models/Assignment.js';
import { Submission } from '../models/Submission.js';
import { Assessment } from '../models/Assessment.js';
import { CandidateProfile } from '../models/CandidateProfile.js';
import { Application } from '../models/Application.js';
import { evaluateSubmissionDeterministically } from '../services/assessment/assessmentEngine.js';
import { recordSkillEvidenceFromAssessment } from '../services/skill/evidenceService.js';
import { logActivity } from '../utils/activityLogger.js';

export async function evaluateSubmission(req, res) {
  const { submissionId } = req.body;
  const submission = await Submission.findById(submissionId);
  if (!submission) {
    return res.status(404).json({ error: 'Submission not found.' });
  }

  if (String(submission.candidateId) !== String(req.user._id)) {
    return res.status(403).json({ error: 'You can only evaluate your own submissions.' });
  }

  // Prevent overwriting existing assessment records: return existing if already evaluated
  const existingAssessment = await Assessment.findOne({ submissionId: submission._id }).lean();
  if (existingAssessment) {
    return res.json({ assessment: existingAssessment, alreadyEvaluated: true });
  }

  const assignment = await Assignment.findById(submission.assignmentId).lean();
  if (!assignment) {
    return res.status(404).json({ error: 'Assignment for this submission was not found.' });
  }

  const evalResult = evaluateSubmissionDeterministically({ assignment, submission });

  const assessment = await Assessment.create({
    candidateId: req.user._id,
    assignmentId: assignment._id,
    submissionId: submission._id,
    rubricBreakdown: evalResult.rubricBreakdown,
    totalScore: evalResult.totalScore,
    maxScore: evalResult.maxScore,
    passed: evalResult.passed,
    evaluationMethod: evalResult.evaluationMethod,
    automaticallyVerifiedSummary: evalResult.automaticallyVerifiedSummary,
    rubricEvaluationSummary: evalResult.rubricEvaluationSummary,
    evaluatedAt: new Date(),
  });

  submission.status = 'evaluated';
  if (!submission.submittedAt) submission.submittedAt = new Date();
  await submission.save();

  const evidence = await recordSkillEvidenceFromAssessment({
    candidateId: req.user._id,
    assignment,
    submission,
    assessment,
  });

  // Update any matching recruiter job applications linked to this assignment
  await Application.updateMany(
    {
      candidateId: req.user._id,
      assessmentId: assignment._id,
      status: { $in: ['applied', 'assessment_invited'] },
    },
    {
      $set: {
        status: 'assessment_completed',
        latestAssessmentResultId: assessment._id,
      },
      $push: {
        activityHistory: {
          status: 'assessment_completed',
          note: `Completed assessment "${assignment.title}" with score ${assessment.totalScore}/100`,
          updatedBy: req.user._id,
        },
      },
    }
  );

  await logActivity({
    userId: req.user._id,
    role: 'candidate',
    action: 'assessment_evaluated',
    entityType: 'Assessment',
    entityId: assessment._id,
    summary: `Evaluated "${assignment.title}": ${assessment.totalScore}/100 (${assessment.passed ? 'Passed' : 'Needs Retry'})`,
  });

  res.status(201).json({ assessment, evidence });
}

export async function getAssessmentHistory(req, res) {
  const { candidateId } = req.params;

  if (req.user.role === 'candidate') {
    if (String(req.user._id) !== String(candidateId)) {
      return res.status(403).json({ error: 'Cannot view another candidate assessment history.' });
    }
  } else if (req.user.role === 'recruiter') {
    const profile = await CandidateProfile.findOne({ userId: candidateId }).lean();
    if (!profile || !profile.recruiterVisibility) {
      return res.status(403).json({ error: 'Candidate has not enabled recruiter visibility.' });
    }
  }

  const assessments = await Assessment.find({ candidateId })
    .populate('assignmentId', 'title competencyName difficulty passingScore')
    .populate('submissionId', 'attemptNumber testsExecuted testResults executionEnvironment assistanceUsed submittedAt')
    .sort({ evaluatedAt: -1 })
    .lean();

  res.json({ assessments });
}

export async function getAssessmentById(req, res) {
  const assessment = await Assessment.findById(req.params.id)
    .populate('assignmentId')
    .populate('submissionId')
    .lean();

  if (!assessment) {
    return res.status(404).json({ error: 'Assessment not found.' });
  }

  if (req.user.role === 'candidate') {
    if (String(assessment.candidateId) !== String(req.user._id)) {
      return res.status(403).json({ error: 'Access denied to this assessment.' });
    }
  } else if (req.user.role === 'recruiter') {
    const profile = await CandidateProfile.findOne({ userId: assessment.candidateId }).lean();
    if (!profile || !profile.recruiterVisibility) {
      return res.status(403).json({ error: 'Candidate has not enabled recruiter visibility.' });
    }
    if (!profile.shareSubmissionsWithRecruiters && assessment.submissionId) {
      assessment.submissionId = {
        ...assessment.submissionId,
        code: '[Hidden by candidate privacy setting: shareSubmissionsWithRecruiters=false]',
      };
    }
  }

  res.json({ assessment });
}

export async function addHumanReview(req, res) {
  const { notes } = req.body;
  const assessment = await Assessment.findById(req.params.id);
  if (!assessment) {
    return res.status(404).json({ error: 'Assessment not found.' });
  }

  const profile = await CandidateProfile.findOne({ userId: assessment.candidateId }).lean();
  if (!profile || !profile.recruiterVisibility) {
    return res.status(403).json({ error: 'Candidate has not enabled recruiter visibility.' });
  }

  assessment.humanReviewNotes = String(notes || '').trim().slice(0, 2000);
  assessment.reviewedBy = req.user._id;
  await assessment.save();

  res.json({ assessment });
}
