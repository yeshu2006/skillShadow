import crypto from 'crypto';
import { CandidateProfile } from '../models/CandidateProfile.js';
import { LearningRoadmap } from '../models/LearningRoadmap.js';
import { Submission } from '../models/Submission.js';
import { Assessment } from '../models/Assessment.js';
import { SkillEvidence } from '../models/SkillEvidence.js';
import { Credential } from '../models/Credential.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { Job } from '../models/Job.js';
import { Application } from '../models/Application.js';
import { LearningModule } from '../models/LearningModule.js';
import { Assignment } from '../models/Assignment.js';
import { extractStructuredFieldsDeterministic, extractTextFromResumeBuffer } from '../services/resume/resumeParser.js';
import { computeProfileCompletion } from '../services/skill/competencyFramework.js';
import { computeSkillGapReport } from '../services/skill/skillGapService.js';
import { calculateRoadmapProgressPercent, generateDeterministicRoadmap } from '../services/skill/roadmapService.js';
import { buildSkillEvidenceGraph } from '../services/skill/evidenceService.js';
import { logActivity } from '../utils/activityLogger.js';
import { stripDangerousUrls, sanitizePlainText } from '../utils/sanitize.js';

export async function getProfile(req, res) {
  let profile = await CandidateProfile.findOne({ userId: req.user._id }).lean();
  if (!profile) {
    profile = await CandidateProfile.create({
      userId: req.user._id,
      fullName: req.user.name,
      targetRole: 'Junior MERN Stack Developer',
    });
  }
  res.json({ profile });
}

export async function updateProfile(req, res) {
  const profile = await CandidateProfile.findOne({ userId: req.user._id });
  if (!profile) {
    return res.status(404).json({ error: 'Candidate profile not found.' });
  }

  const allowedFields = [
    'fullName',
    'headline',
    'location',
    'targetRole',
    'careerGoal',
    'experienceLevel',
    'learningPace',
    'githubUsername',
    'education',
    'experience',
    'projects',
    'certifications',
    'achievements',
    'recruiterVisibility',
    'shareSubmissionsWithRecruiters',
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      profile[field] = req.body[field];
    }
  }

  if (req.body.githubUrl !== undefined) {
    profile.githubUrl = stripDangerousUrls(req.body.githubUrl);
  }
  if (req.body.portfolioUrl !== undefined) {
    profile.portfolioUrl = stripDangerousUrls(req.body.portfolioUrl);
  }
  if (Array.isArray(req.body.claimedSkills)) {
    // Only allow updating claimedSkills; demonstratedSkills cannot be self-assigned
    profile.claimedSkills = req.body.claimedSkills
      .filter((s) => s && (typeof s === 'string' || s.name))
      .map((s) =>
        typeof s === 'string'
          ? { name: sanitizePlainText(s, 80), level: 'beginner', source: 'manual' }
          : {
              name: sanitizePlainText(s.name, 80),
              level: ['beginner', 'intermediate', 'advanced'].includes(s.level) ? s.level : 'beginner',
              source: s.source === 'resume' ? 'resume' : 'manual',
            }
      );
  }

  if (typeof req.body.aiConsentGiven === 'boolean') {
    profile.aiConsentGiven = req.body.aiConsentGiven;
    if (req.body.aiConsentGiven && !profile.aiConsentAt) {
      profile.aiConsentAt = new Date();
    }
  }

  if (req.body.verifiedByCandidate === true && profile.resumeMeta) {
    profile.resumeMeta.verifiedByCandidate = true;
  }

  profile.profileCompletion = computeProfileCompletion(profile);
  await profile.save();

  await logActivity({
    userId: req.user._id,
    role: 'candidate',
    action: 'profile_updated',
    entityType: 'CandidateProfile',
    entityId: profile._id,
    summary: `Updated candidate profile (${profile.targetRole})`,
  });

  res.json({ profile });
}

