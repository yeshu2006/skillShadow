import request from 'supertest';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { createApp } from '../app.js';
import { ensureSeededDatabase } from '../seed/seedData.js';
import { resetAIProviders, setAIProvidersForTesting } from '../services/ai/aiService.js';
import { CandidateProfile } from '../models/CandidateProfile.js';
import { AIUsage } from '../models/AIUsage.js';

let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  await connectDatabase();
  await ensureSeededDatabase({ includeDemoUsers: true });
  app = createApp();
});

afterAll(async () => {
  resetAIProviders();
  await disconnectDatabase();
});

afterEach(() => {
  resetAIProviders();
});

describe('SkillShadow End-to-End Backend Journeys', () => {
  let candidateToken;
  let candidateId;
  let candidate2Token;
  let candidate2Id;
  let recruiterToken;
  let recruiter2Token;
  let restApiAssignmentId;
  let createdAssessmentId;
  let createdCredentialId;
  let createdJobId;
  let applicationId;

  test('Health endpoint never exposes secrets and reports database connection', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(JSON.stringify(res.body)).not.toContain('geminiApiKey');
    expect(JSON.stringify(res.body)).not.toContain('jwtSecret');
  });

  describe('Journey 1: Complete Candidate Flow', () => {
    test('Registers and logs in candidate, creates profile with claimed skills without auto-demonstrating', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Priya Sharma',
        email: 'priya@example.com',
        password: 'Password123',
        role: 'candidate',
      });
      expect(reg.status).toBe(201);
      expect(reg.body.token).toBeTruthy();
      expect(reg.body.user.role).toBe('candidate');
      candidateToken = reg.body.token;
      candidateId = reg.body.user.id;

      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'priya@example.com',
        password: 'Password123',
      });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.user.email).toBe('priya@example.com');

      const updateRes = await request(app)
        .put('/api/candidates/profile')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({
          fullName: 'Priya Sharma',
          headline: 'Final year CS student aiming for MERN roles',
          targetRole: 'Junior MERN Stack Developer',
          experienceLevel: 'Student / Fresher',
          learningPace: 'Standard (10 hrs/week)',
          claimedSkills: [
            { name: 'HTML and CSS', level: 'intermediate', source: 'manual' },
            { name: 'React', level: 'beginner', source: 'resume' },
          ],
          projects: [
            {
              title: 'Notes App',
              description: 'CRUD notes app with Express',
              technologies: ['React', 'Express.js'],
            },
          ],
          recruiterVisibility: true,
          shareSubmissionsWithRecruiters: true,
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.profile.claimedSkills).toHaveLength(2);
      expect(updateRes.body.profile.demonstratedSkills).toHaveLength(0);
    });

    test('Generates deterministic skill-gap analysis and learning roadmap', async () => {
      const gapRes = await request(app)
        .post('/api/candidates/skill-gap')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({ targetRole: 'Junior MERN Stack Developer' });

      expect(gapRes.status).toBe(200);
      expect(gapRes.body.report.demonstratedSkills).toHaveLength(0);
      expect(gapRes.body.report.existingClaimedSkills).toContain('React');
      expect(gapRes.body.report.missingCompetencies.length).toBeGreaterThan(0);

      const roadmapRes = await request(app)
        .post('/api/candidates/roadmap')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({});
      expect(roadmapRes.status).toBe(200);
      expect(roadmapRes.body.roadmap.modules.length).toBe(10);

      const firstModuleId = roadmapRes.body.roadmap.modules[0].moduleId._id;
      const progRes = await request(app)
        .put('/api/candidates/roadmap/progress')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({ moduleId: firstModuleId, status: 'in_progress' });
      expect(progRes.status).toBe(200);
      expect(progRes.body.roadmap.progressPercent).toBeGreaterThan(0);
    });

    test('Rejects unexecuted submission from passing, then passes executed submission and awards evidence & credential', async () => {
      const assignList = await request(app)
        .get('/api/learning/assignments')
        .set('Authorization', `Bearer ${candidateToken}`);
      expect(assignList.status).toBe(200);
      const restAssign = assignList.body.assignments.find((a) => a.slug === 'task-management-rest-api');
      expect(restAssign).toBeTruthy();
      restApiAssignmentId = restAssign._id;

      // 1. Unexecuted submission must score 0 on functionalCorrectness and NOT pass
      const unexecSub = await request(app)
        .post('/api/learning/submissions')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({
          assignmentId: restApiAssignmentId,
          code: 'function createTaskController() { return {}; } module.exports = { createTaskController };',
          testsExecuted: false,
          status: 'submitted',
        });
      expect(unexecSub.status).toBe(201);

      const unexecEval = await request(app)
        .post('/api/assessments/evaluate')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({ submissionId: unexecSub.body.submission._id });
      expect(unexecEval.status).toBe(201);
      expect(unexecEval.body.assessment.passed).toBe(false);
      const funcItem = unexecEval.body.assessment.rubricBreakdown.find(
        (r) => r.key === 'functionalCorrectness'
      );
      expect(funcItem.score).toBe(0);

      // 2. Executed passing submission
      const workingCode = `
        function createTaskController() {
          const tasks = [];
          let nextId = 1;
          function createTask(req, res) {
            try {
              const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
              if (!title) return res.status(400).json({ error: 'Title is required' });
              const task = { id: nextId++, title, status: req.body?.status || 'todo' };
              tasks.push(task);
              return res.status(201).json({ task });
            } catch (err) {
              return res.status(500).json({ error: 'Server error' });
            }
          }
          function getTasks(req, res) {
            const list = req.query?.status ? tasks.filter(t => t.status === req.query.status) : tasks;
            return res.status(200).json({ tasks: list });
          }
          function updateTask(req, res) {
            const task = tasks.find(t => String(t.id) === String(req.params?.id));
            if (!task) return res.status(404).json({ error: 'Not found' });
            if (req.body?.status) task.status = req.body.status;
            return res.status(200).json({ task });
          }
          function deleteTask(req, res) {
            const idx = tasks.findIndex(t => String(t.id) === String(req.params?.id));
            if (idx === -1) return res.status(404).json({ error: 'Not found' });
            tasks.splice(idx, 1);
            return res.status(200).json({ deleted: true });
          }
          return { createTask, getTasks, updateTask, deleteTask };
        }
        module.exports = { createTaskController };
      `;

      const execSub = await request(app)
        .post('/api/learning/submissions')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({
          assignmentId: restApiAssignmentId,
          code: workingCode,
          executionEnvironment: 'browser-worker',
          testsExecuted: true,
          testResults: {
            passed: 5,
            total: 5,
            cases: [
              { id: 'tc-1', name: '400 validation', passed: true },
              { id: 'tc-2', name: '201 create', passed: true },
              { id: 'tc-3', name: '200 get/filter', passed: true },
              { id: 'tc-4', name: '200/404 update', passed: true },
              { id: 'tc-5', name: '200/404 delete', passed: true },
            ],
          },
          writtenAnswers: [
            {
              questionId: 'wq-1',
              prompt: 'Status codes',
              answer:
                '400 indicates client validation error, 404 means the resource was not found, and 500 indicates an unexpected server status.',
            },
            {
              questionId: 'wq-2',
              prompt: 'Mongoose',
              answer:
                'Define a Mongoose schema and validate ObjectId before querying, delegating errors to Express error middleware.',
            },
          ],
          status: 'submitted',
        });
      expect(execSub.status).toBe(201);

      const execEval = await request(app)
        .post('/api/assessments/evaluate')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({ submissionId: execSub.body.submission._id });
      expect(execEval.status).toBe(201);
      expect(execEval.body.assessment.passed).toBe(true);
      expect(execEval.body.assessment.totalScore).toBeGreaterThanOrEqual(75);
      createdAssessmentId = execEval.body.assessment._id;

      // Verify evidence graph & credential generation & public verification
      const evRes = await request(app)
        .get('/api/candidates/evidence')
        .set('Authorization', `Bearer ${candidateToken}`);
      expect(evRes.status).toBe(200);
      expect(evRes.body.evidenceList.length).toBeGreaterThanOrEqual(1);

      const credRes = await request(app)
        .post('/api/candidates/credentials')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({});
      expect(credRes.status).toBe(201);
      createdCredentialId = credRes.body.credential.credentialId;

      const verifyRes = await request(app).get(`/api/credentials/${createdCredentialId}/verify`);
      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.verified).toBe(true);
      expect(verifyRes.body.credential.competenciesDemonstrated).toContain('REST API development');
      expect(verifyRes.body.credential.email).toBeUndefined();
    });
  });

  describe('Journey 2: Complete Recruiter Flow & Privacy Enforcement', () => {
    test('Recruiter registers, creates job & assessment, discovers authorized candidate, compares, updates pipeline', async () => {
      // Create second candidate with recruiterVisibility = false
      const c2 = await request(app).post('/api/auth/register').send({
        name: 'Hidden Candidate',
        email: 'hidden@example.com',
        password: 'Password123',
        role: 'candidate',
      });
      candidate2Token = c2.body.token;
      candidate2Id = c2.body.user.id;

      const recReg = await request(app).post('/api/auth/register').send({
        name: 'Elena Vance',
        email: 'elena@technova.com',
        password: 'Password123',
        role: 'recruiter',
        companyName: 'TechNova Labs',
      });
      expect(recReg.status).toBe(201);
      recruiterToken = recReg.body.token;

      const jobRes = await request(app)
        .post('/api/recruiters/jobs')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({
          title: 'Junior MERN Developer',
          description: 'Build REST APIs with Express and MongoDB and React interfaces.',
          requiredCompetencies: [{ name: 'REST API development', requiredLevel: 'intermediate' }],
          assessmentId: restApiAssignmentId,
          status: 'published',
        });
      expect(jobRes.status).toBe(201);
      createdJobId = jobRes.body.job._id;

      const customAsmt = await request(app)
        .post('/api/recruiters/assessments')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({
          title: 'Custom Express Middleware Check',
          competencyName: 'Express.js',
          description: 'Implement a logging and error handler middleware.',
          requirements: ['Must call next()', 'Must return JSON error'],
          jobId: createdJobId,
        });
      expect(customAsmt.status).toBe(201);

      // Candidate directory must include Priya (visible) and exclude Hidden Candidate (not visible)
      const dirRes = await request(app)
        .get('/api/recruiters/candidates?skill=REST')
        .set('Authorization', `Bearer ${recruiterToken}`);
      expect(dirRes.status).toBe(200);
      expect(dirRes.body.candidates.some((c) => c.candidateId === candidateId)).toBe(true);
      expect(dirRes.body.candidates.some((c) => c.candidateId === candidate2Id)).toBe(false);

      // Recruiter cannot view hidden candidate directly
      const hiddenDetail = await request(app)
        .get(`/api/recruiters/candidates/${candidate2Id}`)
        .set('Authorization', `Bearer ${recruiterToken}`);
      expect(hiddenDetail.status).toBe(403);

      // Enable visibility for candidate2 so comparison works & tests non-comparable notice
      await CandidateProfile.findOneAndUpdate({ userId: candidate2Id }, { recruiterVisibility: true });

      const compRes = await request(app)
        .post('/api/recruiters/compare')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({ candidateIds: [candidateId, candidate2Id], jobId: createdJobId });
      expect(compRes.status).toBe(200);
      expect(compRes.body.comparable).toBe(false);
      expect(compRes.body.comparabilityNote).toMatch(/NOT directly comparable/i);

      // Invite candidate & update pipeline status
      const invRes = await request(app)
        .post('/api/recruiters/applications/invite')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({ jobId: createdJobId, candidateId, note: 'Strong REST API score' });
      expect(invRes.status).toBe(201);
      applicationId = invRes.body.application._id;

      const statusRes = await request(app)
        .put(`/api/recruiters/applications/${applicationId}/status`)
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({ status: 'shortlisted', note: 'Moved to shortlist after evidence review' });
      expect(statusRes.status).toBe(200);
      expect(statusRes.body.application.status).toBe('shortlisted');
      expect(statusRes.body.application.activityHistory.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Journey 3: Security & Authorization Checks', () => {
    test('Blocks unauthenticated users, cross-role access, cross-user resource access, and invalid file uploads', async () => {
      // Unauthenticated blocked
      const unauth = await request(app).get('/api/candidates/profile');
      expect(unauth.status).toBe(401);

      // Candidate blocked from recruiter routes
      const candRecruiter = await request(app)
        .get('/api/recruiters/jobs')
        .set('Authorization', `Bearer ${candidateToken}`);
      expect(candRecruiter.status).toBe(403);

      // Second recruiter cannot edit or delete first recruiter's job
      const rec2 = await request(app).post('/api/auth/register').send({
        name: 'Other Recruiter',
        email: 'other@recruiter.com',
        password: 'Password123',
        role: 'recruiter',
        companyName: 'OtherCo',
      });
      recruiter2Token = rec2.body.token;

      const crossDelete = await request(app)
        .delete(`/api/recruiters/jobs/${createdJobId}`)
        .set('Authorization', `Bearer ${recruiter2Token}`);
      expect(crossDelete.status).toBe(404);

      // Candidate2 cannot read Candidate1 assessment
      const crossAssess = await request(app)
        .get(`/api/assessments/${createdAssessmentId}`)
        .set('Authorization', `Bearer ${candidate2Token}`);
      expect(crossAssess.status).toBe(403);

      // Invalid file upload rejected
      const badUpload = await request(app)
        .post('/api/candidates/resume')
        .set('Authorization', `Bearer ${candidateToken}`)
        .attach('resume', Buffer.from('not a pdf'), {
          filename: 'malware.exe',
          contentType: 'application/octet-stream',
        });
      expect(badUpload.status).toBe(400);
    });
  });

  describe('Journey 4: Gemini Primary, OpenRouter Fallback, and Graceful Dual Failure', () => {
    test('Uses Gemini when healthy, falls back to OpenRouter on quota exhaustion, and returns clear error when both fail', async () => {
      // 1. Gemini works normally
      setAIProvidersForTesting({
        gemini: {
          name: 'gemini',
          isConfigured: () => true,
          async generateJSON() {
            return {
              provider: 'gemini',
              model: 'gemini-2.5-flash',
              text: JSON.stringify({
                overview: 'You have demonstrated REST API development and need to verify MongoDB and React next.',
                keyStrengths: ['REST API development'],
                priorityGaps: ['MongoDB', 'React'],
                actionableAdvice: ['Complete the MongoDB schema validation assignment'],
              }),
            };
          },
        },
        openrouter: {
          name: 'openrouter',
          isConfigured: () => true,
          async generateJSON() {
            throw new Error('Should not be called when Gemini succeeds');
          },
        },
      });

      const okRes = await request(app)
        .post('/api/ai/skill-gap-explanation')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({ targetRole: 'Junior MERN Stack Developer' });
      expect(okRes.status).toBe(200);
      expect(okRes.body.aiMeta.provider).toBe('gemini');
      expect(okRes.body.aiMeta.usedFallback).toBe(false);

      // 2. Simulate Gemini quota exhaustion -> fallback to OpenRouter
      setAIProvidersForTesting({
        gemini: {
          name: 'gemini',
          isConfigured: () => true,
          async generateJSON() {
            const err = new Error('Quota exceeded for gemini-2.5-flash');
            err.statusCode = 429;
            err.code = 'QUOTA_EXHAUSTED';
            throw err;
          },
        },
        openrouter: {
          name: 'openrouter',
          isConfigured: () => true,
          async generateJSON() {
            return {
              provider: 'openrouter',
              model: 'meta-llama/llama-3.3-70b-instruct:free',
              text: JSON.stringify({
                overview: 'Fallback explanation: focus on unverified React and MongoDB skills.',
                keyStrengths: ['REST API development'],
                priorityGaps: ['MongoDB'],
                actionableAdvice: ['Solve the MongoDB query builder challenge'],
              }),
            };
          },
        },
      });

      const fbRes = await request(app)
        .post('/api/ai/skill-gap-explanation')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({ targetRole: 'Junior MERN Stack Developer' });
      expect(fbRes.status).toBe(200);
      expect(fbRes.body.aiMeta.provider).toBe('openrouter');
      expect(fbRes.body.aiMeta.usedFallback).toBe(true);

      // 3. Simulate both providers failing -> clear error without fabricated AI output
      setAIProvidersForTesting({
        gemini: {
          name: 'gemini',
          isConfigured: () => true,
          async generateJSON() {
            const err = new Error('Gemini 429 quota exhausted');
            err.statusCode = 429;
            throw err;
          },
        },
        openrouter: {
          name: 'openrouter',
          isConfigured: () => true,
          async generateJSON() {
            const err = new Error('OpenRouter 503 unavailable');
            err.statusCode = 503;
            throw err;
          },
        },
      });

      const failRes = await request(app)
        .post('/api/ai/skill-gap-explanation')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({ targetRole: 'Junior MERN Stack Developer' });
      expect(failRes.status).toBe(503);
      expect(failRes.body.error).toMatch(/No fabricated output/i);
      expect(failRes.body.explanation).toBeUndefined();

      // 4. Deterministic features still work normally after AI failure
      const dashRes = await request(app)
        .get('/api/candidates/dashboard')
        .set('Authorization', `Bearer ${candidateToken}`);
      expect(dashRes.status).toBe(200);
      expect(dashRes.body.assessments.length).toBeGreaterThanOrEqual(2);

      // Verify AIUsage logs recorded all events
      const usageCount = await AIUsage.countDocuments({ userId: candidateId });
      expect(usageCount).toBeGreaterThanOrEqual(3);
    });

    test('Supports recruiter AI summary & interview questions and ensures removed AI tutor/code-review/resume endpoints are gone', async () => {
      const removedAssistant = await request(app)
        .post('/api/ai/assistant')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({ mode: 'learn', question: 'Test' });
      expect(removedAssistant.status).toBe(404);

      const removedCodeReview = await request(app)
        .post('/api/ai/code-review')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({ assignmentId: restApiAssignmentId, code: 'const x = 1;' });
      expect(removedCodeReview.status).toBe(404);

      const removedResume = await request(app)
        .post('/api/ai/resume-analysis')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({ resumeText: 'Test' });
      expect(removedResume.status).toBe(404);

      setAIProvidersForTesting({
        gemini: {
          name: 'gemini',
          isConfigured: () => true,
          async generateJSON() {
            return {
              provider: 'gemini',
              model: 'gemini-2.5-flash',
              text: JSON.stringify({
                evidenceSummary: 'Candidate passed REST API practical assignment with 5/5 automated tests.',
                verifiedMatches: ['REST API development'],
                gapsToProbe: ['MongoDB indexing'],
                assistanceObservation: 'No AI assistance used.',
                humanDecisionReminder: 'Final hiring decision remains with the recruiter.',
                questions: [
                  {
                    question: 'How did you validate empty task titles in your REST controller?',
                    competency: 'REST API development',
                    evidenceLink: 'Build a Task Management REST API',
                    whatToLookFor: 'Clear explanation of 400 validation and trim checks.',
                  },
                ],
              }),
            };
          },
        },
      });

      const recSum = await request(app)
        .post('/api/ai/recruiter-summary')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({ candidateId, jobId: createdJobId });
      expect(recSum.status).toBe(200);
      expect(recSum.body.summary.verifiedMatches).toContain('REST API development');

      const recQs = await request(app)
        .post('/api/ai/interview-questions')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({ candidateId, jobId: createdJobId });
      expect(recQs.status).toBe(200);
      expect(recQs.body.questions.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Seeded Demo Accounts Flow', () => {
    test('Seeded demo candidate and demo recruiter can sign in and access populated data', async () => {
      const demoCandLogin = await request(app).post('/api/auth/login').send({
        email: 'candidate.demo@skillshadow.app',
        password: 'DemoPass123!',
      });
      expect(demoCandLogin.status).toBe(200);
      expect(demoCandLogin.body.user.role).toBe('candidate');

      const candDash = await request(app)
        .get('/api/candidates/dashboard')
        .set('Authorization', `Bearer ${demoCandLogin.body.token}`);
      expect(candDash.status).toBe(200);
      expect(candDash.body.assessments.length).toBeGreaterThanOrEqual(1);
      expect(candDash.body.credentials.some((c) => c.credentialId === 'SS-CRED-DEMO2026')).toBe(true);

      const candJobs = await request(app)
        .get('/api/candidates/jobs')
        .set('Authorization', `Bearer ${demoCandLogin.body.token}`);
      expect(candJobs.status).toBe(200);
      expect(candJobs.body.jobs.length).toBeGreaterThanOrEqual(6);
      const firstJobMatch = candJobs.body.jobs[0].profileMatch;
      expect(typeof firstJobMatch.currentPercentage).toBe('number');
      expect(typeof firstJobMatch.requiredPercentage).toBe('number');
      expect(Array.isArray(firstJobMatch.whatToLearnItems)).toBe(true);

      const demoRecLogin = await request(app).post('/api/auth/login').send({
        email: 'recruiter.demo@skillshadow.app',
        password: 'DemoPass123!',
      });
      expect(demoRecLogin.status).toBe(200);
      expect(demoRecLogin.body.user.role).toBe('recruiter');

      const recDash = await request(app)
        .get('/api/recruiters/dashboard')
        .set('Authorization', `Bearer ${demoRecLogin.body.token}`);
      expect(recDash.status).toBe(200);
      expect(recDash.body.stats.publishedJobs).toBeGreaterThanOrEqual(6);
      expect(recDash.body.stats.visibleCandidatesCount).toBeGreaterThanOrEqual(3);

      // Verify aspect-wise, skill-wise, and total % comparison across seeded candidates
      const dirRes = await request(app)
        .get('/api/recruiters/candidates')
        .set('Authorization', `Bearer ${demoRecLogin.body.token}`);
      expect(dirRes.status).toBe(200);
      const alex = dirRes.body.candidates.find((c) => c.fullName.includes('Alex Morgan'));
      const maya = dirRes.body.candidates.find((c) => c.fullName.includes('Maya Lin'));
      expect(alex).toBeTruthy();
      expect(maya).toBeTruthy();
      expect(alex.aspectBreakdown).toHaveLength(6);
      expect(alex.skillBreakdown.length).toBeGreaterThanOrEqual(2);

      const cmpRes = await request(app)
        .post('/api/recruiters/compare')
        .set('Authorization', `Bearer ${demoRecLogin.body.token}`)
        .send({ candidateIds: [alex.candidateId, maya.candidateId] });
      expect(cmpRes.status).toBe(200);
      expect(cmpRes.body.comparable).toBe(true);
      expect(cmpRes.body.humanDifferentiators.length).toBeGreaterThanOrEqual(2);
      expect(cmpRes.body.comparison[0].totalPercentage).toBeGreaterThan(0);
    });
  });
});
