import { RecruiterProfile } from '../models/RecruiterProfile.js';
import { Job } from '../models/Job.js';
import { Assignment } from '../models/Assignment.js';
import { CandidateProfile } from '../models/CandidateProfile.js';
import { Assessment } from '../models/Assessment.js';
import { SkillEvidence } from '../models/SkillEvidence.js';
import { Credential } from '../models/Credential.js';
import { Application } from '../models/Application.js';
import { Submission } from '../models/Submission.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { logActivity } from '../utils/activityLogger.js';
import { sanitizePlainText, stripDangerousUrls } from '../utils/sanitize.js';

export async function getRecruiterProfile(req, res) {
  let profile = await RecruiterProfile.findOne({ userId: req.user._id }).lean();
  if (!profile) {
    profile = await RecruiterProfile.create({
      userId: req.user._id,
      recruiterName: req.user.name,
      professionalEmail: req.user.email,
      companyName: 'My Company',
    });
  }
  res.json({ profile });
}

export async function updateRecruiterProfile(req, res) {
  const profile = await RecruiterProfile.findOne({ userId: req.user._id });
  if (!profile) {
    return res.status(404).json({ error: 'Recruiter profile not found.' });
  }

  const allowed = ['recruiterName', 'professionalEmail', 'companyName', 'companySize', 'industry', 'companyDescription', 'location', 'roleTitle'];
  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      profile[field] = req.body[field];
    }
  }
  if (req.body.companyWebsite !== undefined) {
    profile.companyWebsite = stripDangerousUrls(req.body.companyWebsite);
  }
  await profile.save();

  await logActivity({
    userId: req.user._id,
    role: 'recruiter',
    action: 'recruiter_profile_updated',
    entityType: 'RecruiterProfile',
    entityId: profile._id,
    summary: `Updated company profile for ${profile.companyName}`,
  });

  res.json({ profile });
}

export async function getRecruiterDashboard(req, res) {
  const recruiterId = req.user._id;
  const [profile, jobs, assessments, applications, visibleCandidatesCount, activityLogs] = await Promise.all([
    RecruiterProfile.findOne({ userId: recruiterId }).lean(),
    Job.find({ recruiterId }).sort({ updatedAt: -1 }).lean(),
    Assignment.find({ createdBy: recruiterId, isRecruiterAssessment: true }).sort({ createdAt: -1 }).lean(),
    Application.find({ recruiterId })
      .populate('jobId', 'title')
      .populate('candidateId', 'name email')
      .sort({ updatedAt: -1 })
      .lean(),
    CandidateProfile.countDocuments({ recruiterVisibility: true }),
    ActivityLog.find({ userId: recruiterId }).sort({ createdAt: -1 }).limit(10).lean(),
  ]);

  res.json({
    profile,
    stats: {
      totalJobs: jobs.length,
      publishedJobs: jobs.filter((j) => j.status === 'published').length,
      customAssessments: assessments.length,
      totalApplications: applications.length,
      shortlistedCount: applications.filter((a) => ['shortlisted', 'interview_scheduled', 'selected'].includes(a.status)).length,
      visibleCandidatesCount,
    },
    jobs,
    recentApplications: applications.slice(0, 8),
    activityLogs,
  });
}

export async function createJob(req, res) {
  const recruiterProfile = await RecruiterProfile.findOne({ userId: req.user._id }).lean();
  const job = await Job.create({
    recruiterId: req.user._id,
    companyName: req.body.companyName || recruiterProfile?.companyName || 'Hiring Company',
    title: req.body.title,
    targetRole: req.body.targetRole || 'Junior MERN Stack Developer',
    description: req.body.description,
    location: req.body.location || 'Remote',
    employmentType: req.body.employmentType || 'Full-time',
    experienceLevel: req.body.experienceLevel || '0-1 Years',
    requiredCompetencies: req.body.requiredCompetencies || [],
    preferredCompetencies: req.body.preferredCompetencies || [],
    assessmentId: req.body.assessmentId || undefined,
    status: req.body.status || 'draft',
  });

  await logActivity({
    userId: req.user._id,
    role: 'recruiter',
    action: 'job_created',
    entityType: 'Job',
    entityId: job._id,
    summary: `Created job "${job.title}" (${job.status})`,
  });

  res.status(201).json({ job });
}

export async function listMyJobs(req, res) {
  const jobs = await Job.find({ recruiterId: req.user._id })
    .populate('assessmentId', 'title competencyName passingScore')
    .sort({ updatedAt: -1 })
    .lean();
  res.json({ jobs });
}