export async function uploadResume(req, res) {
  const extracted = await extractTextFromResumeBuffer(req.file);
  const parsedPreview = extractStructuredFieldsDeterministic(extracted.text);

  const profile = await CandidateProfile.findOne({ userId: req.user._id });
  if (!profile) {
    return res.status(404).json({ error: 'Candidate profile not found.' });
  }

  profile.resumeMeta = {
    fileName: extracted.fileName,
    fileType: extracted.fileType,
    fileSize: extracted.fileSize,
    extractedTextPreview: extracted.text.slice(0, 6000),
    rawTextLength: extracted.text.length,
    extractionMethod: extracted.extractionMethod,
    aiAnalyzed: false,
    uploadedAt: new Date(),
    verifiedByCandidate: false,
  };
  await profile.save();

  await logActivity({
    userId: req.user._id,
    role: 'candidate',
    action: 'resume_uploaded',
    entityType: 'CandidateProfile',
    entityId: profile._id,
    summary: `Uploaded ${extracted.fileType.toUpperCase()} resume (${extracted.fileName}) for review`,
  });

  res.json({
    resumeMeta: profile.resumeMeta,
    extractedText: extracted.text,
    parsedPreview,
    notice:
      'Resume skills are extracted as CLAIMED skills only. Review and edit before saving; practical assessments are required to earn demonstrated skill status.',
  });
}

export async function generateSkillGap(req, res) {
  const profile = await CandidateProfile.findOne({ userId: req.user._id });
  if (!profile) {
    return res.status(404).json({ error: 'Candidate profile not found.' });
  }

  const targetRole = req.body.targetRole || profile.targetRole || 'Junior MERN Stack Developer';
  if (req.body.targetRole) {
    profile.targetRole = req.body.targetRole;
  }

  const report = await computeSkillGapReport(profile, targetRole);
  profile.latestSkillGapReport = {
    targetRole: report.targetRole,
    readinessPercent: report.readinessPercent,
    existingClaimedSkills: report.existingClaimedSkills,
    demonstratedSkills: report.demonstratedSkills,
    missingCompetencies: report.missingCompetencies,
    skillsRequiringImprovement: report.skillsRequiringImprovement,
    suggestedNextSteps: report.suggestedNextSteps,
    generatedAt: report.generatedAt,
  };
  profile.profileCompletion = computeProfileCompletion(profile);
  await profile.save();

  await logActivity({
    userId: req.user._id,
    role: 'candidate',
    action: 'skill_gap_generated',
    entityType: 'CandidateProfile',
    entityId: profile._id,
    summary: `Generated skill-gap analysis for ${targetRole} (${report.readinessPercent}% readiness)`,
  });

  res.json({ report });
}

export async function getRoadmap(req, res) {
  const profile = await CandidateProfile.findOne({ userId: req.user._id });
  if (!profile) {
    return res.status(404).json({ error: 'Candidate profile not found.' });
  }
  const targetRole = req.query.targetRole || profile.targetRole || 'Junior MERN Stack Developer';
  let roadmap = await LearningRoadmap.findOne({
    candidateId: req.user._id,
    targetRole,
  })
    .populate('modules.moduleId')
    .lean();

  if (!roadmap) {
    const generated = await generateDeterministicRoadmap(profile);
    roadmap = await LearningRoadmap.findById(generated.roadmap._id).populate('modules.moduleId').lean();
  }

  res.json({ roadmap });
}

export async function generateRoadmap(req, res) {
  const profile = await CandidateProfile.findOne({ userId: req.user._id });
  if (!profile) {
    return res.status(404).json({ error: 'Candidate profile not found.' });
  }

  if (req.body.targetRole) {
    profile.targetRole = req.body.targetRole;
    await profile.save();
  }

  const { roadmap, gapReport } = await generateDeterministicRoadmap(profile);
  const populated = await LearningRoadmap.findById(roadmap._id).populate('modules.moduleId').lean();

  await logActivity({
    userId: req.user._id,
    role: 'candidate',
    action: 'roadmap_generated',
    entityType: 'LearningRoadmap',
    entityId: roadmap._id,
    summary: `Generated personalized learning roadmap for ${profile.targetRole}`,
  });

  res.json({ roadmap: populated, gapReport });
}

