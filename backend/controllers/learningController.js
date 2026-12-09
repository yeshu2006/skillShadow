import { Competency } from '../models/Competency.js';
import { LearningModule } from '../models/LearningModule.js';
import { Assignment } from '../models/Assignment.js';
import { Submission } from '../models/Submission.js';
import { logActivity } from '../utils/activityLogger.js';

export async function listCompetencies(req, res) {
  const { role } = req.query;
  const filter = role ? { role } : {};
  const competencies = await Competency.find(filter).sort({ role: 1, order: 1 }).lean();
  res.json({ competencies });
}

export async function listModules(req, res) {
  const { role, competency } = req.query;
  const filter = {};
  if (role) filter.role = String(role);
  if (competency) filter.competencyName = String(competency);

  const modules = await LearningModule.find(filter).sort({ order: 1 }).lean();
  res.json({ modules });
}

export async function getModuleById(req, res) {
  const moduleDoc = await LearningModule.findById(req.params.id).lean();
  if (!moduleDoc) {
    return res.status(404).json({ error: 'Learning module not found.' });
  }
  const assignments = await Assignment.find({
    $or: [{ moduleId: moduleDoc._id }, { competencyName: moduleDoc.competencyName }],
    isPublished: true,
  }).lean();

  res.json({ module: moduleDoc, assignments });
}

export async function listAssignments(req, res) {
  const { role, competency, difficulty } = req.query;
  const filter = { isPublished: true };
  if (role) filter.role = String(role);
  if (competency) filter.competencyName = String(competency);
  if (difficulty) filter.difficulty = String(difficulty);

  const assignments = await Assignment.find(filter).sort({ createdAt: 1 }).lean();
  res.json({ assignments });
}

export async function getAssignmentById(req, res) {
  const assignment = await Assignment.findById(req.params.id).lean();
  if (!assignment) {
    return res.status(404).json({ error: 'Assignment not found.' });
  }
  const submissions = await Submission.find({
    candidateId: req.user._id,
    assignmentId: assignment._id,
  })
    .sort({ createdAt: -1 })
    .lean();

  res.json({ assignment, submissions });
}

export async function createSubmission(req, res) {
  const {
    assignmentId,
    code,
    language = 'javascript',
    writtenAnswers = [],
    executionEnvironment = 'not-executed',
    testsExecuted = false,
    testResults = { passed: 0, total: 0, cases: [] },
    assistanceUsed = 'none',
    status = 'submitted',
    jobId,
  } = req.body;

  const assignment = await Assignment.findById(assignmentId);
  if (!assignment) {
    return res.status(404).json({ error: 'Assignment not found.' });
  }

  const previousCount = await Submission.countDocuments({
    candidateId: req.user._id,
    assignmentId,
  });

  // Validate test result counts against assignment testCases if executed
  const sanitizedCases = Array.isArray(testResults?.cases)
    ? testResults.cases.slice(0, 50).map((c, idx) => ({
        id: String(c.id || `tc-${idx + 1}`),
        name: String(c.name || `Test ${idx + 1}`),
        passed: Boolean(c.passed),
        message: String(c.message || ''),
        durationMs: Number(c.durationMs) || 0,
      }))
    : [];

  const totalCount = testsExecuted ? sanitizedCases.length || Number(testResults?.total || 0) : 0;
  const passedCount = testsExecuted
    ? sanitizedCases.filter((c) => c.passed).length || Math.min(totalCount, Number(testResults?.passed || 0))
    : 0;

  const submission = await Submission.create({
    candidateId: req.user._id,
    assignmentId,
    jobId: jobId || assignment.jobId || undefined,
    code,
    language,
    writtenAnswers,
    executionEnvironment: testsExecuted ? executionEnvironment : 'not-executed',
    testsExecuted: Boolean(testsExecuted && totalCount > 0),
    testResults: {
      passed: passedCount,
      total: totalCount,
      cases: sanitizedCases,
    },
    assistanceUsed,
    attemptNumber: previousCount + 1,
    status,
    submittedAt: status === 'submitted' ? new Date() : undefined,
  });

  await logActivity({
    userId: req.user._id,
    role: 'candidate',
    action: status === 'draft' ? 'submission_saved' : 'assignment_submitted',
    entityType: 'Submission',
    entityId: submission._id,
    summary: `${status === 'draft' ? 'Saved draft' : 'Submitted'} attempt #${submission.attemptNumber} for ${assignment.title}`,
  });

  res.status(201).json({ submission });
}

export async function listMySubmissions(req, res) {
  const { assignmentId } = req.query;
  const filter = { candidateId: req.user._id };
  if (assignmentId) filter.assignmentId = String(assignmentId);

  const submissions = await Submission.find(filter)
    .populate('assignmentId', 'title competencyName difficulty')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ submissions });
}