export async function getMyJobById(req, res) {
  const job = await Job.findOne({ _id: req.params.id, recruiterId: req.user._id })
    .populate('assessmentId', 'title competencyName passingScore')
    .lean();
  if (!job) {
    return res.status(404).json({ error: 'Job not found or access denied.' });
  }
  res.json({ job });
}

export async function updateMyJob(req, res) {
  const job = await Job.findOne({ _id: req.params.id, recruiterId: req.user._id });
  if (!job) {
    return res.status(404).json({ error: 'Job not found or access denied.' });
  }

  const allowed = [
    'title',
    'targetRole',
    'description',
    'location',
    'employmentType',
    'experienceLevel',
    'requiredCompetencies',
    'preferredCompetencies',
    'assessmentId',
    'status',
  ];
  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      job[field] = req.body[field] === '' ? undefined : req.body[field];
    }
  }
  await job.save();

  await logActivity({
    userId: req.user._id,
    role: 'recruiter',
    action: 'job_updated',
    entityType: 'Job',
    entityId: job._id,
    summary: `Updated job "${job.title}" (${job.status})`,
  });

  res.json({ job });
}

export async function deleteMyJob(req, res) {
  const job = await Job.findOneAndDelete({ _id: req.params.id, recruiterId: req.user._id });
  if (!job) {
    return res.status(404).json({ error: 'Job not found or access denied.' });
  }
  res.json({ ok: true, deletedJobId: job._id });
}

export async function createRecruiterAssessment(req, res) {
  const {
    title,
    role = 'Junior MERN Stack Developer',
    competencyName,
    difficulty = 'Intermediate',
    description,
    requirements = [],
    starterCode = '',
    testSuiteCode = '',
    testCases = [],
    rubric,
    writtenQuestions = [],
    passingScore = 65,
    timeLimitMinutes = 60,
    jobId,
    isPublished = true,
  } = req.body;

  if (jobId) {
    const ownedJob = await Job.findOne({ _id: jobId, recruiterId: req.user._id });
    if (!ownedJob) {
      return res.status(403).json({ error: 'You can only attach assessments to your own jobs.' });
    }
  }

  const slug = `rec-${req.user._id.toString().slice(-6)}-${Date.now()}`;
  const defaultRubric = [
    { key: 'functionalCorrectness', criterion: 'Functional correctness', weight: 35 },
    { key: 'apiAndDatabase', criterion: 'API and database implementation', weight: 20 },
    { key: 'codeQuality', criterion: 'Code quality', weight: 15 },
    { key: 'validationAndErrorHandling', criterion: 'Validation and error handling', weight: 10 },
    { key: 'problemSolving', criterion: 'Problem-solving', weight: 10 },
    { key: 'technicalUnderstanding', criterion: 'Technical understanding', weight: 10 },
  ];

  const assessmentDoc = await Assignment.create({
    slug,
    title,
    role,
    competencyName,
    difficulty,
    language: 'javascript',
    description,
    requirements,
    starterCode:
      starterCode ||
      `// ${title}\nfunction solveTask(input) {\n  // Implement solution\n  return input;\n}\nmodule.exports = { solveTask };\n`,
    testSuiteCode,
    testCases,
    rubric: Array.isArray(rubric) && rubric.length ? rubric : defaultRubric,
    writtenQuestions,
    passingScore,
    timeLimitMinutes,
    createdBy: req.user._id,
    jobId: jobId || undefined,
    isRecruiterAssessment: true,
    isPublished,
  });

  if (jobId) {
    await Job.findByIdAndUpdate(jobId, { assessmentId: assessmentDoc._id });
  }

  await logActivity({
    userId: req.user._id,
    role: 'recruiter',
    action: 'recruiter_assessment_created',
    entityType: 'Assignment',
    entityId: assessmentDoc._id,
    summary: `Created practical assessment "${assessmentDoc.title}"`,
  });

  res.status(201).json({ assessment: assessmentDoc });
}

export async function listRecruiterAssessments(req, res) {
  const assessments = await Assignment.find({
    $or: [{ createdBy: req.user._id }, { isSeededDemo: true }],
  })
    .populate('jobId', 'title status')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ assessments });
}