export async function updateRoadmapProgress(req, res) {
  const { moduleId, status, completedTaskIds, notes } = req.body;
  const profile = await CandidateProfile.findOne({ userId: req.user._id });
  const targetRole = req.body.targetRole || profile?.targetRole || 'Junior MERN Stack Developer';

  let roadmap = await LearningRoadmap.findOne({ candidateId: req.user._id, targetRole });
  if (!roadmap && profile) {
    const generated = await generateDeterministicRoadmap(profile);
    roadmap = generated.roadmap;
  }
  if (!roadmap) {
    return res.status(404).json({ error: 'Learning roadmap not found.' });
  }

  const modEntry = roadmap.modules.find((m) => String(m.moduleId) === String(moduleId));
  if (!modEntry) {
    return res.status(404).json({ error: 'Module not found in roadmap.' });
  }

  if (status) {
    modEntry.status = status;
    if (status === 'in_progress' && !modEntry.startedAt) modEntry.startedAt = new Date();
    if (status === 'completed') modEntry.completedAt = new Date();
  }
  if (Array.isArray(completedTaskIds)) {
    modEntry.completedTaskIds = completedTaskIds;
  }
  if (typeof notes === 'string') {
    modEntry.notes = sanitizePlainText(notes, 1000);
  }

  roadmap.progressPercent = calculateRoadmapProgressPercent(roadmap.modules);
  await roadmap.save();

  // Mark competency as practiced when module is in_progress or completed
  if (profile && (modEntry.status === 'in_progress' || modEntry.status === 'completed')) {
    const exists = profile.practicedSkills.some(
      (s) => s.name.toLowerCase() === modEntry.competencyName.toLowerCase()
    );
    if (!exists) {
      profile.practicedSkills.push({
        name: modEntry.competencyName,
        level: 'beginner',
        source: 'learning-module',
      });
      await profile.save();
    }
  }

  const populated = await LearningRoadmap.findById(roadmap._id).populate('modules.moduleId').lean();

  await logActivity({
    userId: req.user._id,
    role: 'candidate',
    action: 'roadmap_progress_updated',
    entityType: 'LearningRoadmap',
    entityId: roadmap._id,
    summary: `Updated "${modEntry.title}" status to ${modEntry.status}`,
  });

  res.json({ roadmap: populated });
}

export async function getEvidence(req, res) {
  const graph = await buildSkillEvidenceGraph(req.user._id);
  res.json(graph);
}

export async function getDashboard(req, res) {
  const userId = req.user._id;
  const [profile, roadmap, assessments, submissions, evidence, credentials, activityLogs, publishedJobs] =
    await Promise.all([
      CandidateProfile.findOne({ userId }).lean(),
      LearningRoadmap.findOne({ candidateId: userId }).sort({ updatedAt: -1 }).lean(),
      Assessment.find({ candidateId: userId })
        .populate('assignmentId', 'title competencyName difficulty')
        .sort({ evaluatedAt: -1 })
        .lean(),
      Submission.find({ candidateId: userId })
        .populate('assignmentId', 'title competencyName')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      SkillEvidence.find({ candidateId: userId }).sort({ assessmentDate: -1 }).lean(),
      Credential.find({ candidateId: userId }).sort({ createdAt: -1 }).lean(),
      ActivityLog.find({ userId }).sort({ createdAt: -1 }).limit(12).lean(),
      Job.find({ status: 'published' }).sort({ createdAt: -1 }).limit(5).lean(),
    ]);

  const gapReport = profile ? await computeSkillGapReport(profile) : null;

  res.json({
    profile,
    gapReport,
    roadmap,
    assessments,
    submissions,
    evidence,
    credentials,
    activityLogs,
    recommendedJobs: publishedJobs,
  });
}

export async function generateCredential(req, res) {
  const userId = req.user._id;
  const profile = await CandidateProfile.findOne({ userId }).lean();
  const verifiedEvidence = await SkillEvidence.find({
    candidateId: userId,
    verificationStatus: 'verified',
  })
    .populate('assignmentId', 'title competencyName')
    .populate('assessmentId', 'totalScore passed evaluatedAt evaluationMethod')
    .populate('submissionId', 'testResults')
    .lean();

  if (verifiedEvidence.length === 0) {
    return res.status(400).json({
      error:
        'At least one passed practical assessment with executed automated tests is required before generating a SkillShadow credential.',
    });
  }

  const competenciesDemonstrated = [...new Set(verifiedEvidence.map((e) => e.skillName))];
  const credentialId = `SS-CRED-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  const relevantAssessments = verifiedEvidence.map((e) => ({
    assessmentId: e.assessmentId?._id || e.assessmentId,
    assignmentTitle: e.assignmentId?.title || e.projectTitle,
    score: e.score,
    passed: true,
    testsPassed: e.testResultsSummary?.passed || 0,
    testsTotal: e.testResultsSummary?.total || 0,
    evaluatedAt: e.assessmentDate,
  }));

  const credential = await Credential.create({
    credentialId,
    candidateId: userId,
    candidateName: profile?.fullName || req.user.name,
    targetRole: profile?.targetRole || 'Junior MERN Stack Developer',
    competenciesDemonstrated,
    assessmentDate: new Date(),
    assessmentMethodology: 'Automated sandbox test verification + deterministic 100-point rubric evaluation',
    relevantAssessments,
    skillEvidenceIds: verifiedEvidence.map((e) => e._id),
    verificationUrl: `/verify/${credentialId}`,
  });

  await logActivity({
    userId,
    role: 'candidate',
    action: 'credential_generated',
    entityType: 'Credential',
    entityId: credential._id,
    summary: `Issued SkillShadow credential ${credentialId} for ${competenciesDemonstrated.join(', ')}`,
  });

  res.status(201).json({ credential });
}

export async function getMyCredentials(req, res) {
  const credentials = await Credential.find({ candidateId: req.user._id }).sort({ createdAt: -1 }).lean();
  res.json({ credentials });
}

const REQUIRED_LEVEL_PERCENT = {
  beginner: 50,
  intermediate: 70,
  advanced: 85,
};

function computeJobProfileMatch(job, profile, evidenceRows, modules, assignments) {
  const reqComps = job.requiredCompetencies || [];
  if (reqComps.length === 0) {
    return {
      currentPercentage: 100,
      requiredPercentage: 70,
      gapPercentage: 0,
      readyToApply: true,
      competencyBreakdown: [],
      whatToLearnItems: [],
    };
  }

  const demonstrated = profile?.demonstratedSkills || [];
  const practiced = profile?.practicedSkills || [];
  const claimed = profile?.claimedSkills || [];

  const competencyBreakdown = reqComps.map((rc) => {
    const compName = rc.name;
    const compLower = compName.toLowerCase();
    const requiredLevel = rc.requiredLevel || 'intermediate';
    const requiredPercentage = REQUIRED_LEVEL_PERCENT[requiredLevel] ?? 70;

    // Determine candidate's current verified percentage for this competency
    const matchingEv = evidenceRows.filter((e) =>
      (e.skillName || '').toLowerCase().includes(compLower) || compLower.includes((e.skillName || '').toLowerCase())
    );
    const matchingDemo = demonstrated.find(
      (d) => d.name.toLowerCase().includes(compLower) || compLower.includes(d.name.toLowerCase())
    );
    const matchingPrac = practiced.find(
      (p) => p.name.toLowerCase().includes(compLower) || compLower.includes(p.name.toLowerCase())
    );
    const matchingClaimed = claimed.find(
      (c) => c.name.toLowerCase().includes(compLower) || compLower.includes(c.name.toLowerCase())
    );

    const evScore = matchingEv.length ? Math.max(...matchingEv.map((e) => Number(e.score || 0))) : 0;
    const demoScore = Number(matchingDemo?.verifiedScore || 0);
    const pracScore = Number(matchingPrac?.verifiedScore || 0);
    const currentPercentage = Math.max(evScore, demoScore, pracScore);

    let status = 'missing';
    if (currentPercentage >= requiredPercentage) {
      status = 'met';
    } else if (currentPercentage > 0) {
      status = 'needs_improvement';
    } else if (matchingClaimed) {
      status = 'claimed_only';
    }

    const mod = modules.find(
      (m) => m.competencyName.toLowerCase().includes(compLower) || compLower.includes(m.competencyName.toLowerCase())
    );
    const assign = assignments.find(
      (a) => a.competencyName.toLowerCase().includes(compLower) || compLower.includes(a.competencyName.toLowerCase())
    );

    return {
      name: compName,
      requiredLevel,
      requiredPercentage,
      currentPercentage,
      gapPercentage: Math.max(0, requiredPercentage - currentPercentage),
      status,
      moduleId: mod?._id || null,
      moduleTitle: mod?.title || `${compName} Mastery Module`,
      topics: (mod?.learningObjectives || []).slice(0, 2),
      concepts: (mod?.concepts || []).slice(0, 4),
      assignmentId: assign?._id || null,
      assignmentTitle: assign?.title || null,
    };
  });

  const currentPercentage = Math.round(
    competencyBreakdown.reduce((sum, c) => sum + Math.min(c.currentPercentage, 100), 0) /
      competencyBreakdown.length
  );
  const requiredPercentage = Math.round(
    competencyBreakdown.reduce((sum, c) => sum + c.requiredPercentage, 0) / competencyBreakdown.length
  );

  const whatToLearnItems = competencyBreakdown
    .filter((c) => c.currentPercentage < c.requiredPercentage)
    .map((c) => ({
      competencyName: c.name,
      currentPercentage: c.currentPercentage,
      requiredPercentage: c.requiredPercentage,
      gapPercentage: c.gapPercentage,
      status: c.status,
      moduleId: c.moduleId,
      moduleTitle: c.moduleTitle,
      topics: c.topics,
      concepts: c.concepts,
      assignmentId: c.assignmentId,
      assignmentTitle: c.assignmentTitle,
    }));

  return {
    currentPercentage,
    requiredPercentage,
    gapPercentage: Math.max(0, requiredPercentage - currentPercentage),
    readyToApply: currentPercentage >= requiredPercentage && whatToLearnItems.length === 0,
    competencyBreakdown,
    whatToLearnItems,
  };
}

export async function listPublishedJobs(req, res) {
  const [jobs, myApplications, profile, evidenceRows, modules, assignments] = await Promise.all([
    Job.find({ status: 'published' })
      .populate('assessmentId', 'title competencyName difficulty estimatedMinutes')
      .sort({ createdAt: -1 })
      .lean(),
    Application.find({ candidateId: req.user._id }).lean(),
    CandidateProfile.findOne({ userId: req.user._id }).lean(),
    SkillEvidence.find({ candidateId: req.user._id }).lean(),
    LearningModule.find().sort({ order: 1 }).lean(),
    Assignment.find({ isPublished: true }).lean(),
  ]);

  const appByJobId = new Map(myApplications.map((a) => [String(a.jobId), a]));

  res.json({
    jobs: jobs.map((j) => ({
      ...j,
      myApplication: appByJobId.get(String(j._id)) || null,
      profileMatch: computeJobProfileMatch(j, profile, evidenceRows, modules, assignments),
    })),
  });
}

export async function applyToJob(req, res) {
  const job = await Job.findOne({ _id: req.params.jobId, status: 'published' });
  if (!job) {
    return res.status(404).json({ error: 'Published job not found.' });
  }

  const existing = await Application.findOne({ jobId: job._id, candidateId: req.user._id });
  if (existing) {
    return res.status(409).json({ error: 'You have already applied to this job.' });
  }

  const latestAssessment = job.assessmentId
    ? await Assessment.findOne({ candidateId: req.user._id, assignmentId: job.assessmentId })
        .sort({ evaluatedAt: -1 })
        .lean()
    : null;

  const application = await Application.create({
    jobId: job._id,
    candidateId: req.user._id,
    recruiterId: job.recruiterId,
    status: latestAssessment ? 'assessment_completed' : 'applied',
    assessmentId: job.assessmentId,
    latestAssessmentResultId: latestAssessment?._id,
    activityHistory: [
      {
        status: latestAssessment ? 'assessment_completed' : 'applied',
        note: 'Candidate applied to job',
        updatedBy: req.user._id,
      },
    ],
  });

  await logActivity({
    userId: req.user._id,
    role: 'candidate',
    action: 'job_applied',
    entityType: 'Application',
    entityId: application._id,
    summary: `Applied to ${job.title} at ${job.companyName}`,
  });

  res.status(201).json({ application });
}

export async function listMyApplications(req, res) {
  const applications = await Application.find({ candidateId: req.user._id })
    .populate('jobId', 'title companyName location targetRole status')
    .populate('assessmentId', 'title competencyName')
    .sort({ updatedAt: -1 })
    .lean();
  res.json({ applications });
}

export async function withdrawApplication(req, res) {
  const application = await Application.findOne({
    _id: req.params.id,
    candidateId: req.user._id,
  });
  if (!application) {
    return res.status(404).json({ error: 'Application not found.' });
  }
  application.status = 'withdrawn';
  application.activityHistory.push({
    status: 'withdrawn',
    note: 'Withdrawn by candidate',
    updatedBy: req.user._id,
  });
  await application.save();
  res.json({ application });
}