const ASPECT_KEYS = [
  { key: 'functionalCorrectness', criterion: 'Functional correctness' },
  { key: 'apiAndDatabase', criterion: 'API and database implementation' },
  { key: 'codeQuality', criterion: 'Code quality' },
  { key: 'validationAndErrorHandling', criterion: 'Validation and error handling' },
  { key: 'problemSolving', criterion: 'Problem-solving' },
  { key: 'technicalUnderstanding', criterion: 'Technical understanding' },
];

function computeCandidateMetrics(profile, cAssess = [], cEv = [], requiredCompetencies = []) {
  const totalPercentage = cAssess.length
    ? Math.round(cAssess.reduce((sum, a) => sum + (a.totalScore || 0), 0) / cAssess.length)
    : 0;

  const aspectTotals = new Map();
  for (const asp of ASPECT_KEYS) {
    aspectTotals.set(asp.key, { criterion: asp.criterion, earned: 0, max: 0 });
  }

  for (const a of cAssess) {
    for (const r of a.rubricBreakdown || []) {
      const prev = aspectTotals.get(r.key) || { criterion: r.criterion, earned: 0, max: 0 };
      prev.earned += Number(r.score || 0);
      prev.max += Number(r.maxScore || r.weight || 0);
      aspectTotals.set(r.key, prev);
    }
  }

  const aspectBreakdown = ASPECT_KEYS.map((asp) => {
    const entry = aspectTotals.get(asp.key);
    const percentage = entry && entry.max > 0 ? Math.round((entry.earned / entry.max) * 100) : 0;
    return {
      key: asp.key,
      criterion: asp.criterion,
      percentage,
      earnedPoints: entry?.earned || 0,
      maxPoints: entry?.max || 0,
    };
  });

  const sortedAspects = [...aspectBreakdown].filter((a) => a.maxPoints > 0).sort((a, b) => b.percentage - a.percentage);
  const strongestAspect = sortedAspects[0] || null;
  const weakestAspect = sortedAspects[sortedAspects.length - 1] || null;

  // Per-skill percentage map combining verified SkillEvidence and demonstratedSkills
  const skillMap = new Map();
  for (const ds of profile.demonstratedSkills || []) {
    skillMap.set(ds.name.toLowerCase(), {
      skillName: ds.name,
      percentage: Number(ds.verifiedScore || 0),
      level: ds.level || 'intermediate',
      status: 'demonstrated',
      testsPassed: null,
      testsTotal: null,
    });
  }
  for (const ev of cEv) {
    const key = (ev.skillName || '').toLowerCase();
    const prev = skillMap.get(key);
    const score = Number(ev.score || 0);
    if (!prev || score >= prev.percentage) {
      skillMap.set(key, {
        skillName: ev.skillName,
        percentage: score,
        level: score >= 85 ? 'advanced' : score >= 65 ? 'intermediate' : 'beginner',
        status: ev.verificationStatus || 'partial',
        testsPassed: ev.testResultsSummary?.passed ?? null,
        testsTotal: ev.testResultsSummary?.total ?? null,
      });
    }
  }
  const skillBreakdown = [...skillMap.values()].sort((a, b) => b.percentage - a.percentage);

  let jobMatchPercentage = totalPercentage;
  if (requiredCompetencies.length > 0) {
    const matchedScores = requiredCompetencies.map((rc) => {
      const match = skillBreakdown.find((sb) => sb.skillName.toLowerCase().includes(rc.name.toLowerCase()));
      return match ? match.percentage : 0;
    });
    jobMatchPercentage = Math.round(matchedScores.reduce((s, v) => s + v, 0) / requiredCompetencies.length);
  }

  return {
    totalPercentage,
    jobMatchPercentage,
    aspectBreakdown,
    skillBreakdown,
    strongestAspect,
    weakestAspect,
  };
}

export async function listAuthorizedCandidates(req, res) {
  const skill = typeof req.query.skill === 'string' ? req.query.skill.trim() : '';
  const role = typeof req.query.role === 'string' ? req.query.role.trim() : '';
  const experience = typeof req.query.experience === 'string' ? req.query.experience.trim() : '';
  const minScore = Number(req.query.minScore || 0);
  const hasCredential = req.query.hasCredential === 'true';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';

  const filter = { recruiterVisibility: true };
  if (role) filter.targetRole = role;
  if (experience) filter.experienceLevel = experience;

  const profiles = await CandidateProfile.find(filter)
    .select('-resumeMeta.extractedTextPreview')
    .lean();

  const candidateIds = profiles.map((p) => p.userId);
  const [evidenceRows, credentials, assessments] = await Promise.all([
    SkillEvidence.find({ candidateId: { $in: candidateIds } }).lean(),
    Credential.find({ candidateId: { $in: candidateIds }, revoked: false }).lean(),
    Assessment.find({ candidateId: { $in: candidateIds } }).lean(),
  ]);

  const enriched = profiles.map((p) => {
    const cid = String(p.userId);
    const cEv = evidenceRows.filter((e) => String(e.candidateId) === cid);
    const cCreds = credentials.filter((c) => String(c.candidateId) === cid);
    const cAssess = assessments.filter((a) => String(a.candidateId) === cid);
    const metrics = computeCandidateMetrics(p, cAssess, cEv);

    return {
      candidateId: p.userId,
      fullName: p.fullName,
      headline: p.headline,
      location: p.location,
      targetRole: p.targetRole,
      experienceLevel: p.experienceLevel,
      demonstratedSkills: p.demonstratedSkills || [],
      projectsCount: (p.projects || []).length,
      projects: (p.projects || []).map((pr) => ({ title: pr.title, technologies: pr.technologies })),
      verifiedEvidenceCount: cEv.filter((e) => e.verificationStatus === 'verified').length,
      assessmentsCompleted: cAssess.length,
      averageAssessmentScore: metrics.totalPercentage,
      totalPercentage: metrics.totalPercentage,
      skillBreakdown: metrics.skillBreakdown,
      aspectBreakdown: metrics.aspectBreakdown,
      strongestAspect: metrics.strongestAspect,
      weakestAspect: metrics.weakestAspect,
      credentialsCount: cCreds.length,
    };
  });

  const filtered = enriched.filter((c) => {
    if (skill) {
      const hasDemo = c.demonstratedSkills.some((s) => s.name.toLowerCase().includes(skill.toLowerCase()));
      if (!hasDemo) return false;
    }
    if (minScore > 0 && c.averageAssessmentScore < minScore) return false;
    if (hasCredential && c.credentialsCount === 0) return false;
    if (search) {
      const hay = `${c.fullName} ${c.targetRole} ${c.demonstratedSkills.map((s) => s.name).join(' ')} ${c.projects.map((p) => p.title).join(' ')}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  // Sort primarily by verified evidence count and average assessment score (never keyword stuffing)
  filtered.sort((a, b) => {
    if (b.verifiedEvidenceCount !== a.verifiedEvidenceCount) {
      return b.verifiedEvidenceCount - a.verifiedEvidenceCount;
    }
    return b.averageAssessmentScore - a.averageAssessmentScore;
  });

  res.json({ candidates: filtered });
}

export async function getCandidateEvidenceProfile(req, res) {
  const candidateId = req.params.id;
  const profile = await CandidateProfile.findOne({ userId: candidateId })
    .select('-resumeMeta.extractedTextPreview')
    .lean();

  if (!profile) {
    return res.status(404).json({ error: 'Candidate profile not found.' });
  }
  if (!profile.recruiterVisibility) {
    return res.status(403).json({
      error: 'Access denied. This candidate has disabled recruiter profile visibility.',
    });
  }

  const [evidence, assessments, credentials, submissions] = await Promise.all([
    SkillEvidence.find({ candidateId })
      .populate('assignmentId', 'title competencyName difficulty')
      .sort({ assessmentDate: -1 })
      .lean(),
    Assessment.find({ candidateId })
      .populate('assignmentId', 'title competencyName difficulty passingScore')
      .sort({ evaluatedAt: -1 })
      .lean(),
    Credential.find({ candidateId, revoked: false }).lean(),
    profile.shareSubmissionsWithRecruiters
      ? Submission.find({ candidateId })
          .populate('assignmentId', 'title competencyName')
          .sort({ createdAt: -1 })
          .limit(10)
          .lean()
      : [],
  ]);

  const metrics = computeCandidateMetrics(profile, assessments, evidence);

  const areasRequiringFurtherEvaluation = (profile.claimedSkills || [])
    .filter(
      (cs) => !(profile.demonstratedSkills || []).some((ds) => ds.name.toLowerCase() === cs.name.toLowerCase())
    )
    .map((cs) => `${cs.name} (claimed by candidate, not yet verified by practical assessment)`);

  res.json({
    candidate: {
      candidateId: profile.userId,
      fullName: profile.fullName,
      headline: profile.headline,
      location: profile.location,
      targetRole: profile.targetRole,
      experienceLevel: profile.experienceLevel,
      githubUrl: profile.githubUrl,
      portfolioUrl: profile.portfolioUrl,
      education: profile.education,
      projects: profile.projects,
      claimedSkills: profile.claimedSkills,
      practicedSkills: profile.practicedSkills,
      demonstratedSkills: profile.demonstratedSkills,
      shareSubmissionsWithRecruiters: profile.shareSubmissionsWithRecruiters,
    },
    metrics,
    evidence,
    assessments,
    credentials,
    submissions,
    areasRequiringFurtherEvaluation,
  });
}

export async function compareCandidates(req, res) {
  const { candidateIds, jobId } = req.body;
  const job = jobId ? await Job.findOne({ _id: jobId, recruiterId: req.user._id }).lean() : null;

  const profiles = await CandidateProfile.find({
    userId: { $in: candidateIds },
  })
    .select('-resumeMeta.extractedTextPreview')
    .lean();

  const unauthorized = candidateIds.filter((cid) => {
    const p = profiles.find((pr) => String(pr.userId) === String(cid));
    return !p || !p.recruiterVisibility;
  });

  if (unauthorized.length > 0) {
    return res.status(403).json({
      error: 'One or more selected candidates have not authorized recruiter visibility.',
    });
  }

  const [assessments, evidence, credentials] = await Promise.all([
    Assessment.find({ candidateId: { $in: candidateIds } })
      .populate('assignmentId', 'title competencyName')
      .populate('submissionId', 'testsExecuted testResults assistanceUsed')
      .lean(),
    SkillEvidence.find({ candidateId: { $in: candidateIds } }).lean(),
    Credential.find({ candidateId: { $in: candidateIds }, revoked: false }).lean(),
  ]);

  const sharedAssignmentSets = candidateIds.map((cid) =>
    new Set(assessments.filter((a) => String(a.candidateId) === String(cid)).map((a) => String(a.assignmentId?._id)))
  );
  const commonAssignmentIds = sharedAssignmentSets.length
    ? [...sharedAssignmentSets[0]].filter((aid) => sharedAssignmentSets.every((s) => s.has(aid)))
    : [];

  const requiredCompetencies = job?.requiredCompetencies || [];

  const comparison = profiles.map((p) => {
    const cid = String(p.userId);
    const cAssess = assessments.filter((a) => String(a.candidateId) === cid);
    const cEv = evidence.filter((e) => String(e.candidateId) === cid);
    const cCreds = credentials.filter((c) => String(c.candidateId) === cid);

    const matchedRequired = requiredCompetencies.filter((rc) =>
      (p.demonstratedSkills || []).some((ds) => ds.name.toLowerCase().includes(rc.name.toLowerCase()))
    );

    const metrics = computeCandidateMetrics(p, cAssess, cEv, requiredCompetencies);

    return {
      candidateId: p.userId,
      fullName: p.fullName,
      targetRole: p.targetRole,
      experienceLevel: p.experienceLevel,
      demonstratedSkills: p.demonstratedSkills || [],
      requiredCompetencyCoverage: requiredCompetencies.length
        ? `${matchedRequired.length}/${requiredCompetencies.length}`
        : 'N/A (no job selected)',
      averageScore: cAssess.length ? metrics.totalPercentage : null,
      totalPercentage: metrics.totalPercentage,
      jobMatchPercentage: metrics.jobMatchPercentage,
      aspectBreakdown: metrics.aspectBreakdown,
      skillBreakdown: metrics.skillBreakdown,
      strongestAspect: metrics.strongestAspect,
      weakestAspect: metrics.weakestAspect,
      assessmentsCount: cAssess.length,
      verifiedEvidenceCount: cEv.filter((e) => e.verificationStatus === 'verified').length,
      projectsCount: (p.projects || []).length,
      credentialsCount: cCreds.length,
      commonAssessments: cAssess
        .filter((a) => commonAssignmentIds.includes(String(a.assignmentId?._id)))
        .map((a) => ({
          assignmentTitle: a.assignmentId?.title,
          totalScore: a.totalScore,
          passed: a.passed,
          tests: a.submissionId?.testResults,
        })),
      allAssessments: cAssess.map((a) => ({
        assignmentTitle: a.assignmentId?.title,
        competencyName: a.assignmentId?.competencyName,
        totalScore: a.totalScore,
        passed: a.passed,
      })),
    };
  });

  // Compute deterministic aspect-wise and skill-wise differentiators for human recruiters
  const humanDifferentiators = [];
  if (comparison.length >= 2) {
    const sortedByTotal = [...comparison].sort((a, b) => b.totalPercentage - a.totalPercentage);
    humanDifferentiators.push(
      `Overall Assessment Total: ${sortedByTotal.map((c) => `${c.fullName} (${c.totalPercentage}%)`).join(' vs ')}.`
    );

    for (const asp of ASPECT_KEYS) {
      const scores = comparison
        .map((c) => ({
          name: c.fullName,
          pct: c.aspectBreakdown.find((a) => a.key === asp.key)?.percentage ?? 0,
        }))
        .sort((a, b) => b.pct - a.pct);
      const spread = scores[0].pct - scores[scores.length - 1].pct;
      if (spread >= 10) {
        humanDifferentiators.push(
          `${asp.criterion}: ${scores[0].name} leads at ${scores[0].pct}% (${spread} pts ahead of ${scores[scores.length - 1].name} at ${scores[scores.length - 1].pct}%).`
        );
      }
    }

    const allSkillNames = [...new Set(comparison.flatMap((c) => c.skillBreakdown.map((s) => s.skillName)))];
    for (const sName of allSkillNames.slice(0, 5)) {
      const sScores = comparison.map((c) => {
        const found = c.skillBreakdown.find((s) => s.skillName === sName);
        return `${c.fullName}: ${found ? `${found.percentage}%` : 'Not assessed'}`;
      });
      humanDifferentiators.push(`${sName} skill score — ${sScores.join(' | ')}.`);
    }
  }

  const comparable = commonAssignmentIds.length > 0;

  res.json({
    job: job ? { id: job._id, title: job.title, requiredCompetencies: job.requiredCompetencies } : null,
    comparable,
    comparabilityNote: comparable
      ? `Candidates share ${commonAssignmentIds.length} common practical assessment(s) for direct comparison.`
      : 'Assessments are NOT directly comparable because these candidates have not completed the same assignment yet.',
    humanDifferentiators,
    comparison,
  });
}

export async function listRecruiterApplications(req, res) {
  const applications = await Application.find({ recruiterId: req.user._id })
    .populate('jobId', 'title companyName')
    .populate('candidateId', 'name email')
    .populate('assessmentId', 'title competencyName')
    .populate('latestAssessmentResultId', 'totalScore passed evaluatedAt')
    .sort({ updatedAt: -1 })
    .lean();

  res.json({ applications });
}

export async function inviteCandidateToJob(req, res) {
  const { jobId, candidateId, note = '' } = req.body;
  const job = await Job.findOne({ _id: jobId, recruiterId: req.user._id });
  if (!job) {
    return res.status(404).json({ error: 'Job not found or access denied.' });
  }

  const profile = await CandidateProfile.findOne({ userId: candidateId, recruiterVisibility: true }).lean();
  if (!profile) {
    return res.status(403).json({ error: 'Candidate has not enabled recruiter visibility.' });
  }

  let application = await Application.findOne({ jobId, candidateId });
  if (application) {
    application.status = 'assessment_invited';
    application.activityHistory.push({
      status: 'assessment_invited',
      note: sanitizePlainText(note, 500) || 'Invited to job assessment',
      updatedBy: req.user._id,
    });
    await application.save();
  } else {
    application = await Application.create({
      jobId,
      candidateId,
      recruiterId: req.user._id,
      status: 'assessment_invited',
      assessmentId: job.assessmentId,
      activityHistory: [
        {
          status: 'assessment_invited',
          note: sanitizePlainText(note, 500) || 'Invited to job assessment',
          updatedBy: req.user._id,
        },
      ],
    });
  }

  res.status(201).json({ application });
}

export async function updateApplicationStatus(req, res) {
  const { status, note = '' } = req.body;
  const application = await Application.findOne({
    _id: req.params.id,
    recruiterId: req.user._id,
  });

  if (!application) {
    return res.status(404).json({ error: 'Application not found or access denied.' });
  }

  application.status = status;
  if (note) {
    application.recruiterNotes = sanitizePlainText(note, 1000);
  }
  application.activityHistory.push({
    status,
    note: sanitizePlainText(note, 500) || `Status updated to ${status}`,
    updatedBy: req.user._id,
    updatedAt: new Date(),
  });
  await application.save();

  await logActivity({
    userId: req.user._id,
    role: 'recruiter',
    action: 'application_status_updated',
    entityType: 'Application',
    entityId: application._id,
    summary: `Updated application status to ${status}`,
  });

  res.json({ application });
}
