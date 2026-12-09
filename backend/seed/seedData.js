import bcrypt from 'bcryptjs';
import { Competency } from '../models/Competency.js';
import { LearningModule } from '../models/LearningModule.js';
import { Assignment } from '../models/Assignment.js';
import { User } from '../models/User.js';
import { CandidateProfile } from '../models/CandidateProfile.js';
import { RecruiterProfile } from '../models/RecruiterProfile.js';
import { Job } from '../models/Job.js';
import { Submission } from '../models/Submission.js';
import { Assessment } from '../models/Assessment.js';
import { SkillEvidence } from '../models/SkillEvidence.js';
import { Credential } from '../models/Credential.js';
import { Application } from '../models/Application.js';
import { LearningRoadmap } from '../models/LearningRoadmap.js';
import { evaluateSubmissionDeterministically } from '../services/assessment/assessmentEngine.js';
import { generateDeterministicRoadmap } from '../services/skill/roadmapService.js';

const JUNIOR_MERN_COMPETENCIES = [
  {
    code: 'MERN-01',
    name: 'HTML and CSS',
    role: 'Junior MERN Stack Developer',
    category: 'Frontend Foundations',
    requiredLevel: 'intermediate',
    order: 1,
    learningOutcomes: [
      'Build semantic, accessible HTML5 layouts using landmarks and form controls',
      'Implement responsive layouts using CSS Flexbox, Grid, and media queries',
    ],
    assessmentCriteria: ['Semantic markup', 'Responsive layout accuracy', 'Accessible form labels'],
    relatedTaskTitles: ['Responsive Portfolio & Semantic Form Layout'],
    keywords: ['html', 'html5', 'css', 'css3', 'flexbox', 'grid', 'responsive'],
  },
  {
    code: 'MERN-02',
    name: 'JavaScript fundamentals',
    role: 'Junior MERN Stack Developer',
    category: 'Core Language',
    requiredLevel: 'intermediate',
    order: 2,
    learningOutcomes: [
      'Use ES6+ syntax, closures, array methods, and immutability patterns cleanly',
      'Handle asynchronous workflows with Promises and async/await error handling',
    ],
    assessmentCriteria: ['Pure data transformations', 'Async error handling', 'Edge-case coverage'],
    relatedTaskTitles: ['Async Data Aggregator & Validator'],
    keywords: ['javascript', 'es6', 'async', 'await', 'promises', 'closures', 'js'],
  },
  {
    code: 'MERN-03',
    name: 'React',
    role: 'Junior MERN Stack Developer',
    category: 'Frontend Framework',
    requiredLevel: 'intermediate',
    order: 3,
    learningOutcomes: [
      'Compose reusable React components with props, state, and custom hooks',
      'Manage client-side routing, controlled forms, and loading/error UI states',
    ],
    assessmentCriteria: ['State immutability', 'Component decomposition', 'Predictable hook effects'],
    relatedTaskTitles: ['Task Filter & State Reducer Logic'],
    keywords: ['react', 'reactjs', 'hooks', 'jsx', 'components', 'state'],
  },
  {
    code: 'MERN-04',
    name: 'Node.js',
    role: 'Junior MERN Stack Developer',
    category: 'Backend Runtime',
    requiredLevel: 'intermediate',
    order: 4,
    learningOutcomes: [
      'Organize modular Node.js ES modules and environment configuration',
      'Handle asynchronous I/O, streams, and structured error propagation safely',
    ],
    assessmentCriteria: ['Module separation', 'Non-blocking async handling', 'Safe input parsing'],
    relatedTaskTitles: ['Node Config & Structured Logger Module'],
    keywords: ['node', 'nodejs', 'node.js', 'npm', 'modules'],
  },
  {
    code: 'MERN-05',
    name: 'Express.js',
    role: 'Junior MERN Stack Developer',
    category: 'Backend Framework',
    requiredLevel: 'intermediate',
    order: 5,
    learningOutcomes: [
      'Structure Express routers, controllers, and centralized error middleware',
      'Validate request payloads and return consistent HTTP status codes',
    ],
    assessmentCriteria: ['Router/controller separation', 'Middleware chaining', 'Centralized error handling'],
    relatedTaskTitles: ['Express Task Router & Middleware'],
    keywords: ['express', 'expressjs', 'express.js', 'middleware', 'router'],
  },
  {
    code: 'MERN-06',
    name: 'REST API development',
    role: 'Junior MERN Stack Developer',
    category: 'API Engineering',
    requiredLevel: 'intermediate',
    order: 6,
    learningOutcomes: [
      'Design resource-oriented REST endpoints supporting full CRUD operations',
      'Implement input validation, 400/404/500 responses, and clean JSON contracts',
    ],
    assessmentCriteria: ['CRUD completeness', 'Validation & status codes', 'Clean controller structure'],
    relatedTaskTitles: ['Build a Task Management REST API'],
    keywords: ['rest', 'rest api', 'restful', 'crud', 'http', 'api'],
  },
  {
    code: 'MERN-07',
    name: 'MongoDB',
    role: 'Junior MERN Stack Developer',
    category: 'Database',
    requiredLevel: 'intermediate',
    order: 7,
    learningOutcomes: [
      'Model documents and references cleanly using Mongoose schemas and indexes',
      'Write safe CRUD queries with validation and projection controls',
    ],
    assessmentCriteria: ['Schema design', 'Index usage', 'Query filtering & validation'],
    relatedTaskTitles: ['Task Schema Validation & Query Builder'],
    keywords: ['mongodb', 'mongoose', 'nosql', 'database', 'schema'],
  },
  {
    code: 'MERN-08',
    name: 'Authentication and authorization',
    role: 'Junior MERN Stack Developer',
    category: 'Security',
    requiredLevel: 'intermediate',
    order: 8,
    learningOutcomes: [
      'Hash passwords securely and verify JWT bearer tokens on protected routes',
      'Enforce role-based authorization and ownership checks in backend middleware',
    ],
    assessmentCriteria: ['Role guard logic', 'Token verification', 'Least-privilege access checks'],
    relatedTaskTitles: ['JWT & Role-Based Guard Middleware'],
    keywords: ['jwt', 'auth', 'authentication', 'authorization', 'bcrypt', 'rbac', 'security'],
  },
  {
    code: 'MERN-09',
    name: 'Git and GitHub',
    role: 'Junior MERN Stack Developer',
    category: 'Collaboration',
    requiredLevel: 'beginner',
    order: 9,
    learningOutcomes: [
      'Manage feature branches, clean commits, pull requests, and merge conflicts',
      'Use .gitignore to prevent committing secrets or build artifacts',
    ],
    assessmentCriteria: ['Branching workflow', 'Secret hygiene', 'Clear commit messages'],
    relatedTaskTitles: ['Git Workflow & Release Checklist'],
    keywords: ['git', 'github', 'version control', 'pr', 'branching'],
  },
  {
    code: 'MERN-10',
    name: 'Deployment',
    role: 'Junior MERN Stack Developer',
    category: 'DevOps & Hosting',
    requiredLevel: 'beginner',
    order: 10,
    learningOutcomes: [
      'Configure environment variables, CORS, and production builds for Vercel & Render',
      'Account for ephemeral server storage and free-tier health checks',
    ],
    assessmentCriteria: ['Env var separation', 'CORS/security headers', 'Health check readiness'],
    relatedTaskTitles: ['Production Readiness & Env Validator'],
    keywords: ['deployment', 'vercel', 'render', 'env', 'ci/cd', 'production'],
  },
];

const SECONDARY_ROLE_COMPETENCIES = [
  {
    code: 'FE-01',
    name: 'HTML and CSS',
    role: 'Frontend Developer',
    category: 'Frontend Foundations',
    requiredLevel: 'intermediate',
    order: 1,
    learningOutcomes: ['Semantic HTML5 and responsive CSS Grid/Flexbox layouts'],
    assessmentCriteria: ['Accessibility', 'Responsive breakpoints'],
    relatedTaskTitles: ['Responsive UI Layout'],
    keywords: ['html', 'css', 'flexbox', 'grid'],
  },
  {
    code: 'FE-02',
    name: 'JavaScript fundamentals',
    role: 'Frontend Developer',
    category: 'Core Language',
    requiredLevel: 'intermediate',
    order: 2,
    learningOutcomes: ['DOM manipulation, async fetch handling, ES6 modules'],
    assessmentCriteria: ['Async error handling', 'Pure functions'],
    relatedTaskTitles: ['Async Data Aggregator'],
    keywords: ['javascript', 'es6', 'async'],
  },
  {
    code: 'FE-03',
    name: 'React',
    role: 'Frontend Developer',
    category: 'Frontend Framework',
    requiredLevel: 'advanced',
    order: 3,
    learningOutcomes: ['Component architecture, hooks, state management, routing'],
    assessmentCriteria: ['State predictability', 'Performance'],
    relatedTaskTitles: ['Task Filter & State Reducer Logic'],
    keywords: ['react', 'hooks', 'router'],
  },
  {
    code: 'BE-01',
    name: 'Node.js',
    role: 'Backend Developer',
    category: 'Backend Runtime',
    requiredLevel: 'intermediate',
    order: 1,
    learningOutcomes: ['Async I/O, environment config, modular architecture'],
    assessmentCriteria: ['Clean modules', 'Error propagation'],
    relatedTaskTitles: ['Node Config Module'],
    keywords: ['node', 'nodejs'],
  },
  {
    code: 'BE-02',
    name: 'REST API development',
    role: 'Backend Developer',
    category: 'API Engineering',
    requiredLevel: 'advanced',
    order: 2,
    learningOutcomes: ['CRUD APIs, validation, error handling, HTTP semantics'],
    assessmentCriteria: ['Status codes', 'Validation'],
    relatedTaskTitles: ['Build a Task Management REST API'],
    keywords: ['rest', 'express', 'api'],
  },
  {
    code: 'BE-03',
    name: 'MongoDB',
    role: 'Backend Developer',
    category: 'Database',
    requiredLevel: 'intermediate',
    order: 3,
    learningOutcomes: ['Mongoose schemas, indexing, data modeling'],
    assessmentCriteria: ['Schema validation', 'Query safety'],
    relatedTaskTitles: ['Task Schema Validation'],
    keywords: ['mongodb', 'mongoose'],
  },
  {
    code: 'FS-01',
    name: 'React',
    role: 'Full-Stack Developer',
    category: 'Frontend Framework',
    requiredLevel: 'intermediate',
    order: 1,
    learningOutcomes: ['SPA architecture and API integration'],
    assessmentCriteria: ['State management', 'UX feedback'],
    relatedTaskTitles: ['Task Filter & State Reducer Logic'],
    keywords: ['react', 'frontend'],
  },
  {
    code: 'FS-02',
    name: 'REST API development',
    role: 'Full-Stack Developer',
    category: 'API Engineering',
    requiredLevel: 'intermediate',
    order: 2,
    learningOutcomes: ['Express CRUD APIs and validation'],
    assessmentCriteria: ['REST design', 'Error handling'],
    relatedTaskTitles: ['Build a Task Management REST API'],
    keywords: ['rest', 'express', 'node'],
  },
  {
    code: 'FS-03',
    name: 'Authentication and authorization',
    role: 'Full-Stack Developer',
    category: 'Security',
    requiredLevel: 'intermediate',
    order: 3,
    learningOutcomes: ['JWT auth and RBAC middleware'],
    assessmentCriteria: ['Token checks', 'Role guards'],
    relatedTaskTitles: ['JWT & Role-Based Guard Middleware'],
    keywords: ['jwt', 'auth', 'security'],
  },
];

const DEFAULT_RUBRIC = [
  {
    key: 'functionalCorrectness',
    criterion: 'Functional correctness',
    weight: 35,
    description: 'Verified by automated unit/integration test cases executed in the sandbox.',
  },
  {
    key: 'apiAndDatabase',
    criterion: 'API and database implementation',
    weight: 20,
    description: 'Clean route/controller handlers, CRUD operations, and data model integrity.',
  },
  {
    key: 'codeQuality',
    criterion: 'Code quality',
    weight: 15,
    description: 'Modular functions, readability, consistent conventions, and maintainability.',
  },
  {
    key: 'validationAndErrorHandling',
    criterion: 'Validation and error handling',
    weight: 10,
    description: 'Input validation, safe defaults, and explicit error responses (400/404/500).',
  },
  {
    key: 'problemSolving',
    criterion: 'Problem-solving',
    weight: 10,
    description: 'Edge-case handling and practical design tradeoffs.',
  },
  {
    key: 'technicalUnderstanding',
    criterion: 'Technical understanding',
    weight: 10,
    description: 'Written explanation clarity and core architectural reasoning.',
  },
];

const RESOURCE_CATALOG = {
  'HTML and CSS': [
    { title: 'MDN: Learn Web Development - HTML & CSS', url: 'https://developer.mozilla.org/en-US/docs/Learn', provider: 'MDN Web Docs', type: 'Guide' },
    { title: 'CSS-Tricks: A Complete Guide to Flexbox', url: 'https://css-tricks.com/snippets/css/a-guide-to-flexbox/', provider: 'CSS-Tricks', type: 'Reference' },
  ],
  'JavaScript fundamentals': [
    { title: 'javascript.info — Modern JavaScript Tutorial', url: 'https://javascript.info/', provider: 'JavaScript.info', type: 'Interactive Book' },
    { title: 'MDN: Using Promises & async/await', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises', provider: 'MDN Web Docs', type: 'Guide' },
  ],
  React: [
    { title: 'React Official Documentation (Learn React)', url: 'https://react.dev/learn', provider: 'react.dev', type: 'Official Docs' },
  ],
  'Node.js': [
    { title: 'Node.js Official Learn Portal', url: 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs', provider: 'Node.js', type: 'Official Docs' },
  ],
  'Express.js': [
    { title: 'Express.js Routing & Error Handling Guide', url: 'https://expressjs.com/en/guide/routing.html', provider: 'Express.js', type: 'Official Docs' },
  ],
  'REST API development': [
    { title: 'MDN: HTTP Methods & Status Codes', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status', provider: 'MDN Web Docs', type: 'Reference' },
    { title: 'Express Error Handling Best Practices', url: 'https://expressjs.com/en/guide/error-handling.html', provider: 'Express.js', type: 'Official Docs' },
  ],
  MongoDB: [
    { title: 'MongoDB University Free Courses', url: 'https://learn.mongodb.com/', provider: 'MongoDB University', type: 'Free Course' },
    { title: 'Mongoose Official Schema & Validation Docs', url: 'https://mongoosejs.com/docs/validation.html', provider: 'Mongoose', type: 'Official Docs' },
  ],
  'Authentication and authorization': [
    { title: 'OWASP Authentication Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html', provider: 'OWASP', type: 'Security Guide' },
  ],
  'Git and GitHub': [
    { title: 'GitHub Skills Interactive Courses', url: 'https://skills.github.com/', provider: 'GitHub', type: 'Interactive' },
  ],
  Deployment: [
    { title: 'Render Web Services Quickstart', url: 'https://render.com/docs/deploy-node-express-app', provider: 'Render', type: 'Docs' },
    { title: 'Vercel Vite Deployment Docs', url: 'https://vercel.com/docs/frameworks/vite', provider: 'Vercel', type: 'Docs' },
  ],
};

const ASSIGNMENTS_DATA = [
  {
    slug: 'task-management-rest-api',
    title: 'Build a Task Management REST API',
    role: 'Junior MERN Stack Developer',
    competencyName: 'REST API development',
    difficulty: 'Intermediate',
    language: 'javascript',
    estimatedMinutes: 45,
    timeLimitMinutes: 60,
    description:
      'Implement a clean, validated Task Management REST controller/router module supporting creating, retrieving, updating, and deleting tasks with proper HTTP status codes (201, 200, 400, 404) and structured error handling.',
    requirements: [
      'Create a task (POST /tasks): validate non-empty string title, optional status ("todo" | "in_progress" | "done"), return 201 with created task.',
      'Retrieve tasks (GET /tasks): return 200 with array of tasks, optionally filtered by status query param.',
      'Update a task (PUT /tasks/:id): validate task exists (404 if missing) and payload fields (400 if invalid status/empty title), return 200.',
      'Delete a task (DELETE /tasks/:id): remove task or return 404 if not found, return 200.',
      'Handle malformed inputs cleanly with { error: string } JSON responses.',
    ],
    expectedPatterns: ['status\\(\\s*201', 'status\\(\\s*400', 'status\\(\\s*404', 'trim\\(', 'createTask|post'],
    passingScore: 65,
    starterCode: `/**
 * SkillShadow Practical Assignment: Task Management REST API
 * Implement createTaskHandler() returning an Express-compatible handler object:
 * { createTask, getTasks, updateTask, deleteTask }
 * Each method receives (req, res) where:
 *   req = { body, params, query }
 *   res = { status(code) { ...; return res; }, json(payload) { ... } }
 */
function createTaskController() {
  const tasks = [];
  let nextId = 1;
  const ALLOWED_STATUSES = ['todo', 'in_progress', 'done'];

  function createTask(req, res) {
    // TODO: Validate req.body.title (non-empty string) and optional status
    // Return 201 with { task } or 400 with { error }
    return res.status(501).json({ error: 'Not implemented yet' });
  }

  function getTasks(req, res) {
    // TODO: Return 200 with { tasks: [...] }, filtering by req.query.status if provided
    return res.status(501).json({ error: 'Not implemented yet' });
  }

  function updateTask(req, res) {
    // TODO: Find task by req.params.id, validate fields, return 404 if missing, 400 if invalid, 200 with { task }
    return res.status(501).json({ error: 'Not implemented yet' });
  }

  function deleteTask(req, res) {
    // TODO: Delete task by req.params.id, return 404 if missing, 200 with { deleted: true }
    return res.status(501).json({ error: 'Not implemented yet' });
  }

  return { createTask, getTasks, updateTask, deleteTask };
}

module.exports = { createTaskController };
`,
    testSuiteCode: `
const { createTaskController } = module.exports;

function mockRes() {
  const out = { statusCode: 200, body: null };
  const res = {
    status(code) { out.statusCode = code; return res; },
    json(data) { out.body = data; return res; },
  };
  return { res, out };
}

test('POST createTask validates empty title and returns 400', () => {
  const ctrl = createTaskController();
  const { res, out } = mockRes();
  ctrl.createTask({ body: { title: '   ' }, params: {}, query: {} }, res);
  assert.strictEqual(out.statusCode, 400);
  assert.ok(out.body && out.body.error, 'Expected error message on 400');
});

test('POST createTask creates valid task with 201', () => {
  const ctrl = createTaskController();
  const { res, out } = mockRes();
  ctrl.createTask({ body: { title: 'Build API', status: 'todo' }, params: {}, query: {} }, res);
  assert.strictEqual(out.statusCode, 201);
  assert.ok(out.body && out.body.task && out.body.task.id, 'Expected created task with id');
  assert.strictEqual(out.body.task.title, 'Build API');
});

test('GET getTasks returns created tasks and supports status filter', () => {
  const ctrl = createTaskController();
  ctrl.createTask({ body: { title: 'Task A', status: 'todo' }, params: {}, query: {} }, mockRes().res);
  ctrl.createTask({ body: { title: 'Task B', status: 'done' }, params: {}, query: {} }, mockRes().res);
  const { res, out } = mockRes();
  ctrl.getTasks({ body: {}, params: {}, query: { status: 'done' } }, res);
  assert.strictEqual(out.statusCode, 200);
  assert.strictEqual(out.body.tasks.length, 1);
  assert.strictEqual(out.body.tasks[0].title, 'Task B');
});

test('PUT updateTask updates existing task and returns 404 when missing', () => {
  const ctrl = createTaskController();
  const c = mockRes();
  ctrl.createTask({ body: { title: 'Initial' }, params: {}, query: {} }, c.res);
  const id = String(c.out.body.task.id);

  const upd = mockRes();
  ctrl.updateTask({ body: { status: 'in_progress' }, params: { id }, query: {} }, upd.res);
  assert.strictEqual(upd.out.statusCode, 200);
  assert.strictEqual(upd.out.body.task.status, 'in_progress');

  const miss = mockRes();
  ctrl.updateTask({ body: { title: 'Nope' }, params: { id: '99999' }, query: {} }, miss.res);
  assert.strictEqual(miss.out.statusCode, 404);
});

test('DELETE deleteTask removes task and returns 404 on second delete', () => {
  const ctrl = createTaskController();
  const c = mockRes();
  ctrl.createTask({ body: { title: 'Temp Task' }, params: {}, query: {} }, c.res);
  const id = String(c.out.body.task.id);

  const del1 = mockRes();
  ctrl.deleteTask({ body: {}, params: { id }, query: {} }, del1.res);
  assert.strictEqual(del1.out.statusCode, 200);

  const del2 = mockRes();
  ctrl.deleteTask({ body: {}, params: { id }, query: {} }, del2.res);
  assert.strictEqual(del2.out.statusCode, 404);
});
`,
    testCases: [
      { id: 'tc-1', name: 'Rejects empty/invalid task title with 400', description: 'Validation guard', weight: 1 },
      { id: 'tc-2', name: 'Creates task and returns HTTP 201', description: 'POST semantics', weight: 1 },
      { id: 'tc-3', name: 'Retrieves tasks and filters by status', description: 'GET filtering', weight: 1 },
      { id: 'tc-4', name: 'Updates task & handles missing ID with 404', description: 'PUT & 404 check', weight: 1 },
      { id: 'tc-5', name: 'Deletes task & prevents stale deletion', description: 'DELETE check', weight: 1 },
    ],
    writtenQuestions: [
      {
        id: 'wq-1',
        prompt: 'Why should REST APIs distinguish between 400 Bad Request, 404 Not Found, and 500 Internal Server Error?',
        expectedConcepts: ['validation', 'client', 'not found', 'status'],
      },
      {
        id: 'wq-2',
        prompt: 'How would you persist these tasks in MongoDB using Mongoose and handle invalid ObjectId errors?',
        expectedConcepts: ['schema', 'mongoose', 'objectid', 'middleware'],
      },
    ],
    rubric: DEFAULT_RUBRIC,
  },
  {
    slug: 'js-async-aggregator',
    title: 'Async Data Aggregator & Input Validator',
    role: 'Junior MERN Stack Developer',
    competencyName: 'JavaScript fundamentals',
    difficulty: 'Beginner',
    language: 'javascript',
    estimatedMinutes: 30,
    timeLimitMinutes: 45,
    description:
      'Build an asynchronous score aggregator that fetches candidate records from an async fetcher, filters invalid entries, and computes verified averages without throwing unhandled rejections.',
    requirements: [
      'Export async function summarizeSubmissions(fetchRows) that awaits fetchRows().',
      'Discard rows missing numeric score (0-100) or non-empty skillName.',
      'Group valid rows by skillName and return { averageScore, totalValid, bySkill }.',
      'Throw a descriptive Error if fetchRows is not a function.',
    ],
    expectedPatterns: ['async', 'await', 'reduce|for', 'typeof'],
    passingScore: 65,
    starterCode: `async function summarizeSubmissions(fetchRows) {
  if (typeof fetchRows !== 'function') {
    throw new Error('fetchRows must be a function');
  }
  // TODO: await fetchRows(), filter valid entries (skillName string & score 0..100), compute averages
  return { averageScore: 0, totalValid: 0, bySkill: {} };
}

module.exports = { summarizeSubmissions };
`,
    testSuiteCode: `
const { summarizeSubmissions } = module.exports;

test('throws clear error when fetchRows is not a function', async () => {
  let threw = false;
  try {
    await summarizeSubmissions(null);
  } catch (e) {
    threw = true;
  }
  assert.strictEqual(threw, true);
});

test('ignores malformed rows and computes overall & per-skill averages', async () => {
  const result = await summarizeSubmissions(async () => [
    { skillName: 'React', score: 80 },
    { skillName: 'React', score: 90 },
    { skillName: 'MongoDB', score: 70 },
    { skillName: '', score: 100 },
    { skillName: 'Node.js', score: 150 },
  ]);
  assert.strictEqual(result.totalValid, 3);
  assert.strictEqual(result.averageScore, 80);
  assert.strictEqual(result.bySkill.React, 85);
  assert.strictEqual(result.bySkill.MongoDB, 70);
});
`,
    testCases: [
      { id: 'tc-js-1', name: 'Validates fetchRows argument type', description: 'Type guard', weight: 1 },
      { id: 'tc-js-2', name: 'Filters invalid rows and computes averages', description: 'Async aggregation', weight: 1 },
    ],
    writtenQuestions: [
      {
        id: 'wq-js-1',
        prompt: 'Explain how async/await handles rejected promises compared to .then/.catch chains.',
        expectedConcepts: ['try', 'catch', 'promise', 'reject'],
      },
    ],
    rubric: DEFAULT_RUBRIC,
  },
  {
    slug: 'jwt-rbac-guard-middleware',
    title: 'JWT & Role-Based Guard Middleware',
    role: 'Junior MERN Stack Developer',
    competencyName: 'Authentication and authorization',
    difficulty: 'Intermediate',
    language: 'javascript',
    estimatedMinutes: 35,
    timeLimitMinutes: 50,
    description:
      'Implement Express-style authentication and role-based authorization middleware functions that verify Bearer tokens using an injected verifier and reject unauthorized roles.',
    requirements: [
      'requireAuth(verifyFn): reads Authorization Bearer header, returns 401 if missing/invalid, attaches req.user and calls next().',
      'requireRole(...roles): returns 401 if req.user missing, 403 if req.user.role not in roles, else calls next().',
    ],
    expectedPatterns: ['Bearer ', 'status\\(\\s*401', 'status\\(\\s*403', 'next\\('],
    passingScore: 65,
    starterCode: `function createAuthGuards(verifyToken) {
  function requireAuth(req, res, next) {
    // TODO: extract Bearer token, call verifyToken(token), attach req.user, call next()
    return res.status(401).json({ error: 'Not implemented' });
  }

  function requireRole(...allowedRoles) {
    return (req, res, next) => {
      // TODO: enforce req.user and allowedRoles
      return res.status(403).json({ error: 'Not implemented' });
    };
  }

  return { requireAuth, requireRole };
}

module.exports = { createAuthGuards };
`,
    testSuiteCode: `
const { createAuthGuards } = module.exports;

function mockRes() {
  const out = { statusCode: 200, body: null };
  const res = {
    status(c) { out.statusCode = c; return res; },
    json(b) { out.body = b; return res; },
  };
  return { res, out };
}

test('requireAuth rejects missing Bearer header with 401', () => {
  const { requireAuth } = createAuthGuards(() => ({ id: '1', role: 'candidate' }));
  const { res, out } = mockRes();
  let nextCalled = false;
  requireAuth({ headers: {} }, res, () => { nextCalled = true; });
  assert.strictEqual(nextCalled, false);
  assert.strictEqual(out.statusCode, 401);
});

test('requireAuth attaches req.user and calls next on valid token', () => {
  const { requireAuth } = createAuthGuards((tok) => (tok === 'valid-jwt' ? { id: 'u1', role: 'recruiter' } : null));
  const { res } = mockRes();
  const req = { headers: { authorization: 'Bearer valid-jwt' } };
  let nextCalled = false;
  requireAuth(req, res, () => { nextCalled = true; });
  assert.strictEqual(nextCalled, true);
  assert.strictEqual(req.user.role, 'recruiter');
});

test('requireRole blocks candidate from recruiter route with 403', () => {
  const { requireRole } = createAuthGuards(() => null);
  const { res, out } = mockRes();
  let nextCalled = false;
  requireRole('recruiter')({ user: { id: 'u2', role: 'candidate' } }, res, () => { nextCalled = true; });
  assert.strictEqual(nextCalled, false);
  assert.strictEqual(out.statusCode, 403);
});
`,
    testCases: [
      { id: 'tc-auth-1', name: 'Blocks missing Bearer header with 401', description: 'Auth check', weight: 1 },
      { id: 'tc-auth-2', name: 'Attaches decoded user and calls next', description: 'Token verification', weight: 1 },
      { id: 'tc-auth-3', name: 'Blocks unauthorized role with 403', description: 'RBAC check', weight: 1 },
    ],
    writtenQuestions: [
      {
        id: 'wq-auth-1',
        prompt: 'Why must role checks always be enforced in the backend even if the React UI hides restricted buttons?',
        expectedConcepts: ['client', 'bypass', 'api', 'server'],
      },
    ],
    rubric: DEFAULT_RUBRIC,
  },
  {
    slug: 'mongodb-query-builder',
    title: 'MongoDB Schema Validation & Query Builder',
    role: 'Junior MERN Stack Developer',
    competencyName: 'MongoDB',
    difficulty: 'Intermediate',
    language: 'javascript',
    estimatedMinutes: 30,
    timeLimitMinutes: 45,
    description:
      'Write a deterministic MongoDB filter & projection builder for candidate discovery that prevents unsafe query operators and respects privacy visibility flags.',
    requirements: [
      'buildCandidateFilter({ role, skill, minScore }): always enforce { recruiterVisibility: true }.',
      'Escape or sanitize string inputs so NoSQL operator objects like { $gt: "" } are rejected.',
      'Support filtering by demonstratedSkills.name and minimum verifiedScore.',
    ],
    expectedPatterns: ['recruiterVisibility', 'typeof', 'demonstratedSkills'],
    passingScore: 65,
    starterCode: `function buildCandidateFilter(input = {}) {
  // TODO: Always include recruiterVisibility: true and safely validate string/number filters
  return {};
}

module.exports = { buildCandidateFilter };
`,
    testSuiteCode: `
const { buildCandidateFilter } = module.exports;

test('always enforces recruiterVisibility: true', () => {
  const filter = buildCandidateFilter({});
  assert.strictEqual(filter.recruiterVisibility, true);
});

test('ignores NoSQL injection objects and applies valid skill/minScore', () => {
  const filter = buildCandidateFilter({
    role: { $ne: '' },
    skill: 'MongoDB',
    minScore: 70,
  });
  assert.strictEqual(filter.recruiterVisibility, true);
  assert.strictEqual(filter.targetRole, undefined);
  assert.ok(JSON.stringify(filter).includes('MongoDB'));
});
`,
    testCases: [
      { id: 'tc-db-1', name: 'Enforces recruiterVisibility privacy flag', description: 'Privacy query guard', weight: 1 },
      { id: 'tc-db-2', name: 'Rejects operator object injection', description: 'NoSQL injection prevention', weight: 1 },
    ],
    writtenQuestions: [
      {
        id: 'wq-db-1',
        prompt: 'Why should MongoDB queries on user-supplied query params validate primitive types before passing them to find()?',
        expectedConcepts: ['injection', 'operator', 'validation', 'index'],
      },
    ],
    rubric: DEFAULT_RUBRIC,
  },
  {
    slug: 'react-state-reducer-logic',
    title: 'React Assignment Filter & Reducer State Logic',
    role: 'Junior MERN Stack Developer',
    competencyName: 'React',
    difficulty: 'Intermediate',
    language: 'javascript',
    estimatedMinutes: 30,
    timeLimitMinutes: 45,
    description:
      'Implement an immutable React reducer and selector helper for managing candidate assignment filters and completion state cleanly.',
    requirements: [
      'assignmentReducer(state, action): handle SET_FILTER, MARK_COMPLETED, RESET without mutating input state.',
      'selectVisibleAssignments(state): filter by difficulty and search query case-insensitively.',
    ],
    expectedPatterns: ['switch', 'action\\.type', '\\.\\.\\.state', 'filter\\('],
    passingScore: 65,
    starterCode: `function assignmentReducer(state, action) {
  // TODO: immutably handle SET_FILTER, MARK_COMPLETED, RESET
  return state;
}

function selectVisibleAssignments(state) {
  // TODO: return filtered items matching state.filterDifficulty and state.search
  return state.items || [];
}

module.exports = { assignmentReducer, selectVisibleAssignments };
`,
    testSuiteCode: `
const { assignmentReducer, selectVisibleAssignments } = module.exports;

test('updates filter immutably without mutating original state', () => {
  const initial = { items: [{ id: '1', title: 'REST API', difficulty: 'Intermediate' }], filterDifficulty: 'All', search: '', completedIds: [] };
  const next = assignmentReducer(initial, { type: 'SET_FILTER', payload: { filterDifficulty: 'Intermediate' } });
  assert.strictEqual(initial.filterDifficulty, 'All');
  assert.strictEqual(next.filterDifficulty, 'Intermediate');
});

test('selectVisibleAssignments filters by difficulty and search term', () => {
  const state = {
    items: [
      { id: '1', title: 'Task REST API', difficulty: 'Intermediate' },
      { id: '2', title: 'CSS Grid Layout', difficulty: 'Beginner' },
    ],
    filterDifficulty: 'Intermediate',
    search: 'rest',
    completedIds: [],
  };
  const visible = selectVisibleAssignments(state);
  assert.strictEqual(visible.length, 1);
  assert.strictEqual(visible[0].id, '1');
});
`,
    testCases: [
      { id: 'tc-react-1', name: 'Maintains state immutability on actions', description: 'Reducer purity', weight: 1 },
      { id: 'tc-react-2', name: 'Filters items accurately via selector', description: 'Derived state', weight: 1 },
    ],
    writtenQuestions: [
      {
        id: 'wq-react-1',
        prompt: 'Why is state immutability important for React re-rendering and predictable UI updates?',
        expectedConcepts: ['reference', 'render', 'pure', 'mutation'],
      },
    ],
    rubric: DEFAULT_RUBRIC,
  },
  {
    slug: 'html-css-layout-validator',
    title: 'Semantic Card & Accessible Form Validator',
    role: 'Junior MERN Stack Developer',
    competencyName: 'HTML and CSS',
    difficulty: 'Beginner',
    language: 'javascript',
    estimatedMinutes: 25,
    timeLimitMinutes: 40,
    description:
      'Build a semantic HTML & CSS layout audit helper that validates form accessibility (labels, aria attributes) and computes responsive CSS grid column tracks.',
    requirements: [
      'validateAccessibleForm(fields): ensure every field has non-empty id, label, and valid type.',
      'computeGridColumns(viewportWidth): return 1 for <640px, 2 for 640-1023px, 3 for >=1024px.',
    ],
    expectedPatterns: ['function', 'filter|every', 'viewportWidth'],
    passingScore: 65,
    starterCode: `function validateAccessibleForm(fields = []) {
  // TODO: return { valid: boolean, missingLabels: string[] }
  return { valid: false, missingLabels: [] };
}

function computeGridColumns(viewportWidth) {
  // TODO: return 1, 2, or 3 based on responsive breakpoints
  return 1;
}

module.exports = { validateAccessibleForm, computeGridColumns };
`,
    testSuiteCode: `
const { validateAccessibleForm, computeGridColumns } = module.exports;

test('flags inputs missing accessible labels', () => {
  const res = validateAccessibleForm([
    { id: 'email', label: 'Email', type: 'email' },
    { id: 'pass', label: '', type: 'password' },
  ]);
  assert.strictEqual(res.valid, false);
  assert.deepStrictEqual(res.missingLabels, ['pass']);
});

test('computes responsive grid columns across breakpoints', () => {
  assert.strictEqual(computeGridColumns(375), 1);
  assert.strictEqual(computeGridColumns(768), 2);
  assert.strictEqual(computeGridColumns(1280), 3);
});
`,
    testCases: [
      { id: 'tc-hc-1', name: 'Detects inputs missing labels', description: 'Accessibility check', weight: 1 },
      { id: 'tc-hc-2', name: 'Computes responsive grid breakpoints', description: 'CSS Grid math', weight: 1 },
    ],
    writtenQuestions: [
      {
        id: 'wq-hc-1',
        prompt: 'Why are explicit <label for="..."> associations essential for keyboard and screen-reader accessibility?',
        expectedConcepts: ['screen', 'focus', 'accessible', 'semantic'],
      },
    ],
    rubric: DEFAULT_RUBRIC,
  },
  {
    slug: 'node-config-logger',
    title: 'Node.js Env Config & Structured Logger',
    role: 'Junior MERN Stack Developer',
    competencyName: 'Node.js',
    difficulty: 'Beginner',
    language: 'javascript',
    estimatedMinutes: 30,
    timeLimitMinutes: 45,
    description:
      'Implement a safe Node.js environment config loader that validates required keys and redacts secrets in structured JSON logs.',
    requirements: [
      'loadEnvConfig(envObj, requiredKeys): throws Error listing missing keys if any are absent.',
      'formatLogEntry(level, message, meta): masks keys matching /secret|key|token|password/i.',
    ],
    expectedPatterns: ['throw', 'Error', 'replace|REDACTED', 'JSON'],
    passingScore: 65,
    starterCode: `function loadEnvConfig(envObj = {}, requiredKeys = []) {
  // TODO: validate requiredKeys and return normalized config object
  return {};
}

function formatLogEntry(level, message, meta = {}) {
  // TODO: redact sensitive fields (secret, key, token, password) and return log object
  return { level, message, meta };
}

module.exports = { loadEnvConfig, formatLogEntry };
`,
    testSuiteCode: `
const { loadEnvConfig, formatLogEntry } = module.exports;

test('throws error when required env variable is missing', () => {
  let threw = false;
  try {
    loadEnvConfig({ PORT: '5000' }, ['PORT', 'JWT_SECRET']);
  } catch (e) {
    threw = e.message.includes('JWT_SECRET');
  }
  assert.strictEqual(threw, true);
});

test('redacts sensitive metadata fields in structured log', () => {
  const entry = formatLogEntry('info', 'Connected', { apiKey: 'secret123', port: 5000 });
  assert.strictEqual(entry.meta.port, 5000);
  assert.notStrictEqual(entry.meta.apiKey, 'secret123');
});
`,
    testCases: [
      { id: 'tc-node-1', name: 'Validates missing required env keys', description: 'Fail-fast startup', weight: 1 },
      { id: 'tc-node-2', name: 'Redacts secret/key fields from logs', description: 'Log hygiene', weight: 1 },
    ],
    writtenQuestions: [
      {
        id: 'wq-node-1',
        prompt: 'Why should Node.js services fail fast on missing environment variables at boot instead of failing lazily per request?',
        expectedConcepts: ['startup', 'runtime', 'config', 'fail'],
      },
    ],
    rubric: DEFAULT_RUBRIC,
  },
  {
    slug: 'express-middleware-chain',
    title: 'Express Error & Validation Middleware',
    role: 'Junior MERN Stack Developer',
    competencyName: 'Express.js',
    difficulty: 'Intermediate',
    language: 'javascript',
    estimatedMinutes: 35,
    timeLimitMinutes: 50,
    description:
      'Build reusable Express middleware for request body validation and centralized 4-argument error handling without leaking stack traces in production.',
    requirements: [
      'requireFields(fields): calls next() if all fields present, else returns 400 with { error, missing }.',
      'centralErrorHandler(isProd): returns 4-arg (err, req, res, next) middleware hiding internal messages on 500 in prod.',
    ],
    expectedPatterns: ['next\\(', 'status\\(\\s*400', 'status\\(', 'isProd'],
    passingScore: 65,
    starterCode: `function requireFields(fields = []) {
  return (req, res, next) => {
    // TODO: validate req.body contains all required non-empty fields
    return res.status(400).json({ error: 'Not implemented' });
  };
}

function centralErrorHandler(isProd = false) {
  return (err, req, res, next) => {
    // TODO: respond with err.statusCode || 500 and safe message
    return res.status(500).json({ error: 'Not implemented' });
  };
}

module.exports = { requireFields, centralErrorHandler };
`,
    testSuiteCode: `
const { requireFields, centralErrorHandler } = module.exports;

function mockRes() {
  const out = { statusCode: 200, body: null };
  const res = {
    status(c) { out.statusCode = c; return res; },
    json(b) { out.body = b; return res; },
  };
  return { res, out };
}

test('requireFields returns 400 when required field is missing', () => {
  const mw = requireFields(['title', 'email']);
  const { res, out } = mockRes();
  let calledNext = false;
  mw({ body: { title: 'Hi' } }, res, () => { calledNext = true; });
  assert.strictEqual(calledNext, false);
  assert.strictEqual(out.statusCode, 400);
});

test('centralErrorHandler masks internal 500 errors in production', () => {
  const errMw = centralErrorHandler(true);
  const { res, out } = mockRes();
  errMw(new Error('DB connection string leaked'), {}, res, () => {});
  assert.strictEqual(out.statusCode, 500);
  assert.strictEqual(String(out.body.error).includes('DB connection string'), false);
});
`,
    testCases: [
      { id: 'tc-exp-1', name: 'Blocks incomplete request bodies with 400', description: 'Middleware validation', weight: 1 },
      { id: 'tc-exp-2', name: 'Hides internal 500 details in production', description: 'Safe error middleware', weight: 1 },
    ],
    writtenQuestions: [
      {
        id: 'wq-exp-1',
        prompt: 'Why does Express require four parameters (err, req, res, next) to recognize an error-handling middleware?',
        expectedConcepts: ['arity', 'four', 'next', 'express'],
      },
    ],
    rubric: DEFAULT_RUBRIC,
  },
  {
    slug: 'git-workflow-hygiene-checker',
    title: 'Git Release Branch & Secret Hygiene Analyzer',
    role: 'Junior MERN Stack Developer',
    competencyName: 'Git and GitHub',
    difficulty: 'Beginner',
    language: 'javascript',
    estimatedMinutes: 25,
    timeLimitMinutes: 40,
    description:
      'Write a pre-commit policy checker that blocks commits containing .env secrets, node_modules, or invalid branch names.',
    requirements: [
      'checkCommitSafety({ branch, stagedFiles }): rejects main/master direct commits and blocks .env or node_modules paths.',
    ],
    expectedPatterns: ['\\.env', 'node_modules', 'main|master'],
    passingScore: 65,
    starterCode: `function checkCommitSafety({ branch = '', stagedFiles = [] }) {
  // TODO: return { safe: boolean, issues: string[] }
  return { safe: false, issues: ['Not implemented'] };
}

module.exports = { checkCommitSafety };
`,
    testSuiteCode: `
const { checkCommitSafety } = module.exports;

test('blocks .env secrets and node_modules from staged files', () => {
  const res = checkCommitSafety({ branch: 'feat/auth', stagedFiles: ['src/app.js', '.env', 'node_modules/x.js'] });
  assert.strictEqual(res.safe, false);
  assert.ok(res.issues.length >= 2);
});

test('allows clean feature branch commit', () => {
  const res = checkCommitSafety({ branch: 'feat/task-api', stagedFiles: ['backend/server.js', '.env.example'] });
  assert.strictEqual(res.safe, true);
});
`,
    testCases: [
      { id: 'tc-git-1', name: 'Detects staged .env and node_modules', description: 'Secret hygiene', weight: 1 },
      { id: 'tc-git-2', name: 'Approves clean feature branch commits', description: 'Branch policy', weight: 1 },
    ],
    writtenQuestions: [
      {
        id: 'wq-git-1',
        prompt: 'What steps should you take if an API key was accidentally committed to a Git branch?',
        expectedConcepts: ['revoke', 'rotate', 'gitignore', 'history'],
      },
    ],
    rubric: DEFAULT_RUBRIC,
  },
  {
    slug: 'deployment-env-cors-validator',
    title: 'Production Env & CORS Origin Validator',
    role: 'Junior MERN Stack Developer',
    competencyName: 'Deployment',
    difficulty: 'Beginner',
    language: 'javascript',
    estimatedMinutes: 25,
    timeLimitMinutes: 40,
    description:
      'Implement a deployment readiness checker for Render & Vercel free-tier deployments validating CORS origin lists and production secrets.',
    requirements: [
      'isOriginAllowed(origin, clientUrlCsv): validates origin against comma-separated CLIENT_URL list.',
      'checkDeployReadiness(env): verifies NODE_ENV=production has MONGODB_URI and strong JWT_SECRET (>=32 chars).',
    ],
    expectedPatterns: ['split', 'JWT_SECRET', 'MONGODB_URI', 'length'],
    passingScore: 65,
    starterCode: `function isOriginAllowed(origin, clientUrlCsv = '') {
  // TODO: match exact origin against comma-separated allowed URLs
  return false;
}

function checkDeployReadiness(env = {}) {
  // TODO: return { ready: boolean, errors: string[] }
  return { ready: false, errors: ['Not implemented'] };
}

module.exports = { isOriginAllowed, checkDeployReadiness };
`,
    testSuiteCode: `
const { isOriginAllowed, checkDeployReadiness } = module.exports;

test('allows configured Vercel frontend origin and rejects unknown origin', () => {
  assert.strictEqual(isOriginAllowed('https://skillshadow.vercel.app', 'http://localhost:5173,https://skillshadow.vercel.app'), true);
  assert.strictEqual(isOriginAllowed('https://evil.example.com', 'https://skillshadow.vercel.app'), false);
});

test('validates production MONGODB_URI and JWT_SECRET length', () => {
  const bad = checkDeployReadiness({ NODE_ENV: 'production', MONGODB_URI: '', JWT_SECRET: 'short' });
  assert.strictEqual(bad.ready, false);
  const ok = checkDeployReadiness({
    NODE_ENV: 'production',
    MONGODB_URI: 'mongodb+srv://cluster.mongodb.net/app',
    JWT_SECRET: 'a-very-long-random-production-secret-key-32plus',
  });
  assert.strictEqual(ok.ready, true);
});
`,
    testCases: [
      { id: 'tc-dep-1', name: 'Validates allowed CORS origins accurately', description: 'CORS policy', weight: 1 },
      { id: 'tc-dep-2', name: 'Checks production MongoDB & JWT strength', description: 'Deploy readiness', weight: 1 },
    ],
    writtenQuestions: [
      {
        id: 'wq-dep-1',
        prompt: 'Why should file uploads not be persisted to local disk on Render free-tier instances?',
        expectedConcepts: ['ephemeral', 'restart', 'memory', 'storage'],
      },
    ],
    rubric: DEFAULT_RUBRIC,
  },
];

export async function ensureSeededDatabase({ includeDemoUsers = false } = {}) {
  // 1. Seed Competencies
  const allCompetencies = [...JUNIOR_MERN_COMPETENCIES, ...SECONDARY_ROLE_COMPETENCIES];
  const compDocsByKey = new Map();

  for (const comp of allCompetencies) {
    const doc = await Competency.findOneAndUpdate(
      { code: comp.code },
      { ...comp, isSeededDemo: true },
      { upsert: true, returnDocument: 'after' }
    );
    compDocsByKey.set(`${comp.role}::${comp.name}`, doc);
  }

  // 2. Seed Learning Modules (for all 10 Junior MERN competencies)
  const moduleDocsByCompName = new Map();
  for (const comp of JUNIOR_MERN_COMPETENCIES) {
    const compDoc = compDocsByKey.get(`${comp.role}::${comp.name}`);
    const slug = `mern-${comp.code.toLowerCase()}-${comp.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    const mod = await LearningModule.findOneAndUpdate(
      { slug },
      {
        slug,
        title: `${comp.name} Mastery Module`,
        role: comp.role,
        competencyId: compDoc?._id,
        competencyName: comp.name,
        order: comp.order,
        estimatedHours: comp.order <= 3 ? 4 : 6,
        difficulty: comp.requiredLevel === 'beginner' ? 'Beginner' : 'Intermediate',
        summary: `Practical module covering ${comp.name} for Junior MERN Stack Developers, culminating in verifiable coding evidence.`,
        concepts: comp.keywords.map((k) => k.toUpperCase()),
        learningObjectives: comp.learningOutcomes,
        practicalTasks: comp.relatedTaskTitles.map((t, idx) => ({
          id: `${comp.code.toLowerCase()}-task-${idx + 1}`,
          title: t,
          description: `Complete the hands-on task for ${comp.name} and verify understanding.`,
        })),
        resources: RESOURCE_CATALOG[comp.name] || [],
        expectedOutcomes: comp.learningOutcomes,
        assessmentCriteria: comp.assessmentCriteria,
        isSeededDemo: true,
      },
      { upsert: true, returnDocument: 'after' }
    );
    moduleDocsByCompName.set(comp.name, mod);
  }

  // 3. Seed Practical Assignments
  const seededAssignments = [];
  for (const item of ASSIGNMENTS_DATA) {
    const mod = moduleDocsByCompName.get(item.competencyName);
    const doc = await Assignment.findOneAndUpdate(
      { slug: item.slug },
      {
        ...item,
        moduleId: mod?._id,
        isRecruiterAssessment: false,
        isPublished: true,
        isSeededDemo: true,
      },
      { upsert: true, returnDocument: 'after' }
    );
    seededAssignments.push(doc);
  }

  // 4. Optional clearly-labeled demonstration users & demo job
  if (includeDemoUsers) {
    const demoPassHash = await bcrypt.hash('DemoPass123!', 10);

    const recruiterUser = await User.findOneAndUpdate(
      { email: 'recruiter.demo@skillshadow.app' },
      {
        name: 'Elena Vance (Seeded Demo)',
        email: 'recruiter.demo@skillshadow.app',
        passwordHash: demoPassHash,
        role: 'recruiter',
      },
      { upsert: true, returnDocument: 'after' }
    );

    await RecruiterProfile.findOneAndUpdate(
      { userId: recruiterUser._id },
      {
        userId: recruiterUser._id,
        recruiterName: 'Elena Vance (Seeded Demo)',
        professionalEmail: 'recruiter.demo@skillshadow.app',
        companyName: 'TechNova Labs (Demo Company)',
        companyWebsite: 'https://technova.example.com',
        companySize: '51-200',
        industry: 'Developer Tools & SaaS',
        companyDescription: 'Seeded demonstration company evaluating Junior MERN developers via verifiable coding tasks.',
        location: 'Bengaluru / Remote',
        roleTitle: 'Engineering Hiring Lead',
      },
      { upsert: true, returnDocument: 'after' }
    );

    const restApiAssignment = seededAssignments.find((a) => a.slug === 'task-management-rest-api');
    const jsAssignment = seededAssignments.find((a) => a.slug === 'js-async-aggregator');
    const reactAssignment = seededAssignments.find((a) => a.slug === 'react-state-reducer-logic');
    const mongoAssignment = seededAssignments.find((a) => a.slug === 'mongodb-query-builder');
    const authAssignment = seededAssignments.find((a) => a.slug === 'jwt-rbac-guard-middleware');
    const expressAssignment = seededAssignments.find((a) => a.slug === 'express-middleware-chain');

    const seededJobsConfig = [
      {
        title: 'Junior MERN Stack Developer (Seeded Demo)',
        targetRole: 'Junior MERN Stack Developer',
        description:
          'Build and maintain RESTful Express APIs, MongoDB schemas, and modular React interfaces with automated test verification.',
        location: 'Remote',
        employmentType: 'Full-time',
        experienceLevel: '0-1 Years',
        requiredCompetencies: [
          { name: 'JavaScript fundamentals', requiredLevel: 'intermediate' },
          { name: 'React', requiredLevel: 'intermediate' },
          { name: 'Express.js', requiredLevel: 'intermediate' },
          { name: 'REST API development', requiredLevel: 'intermediate' },
          { name: 'MongoDB', requiredLevel: 'intermediate' },
        ],
        preferredCompetencies: [
          { name: 'Authentication and authorization', requiredLevel: 'intermediate' },
          { name: 'Git and GitHub', requiredLevel: 'beginner' },
        ],
        assessmentId: restApiAssignment?._id,
      },
      {
        title: 'Junior Frontend React Engineer',
        targetRole: 'Frontend Developer',
        description:
          'Craft responsive, accessible UI workflows in React using predictable reducer state management and clean CSS.',
        location: 'Bengaluru / Hybrid',
        employmentType: 'Full-time',
        experienceLevel: '0-1 Years',
        requiredCompetencies: [
          { name: 'HTML and CSS', requiredLevel: 'intermediate' },
          { name: 'JavaScript fundamentals', requiredLevel: 'intermediate' },
          { name: 'React', requiredLevel: 'intermediate' },
        ],
        preferredCompetencies: [{ name: 'Git and GitHub', requiredLevel: 'beginner' }],
        assessmentId: reactAssignment?._id,
      },
      {
        title: 'Backend Node.js & Express API Engineer',
        targetRole: 'Backend Developer',
        description:
          'Design secure Express middleware, input validation, JWT guards, and Mongoose persistence layers.',
        location: 'Remote',
        employmentType: 'Full-time',
        experienceLevel: '1-2 Years',
        requiredCompetencies: [
          { name: 'Node.js', requiredLevel: 'intermediate' },
          { name: 'Express.js', requiredLevel: 'intermediate' },
          { name: 'REST API development', requiredLevel: 'intermediate' },
          { name: 'MongoDB', requiredLevel: 'intermediate' },
          { name: 'Authentication and authorization', requiredLevel: 'intermediate' },
        ],
        preferredCompetencies: [{ name: 'Deployment', requiredLevel: 'beginner' }],
        assessmentId: expressAssignment?._id,
      },
      {
        title: 'Full-Stack JavaScript Intern',
        targetRole: 'Full-Stack Developer',
        description:
          'Work alongside senior product engineers building React dashboards and Node.js API endpoints with unit tests.',
        location: 'Remote',
        employmentType: 'Internship',
        experienceLevel: 'Student / Fresher',
        requiredCompetencies: [
          { name: 'JavaScript fundamentals', requiredLevel: 'beginner' },
          { name: 'React', requiredLevel: 'beginner' },
          { name: 'REST API development', requiredLevel: 'beginner' },
        ],
        preferredCompetencies: [{ name: 'Git and GitHub', requiredLevel: 'beginner' }],
        assessmentId: jsAssignment?._id,
      },
      {
        title: 'API Security & Auth Specialist (Junior)',
        targetRole: 'Backend Developer',
        description:
          'Focus on role-based access control, JWT authentication middleware, and safe MongoDB query construction.',
        location: 'Hyderabad / Hybrid',
        employmentType: 'Full-time',
        experienceLevel: '0-1 Years',
        requiredCompetencies: [
          { name: 'Authentication and authorization', requiredLevel: 'intermediate' },
          { name: 'Express.js', requiredLevel: 'intermediate' },
          { name: 'MongoDB', requiredLevel: 'intermediate' },
        ],
        preferredCompetencies: [{ name: 'Node.js', requiredLevel: 'intermediate' }],
        assessmentId: authAssignment?._id,
      },
      {
        title: 'Junior MongoDB & Platform Developer',
        targetRole: 'Full-Stack Developer',
        description:
          'Build resilient data access layers, schema validations, and Render/Vercel deployment pipelines.',
        location: 'Remote',
        employmentType: 'Contract',
        experienceLevel: '0-1 Years',
        requiredCompetencies: [
          { name: 'MongoDB', requiredLevel: 'intermediate' },
          { name: 'Node.js', requiredLevel: 'intermediate' },
          { name: 'Deployment', requiredLevel: 'beginner' },
        ],
        preferredCompetencies: [{ name: 'REST API development', requiredLevel: 'intermediate' }],
        assessmentId: mongoAssignment?._id,
      },
    ];

    const createdJobs = [];
    for (const jCfg of seededJobsConfig) {
      const jDoc = await Job.findOneAndUpdate(
        { recruiterId: recruiterUser._id, title: jCfg.title },
        {
          recruiterId: recruiterUser._id,
          companyName: 'TechNova Labs (Demo Company)',
          ...jCfg,
          status: 'published',
          isSeededDemo: true,
        },
        { upsert: true, returnDocument: 'after' }
      );
      createdJobs.push(jDoc);
    }
    const demoJob = createdJobs[0];

    async function seedCandidateEvaluation({
      candidateId,
      assignment,
      code,
      writtenAnswerText,
      testsPassed,
      testsTotal,
      customBreakdownOverrides = null,
    }) {
      if (!assignment) return null;
      const exists = await Assessment.findOne({ candidateId, assignmentId: assignment._id });
      if (exists) return exists;

      const cases = (assignment.testCases || []).slice(0, testsTotal).map((tc, i) => ({
        id: tc.id,
        name: tc.name,
        passed: i < testsPassed,
        message: i < testsPassed ? 'Passed' : 'Assertion failed on edge case',
      }));

      const sub = await Submission.create({
        candidateId,
        assignmentId: assignment._id,
        code,
        language: 'javascript',
        writtenAnswers: (assignment.writtenQuestions || []).map((q) => ({
          questionId: q.id,
          prompt: q.prompt,
          answer: writtenAnswerText,
        })),
        executionEnvironment: 'browser-worker',
        testsExecuted: true,
        testResults: { passed: testsPassed, total: testsTotal, cases },
        assistanceUsed: 'none',
        attemptNumber: 1,
        status: 'evaluated',
        submittedAt: new Date(),
      });

      const evalRes = evaluateSubmissionDeterministically({ assignment, submission: sub });
      const rubricBreakdown = customBreakdownOverrides
        ? evalRes.rubricBreakdown.map((item) =>
            customBreakdownOverrides[item.key] !== undefined
              ? { ...item, score: customBreakdownOverrides[item.key] }
              : item
          )
        : evalRes.rubricBreakdown;
      const totalScore = rubricBreakdown.reduce((s, r) => s + r.score, 0);
      const passed = testsPassed / Math.max(1, testsTotal) >= 0.6 && totalScore >= (assignment.passingScore || 65);

      const assess = await Assessment.create({
        candidateId,
        assignmentId: assignment._id,
        submissionId: sub._id,
        rubricBreakdown,
        totalScore,
        maxScore: 100,
        passed,
        evaluationMethod: 'automated-plus-rubric',
        automaticallyVerifiedSummary: `Automated suite (browser-worker): ${testsPassed} of ${testsTotal} test cases passed.`,
        rubricEvaluationSummary: `Deterministic rubric total: ${totalScore}/100 (passing threshold: ${assignment.passingScore || 65}).`,
        evaluatedAt: new Date(),
      });

      const ev = await SkillEvidence.create({
        candidateId,
        skillName: assignment.competencyName,
        learningModuleId: assignment.moduleId,
        assignmentId: assignment._id,
        submissionId: sub._id,
        assessmentId: assess._id,
        projectTitle: assignment.title,
        testResultsSummary: { passed: testsPassed, total: testsTotal, executed: true },
        score: totalScore,
        maxScore: 100,
        assessmentDate: assess.evaluatedAt,
        assessmentMethod: assess.evaluationMethod,
        assistanceLevel: 'none',
        evidenceReference: `assessment:${assess._id}|submission:${sub._id}|attempt:1`,
        verificationStatus: passed ? 'verified' : 'partial',
      });

      return { assess, ev };
    }

    const candidateUser = await User.findOneAndUpdate(
      { email: 'candidate.demo@skillshadow.app' },
      {
        name: 'Alex Morgan (Seeded Demo)',
        email: 'candidate.demo@skillshadow.app',
        passwordHash: demoPassHash,
        role: 'candidate',
      },
      { upsert: true, returnDocument: 'after' }
    );

    const alexProfile = await CandidateProfile.findOneAndUpdate(
      { userId: candidateUser._id },
      {
        userId: candidateUser._id,
        fullName: 'Alex Morgan (Seeded Demo)',
        headline: 'Frontend-leaning Junior MERN Developer',
        location: 'Remote',
        targetRole: 'Junior MERN Stack Developer',
        careerGoal: 'Demonstrate production-ready MERN backend and React engineering skills.',
        experienceLevel: '0-1 Years',
        learningPace: 'Standard (10 hrs/week)',
        education: [
          {
            institution: 'State Institute of Technology (Demo)',
            degree: 'B.Tech',
            field: 'Computer Science',
            year: '2025',
          },
        ],
        projects: [
          {
            title: 'DevNotes Tracker (Demo Project)',
            description: 'Markdown note-taking app built with React and Express REST endpoints.',
            technologies: ['React', 'Express.js', 'MongoDB'],
          },
        ],
        claimedSkills: [
          { name: 'HTML and CSS', level: 'intermediate', source: 'manual' },
          { name: 'JavaScript fundamentals', level: 'intermediate', source: 'manual' },
          { name: 'React', level: 'intermediate', source: 'manual' },
          { name: 'Express.js', level: 'beginner', source: 'resume' },
        ],
        practicedSkills: [
          { name: 'JavaScript fundamentals', level: 'intermediate', source: 'learning-module', verifiedScore: 88 },
          { name: 'React', level: 'intermediate', source: 'learning-module', verifiedScore: 84 },
          { name: 'REST API development', level: 'beginner', source: 'learning-module', verifiedScore: 62 },
        ],
        demonstratedSkills: [
          { name: 'JavaScript fundamentals', level: 'intermediate', source: 'verified-assessment', verifiedScore: 88 },
          { name: 'React', level: 'intermediate', source: 'verified-assessment', verifiedScore: 84 },
        ],
        recruiterVisibility: true,
        shareSubmissionsWithRecruiters: true,
        profileCompletion: 85,
      },
      { upsert: true, returnDocument: 'after' }
    );

    const alexJs = await seedCandidateEvaluation({
      candidateId: candidateUser._id,
      assignment: jsAssignment,
      code: `async function summarizeSubmissions(fetchRows) {\n  if (typeof fetchRows !== 'function') throw new Error('fetchRows must be a function');\n  const rows = await fetchRows();\n  const valid = (rows || []).filter(r => r && typeof r.skillName === 'string' && r.skillName.trim() && typeof r.score === 'number' && r.score >= 0 && r.score <= 100);\n  const grouped = {}; let sum = 0;\n  for (const row of valid) { sum += row.score; grouped[row.skillName] = grouped[row.skillName] || { total: 0, count: 0 }; grouped[row.skillName].total += row.score; grouped[row.skillName].count += 1; }\n  const bySkill = {}; Object.entries(grouped).forEach(([k, v]) => { bySkill[k] = Math.round(v.total / v.count); });\n  return { averageScore: valid.length ? Math.round(sum / valid.length) : 0, totalValid: valid.length, bySkill };\n}\nmodule.exports = { summarizeSubmissions };`,
      writtenAnswerText: 'Using async/await inside try/catch blocks handles rejected promises sequentially and cleanly.',
      testsPassed: 2,
      testsTotal: 2,
      customBreakdownOverrides: {
        functionalCorrectness: 35,
        apiAndDatabase: 16,
        codeQuality: 14,
        validationAndErrorHandling: 8,
        problemSolving: 8,
        technicalUnderstanding: 7,
      },
    });

    await seedCandidateEvaluation({
      candidateId: candidateUser._id,
      assignment: reactAssignment,
      code: `function assignmentReducer(state, action) {\n  switch (action.type) {\n    case 'SET_FILTER': return { ...state, ...action.payload };\n    case 'MARK_COMPLETED': return { ...state, completedIds: [...state.completedIds, action.id] };\n    case 'RESET': return { ...state, filterDifficulty: 'All', search: '' };\n    default: return state;\n  }\n}\nfunction selectVisibleAssignments(state) {\n  return (state.items || []).filter(item => (state.filterDifficulty === 'All' || item.difficulty === state.filterDifficulty) && item.title.toLowerCase().includes((state.search || '').toLowerCase()));\n}\nmodule.exports = { assignmentReducer, selectVisibleAssignments };`,
      writtenAnswerText: 'Immutability preserves object references so React detects state updates purely without mutation bugs.',
      testsPassed: 2,
      testsTotal: 2,
      customBreakdownOverrides: {
        functionalCorrectness: 35,
        apiAndDatabase: 14,
        codeQuality: 13,
        validationAndErrorHandling: 7,
        problemSolving: 8,
        technicalUnderstanding: 7,
      },
    });

    await seedCandidateEvaluation({
      candidateId: candidateUser._id,
      assignment: restApiAssignment,
      code: `function createTaskController() {\n  const tasks = []; let nextId = 1;\n  return {\n    createTask(req, res) { const t = { id: nextId++, title: req.body.title, status: req.body.status || 'todo' }; tasks.push(t); return res.status(201).json({ task: t }); },\n    getTasks(req, res) { return res.status(200).json({ tasks }); },\n    updateTask(req, res) { return res.status(404).json({ error: 'Not found' }); },\n    deleteTask(req, res) { return res.status(404).json({ error: 'Not found' }); },\n  };\n}\nmodule.exports = { createTaskController };`,
      writtenAnswerText: 'HTTP status codes communicate validation vs missing resources.',
      testsPassed: 2,
      testsTotal: 5,
      customBreakdownOverrides: {
        functionalCorrectness: 14,
        apiAndDatabase: 14,
        codeQuality: 11,
        validationAndErrorHandling: 5,
        problemSolving: 6,
        technicalUnderstanding: 6,
      },
    });

    if (alexJs?.assess && alexJs?.ev) {
      await Credential.findOneAndUpdate(
        { credentialId: 'SS-CRED-DEMO2026' },
        {
          credentialId: 'SS-CRED-DEMO2026',
          candidateId: candidateUser._id,
          candidateName: alexProfile.fullName,
          targetRole: alexProfile.targetRole,
          competenciesDemonstrated: ['JavaScript fundamentals', 'React'],
          assessmentDate: alexJs.assess.evaluatedAt,
          assessmentMethodology: 'Automated sandbox test verification + deterministic 100-point rubric evaluation',
          relevantAssessments: [
            {
              assessmentId: alexJs.assess._id,
              assignmentTitle: jsAssignment.title,
              score: alexJs.assess.totalScore,
              passed: true,
              testsPassed: 2,
              testsTotal: 2,
              evaluatedAt: alexJs.assess.evaluatedAt,
            },
          ],
          skillEvidenceIds: [alexJs.ev._id],
          verificationUrl: '/verify/SS-CRED-DEMO2026',
        },
        { upsert: true, returnDocument: 'after' }
      );
    }

    const existingRoadmap = await LearningRoadmap.findOne({ candidateId: candidateUser._id });
    if (!existingRoadmap) {
      await generateDeterministicRoadmap(alexProfile);
    }

    // Seed second authorized candidate (Maya Lin — Backend & REST API specialist)
    const mayaUser = await User.findOneAndUpdate(
      { email: 'maya.demo@skillshadow.app' },
      {
        name: 'Maya Lin (Seeded Demo)',
        email: 'maya.demo@skillshadow.app',
        passwordHash: demoPassHash,
        role: 'candidate',
      },
      { upsert: true, returnDocument: 'after' }
    );

    await CandidateProfile.findOneAndUpdate(
      { userId: mayaUser._id },
      {
        userId: mayaUser._id,
        fullName: 'Maya Lin (Seeded Demo)',
        headline: 'Backend & MERN API Specialist',
        location: 'Hybrid / Remote',
        targetRole: 'Junior MERN Stack Developer',
        experienceLevel: '1-2 Years',
        claimedSkills: [
          { name: 'Node.js', level: 'intermediate', source: 'manual' },
          { name: 'REST API development', level: 'advanced', source: 'manual' },
          { name: 'MongoDB', level: 'intermediate', source: 'manual' },
        ],
        demonstratedSkills: [
          { name: 'REST API development', level: 'advanced', source: 'verified-assessment', verifiedScore: 93 },
          { name: 'MongoDB', level: 'advanced', source: 'verified-assessment', verifiedScore: 89 },
          { name: 'React', level: 'beginner', source: 'verified-assessment', verifiedScore: 66 },
        ],
        projects: [
          { title: 'Inventory REST Service (Demo)', description: 'Express + MongoDB API with Jest integration tests', technologies: ['Express.js', 'MongoDB'] },
          { title: 'Order Queue Worker (Demo)', description: 'Idempotent Node.js worker with retry handling', technologies: ['Node.js', 'MongoDB'] },
        ],
        recruiterVisibility: true,
        shareSubmissionsWithRecruiters: true,
        profileCompletion: 88,
      },
      { upsert: true, returnDocument: 'after' }
    );

    await seedCandidateEvaluation({
      candidateId: mayaUser._id,
      assignment: restApiAssignment,
      code: `function createTaskController() {\n  const tasks = []; let nextId = 1;\n  const ALLOWED = ['todo', 'in_progress', 'done'];\n  function createTask(req, res) {\n    try {\n      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';\n      if (!title) return res.status(400).json({ error: 'Title required' });\n      const status = req.body?.status || 'todo';\n      if (!ALLOWED.includes(status)) return res.status(400).json({ error: 'Invalid status' });\n      const task = { id: nextId++, title, status }; tasks.push(task); return res.status(201).json({ task });\n    } catch (e) { return res.status(500).json({ error: 'Server error' }); }\n  }\n  function getTasks(req, res) { const list = req.query?.status ? tasks.filter(t => t.status === req.query.status) : tasks; return res.status(200).json({ tasks: list }); }\n  function updateTask(req, res) { const task = tasks.find(t => String(t.id) === String(req.params?.id)); if (!task) return res.status(404).json({ error: 'Not found' }); if (req.body?.status) task.status = req.body.status; return res.status(200).json({ task }); }\n  function deleteTask(req, res) { const idx = tasks.findIndex(t => String(t.id) === String(req.params?.id)); if (idx === -1) return res.status(404).json({ error: 'Not found' }); tasks.splice(idx, 1); return res.status(200).json({ deleted: true }); }\n  return { createTask, getTasks, updateTask, deleteTask };\n}\nmodule.exports = { createTaskController };`,
      writtenAnswerText: '400 handles client validation, 404 handles missing entities, and Mongoose ObjectId checks prevent CastError crashes in Express middleware.',
      testsPassed: 5,
      testsTotal: 5,
      customBreakdownOverrides: {
        functionalCorrectness: 35,
        apiAndDatabase: 19,
        codeQuality: 13,
        validationAndErrorHandling: 10,
        problemSolving: 8,
        technicalUnderstanding: 8,
      },
    });

    await seedCandidateEvaluation({
      candidateId: mayaUser._id,
      assignment: mongoAssignment,
      code: `function buildCandidateFilter(input = {}) {\n  const filter = { recruiterVisibility: true };\n  if (typeof input.role === 'string' && input.role.trim()) filter.targetRole = input.role.trim();\n  if (typeof input.skill === 'string' && input.skill.trim()) filter['demonstratedSkills.name'] = input.skill.trim();\n  if (typeof input.minScore === 'number' && Number.isFinite(input.minScore)) filter['demonstratedSkills.verifiedScore'] = { $gte: input.minScore };\n  return filter;\n}\nmodule.exports = { buildCandidateFilter };`,
      writtenAnswerText: 'Validating primitive types prevents NoSQL operator injection while keeping MongoDB index selectivity intact.',
      testsPassed: 2,
      testsTotal: 2,
      customBreakdownOverrides: {
        functionalCorrectness: 35,
        apiAndDatabase: 18,
        codeQuality: 12,
        validationAndErrorHandling: 9,
        problemSolving: 8,
        technicalUnderstanding: 7,
      },
    });

    await seedCandidateEvaluation({
      candidateId: mayaUser._id,
      assignment: reactAssignment,
      code: `function assignmentReducer(state, action) {\n  switch (action.type) {\n    case 'SET_FILTER': return { ...state, ...action.payload };\n    default: return state;\n  }\n}\nfunction selectVisibleAssignments(state) { return (state.items || []).filter(i => i.title.toLowerCase().includes((state.search || '').toLowerCase())); }\nmodule.exports = { assignmentReducer, selectVisibleAssignments };`,
      writtenAnswerText: 'Pure reducers avoid mutation so React re-renders cleanly.',
      testsPassed: 1,
      testsTotal: 2,
      customBreakdownOverrides: {
        functionalCorrectness: 20,
        apiAndDatabase: 13,
        codeQuality: 11,
        validationAndErrorHandling: 7,
        problemSolving: 7,
        technicalUnderstanding: 8,
      },
    });

    // Seed third authorized candidate (Rohan Kulkarni — Auth & Express specialist)
    const rohanUser = await User.findOneAndUpdate(
      { email: 'rohan.demo@skillshadow.app' },
      {
        name: 'Rohan Kulkarni (Seeded Demo)',
        email: 'rohan.demo@skillshadow.app',
        passwordHash: demoPassHash,
        role: 'candidate',
      },
      { upsert: true, returnDocument: 'after' }
    );

    await CandidateProfile.findOneAndUpdate(
      { userId: rohanUser._id },
      {
        userId: rohanUser._id,
        fullName: 'Rohan Kulkarni (Seeded Demo)',
        headline: 'Full-Stack Security & Express Developer',
        location: 'Pune / Remote',
        targetRole: 'Junior MERN Stack Developer',
        experienceLevel: '1-2 Years',
        claimedSkills: [
          { name: 'Authentication and authorization', level: 'advanced', source: 'manual' },
          { name: 'Express.js', level: 'intermediate', source: 'manual' },
        ],
        demonstratedSkills: [
          { name: 'Authentication and authorization', level: 'advanced', source: 'verified-assessment', verifiedScore: 91 },
          { name: 'Express.js', level: 'advanced', source: 'verified-assessment', verifiedScore: 86 },
          { name: 'REST API development', level: 'intermediate', source: 'verified-assessment', verifiedScore: 79 },
        ],
        projects: [
          { title: 'RBAC Gatekeeper (Demo)', description: 'JWT + role-based policy middleware for multi-tenant Express apps', technologies: ['Express.js', 'JWT'] },
        ],
        recruiterVisibility: true,
        shareSubmissionsWithRecruiters: true,
        profileCompletion: 82,
      },
      { upsert: true, returnDocument: 'after' }
    );

    await seedCandidateEvaluation({
      candidateId: rohanUser._id,
      assignment: authAssignment,
      code: `function createAuthGuards(verifyToken) {\n  function requireAuth(req, res, next) {\n    const h = req.headers?.authorization || '';\n    if (!h.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });\n    const user = verifyToken(h.slice(7));\n    if (!user) return res.status(401).json({ error: 'Invalid token' });\n    req.user = user; return next();\n  }\n  function requireRole(...roles) {\n    return (req, res, next) => {\n      if (!req.user) return res.status(401).json({ error: 'Auth required' });\n      if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Forbidden' });\n      return next();\n    };\n  }\n  return { requireAuth, requireRole };\n}\nmodule.exports = { createAuthGuards };`,
      writtenAnswerText: 'Client UI checks can be bypassed directly via API calls, so backend server middleware must always verify JWT roles.',
      testsPassed: 3,
      testsTotal: 3,
      customBreakdownOverrides: {
        functionalCorrectness: 35,
        apiAndDatabase: 17,
        codeQuality: 14,
        validationAndErrorHandling: 9,
        problemSolving: 8,
        technicalUnderstanding: 8,
      },
    });

    await seedCandidateEvaluation({
      candidateId: rohanUser._id,
      assignment: restApiAssignment,
      code: `function createTaskController() {\n  const tasks = []; let nextId = 1;\n  return {\n    createTask(req, res) { const title = String(req.body?.title || '').trim(); if (!title) return res.status(400).json({ error: 'Required' }); const task = { id: nextId++, title, status: req.body?.status || 'todo' }; tasks.push(task); return res.status(201).json({ task }); },\n    getTasks(req, res) { return res.status(200).json({ tasks: req.query?.status ? tasks.filter(t => t.status === req.query.status) : tasks }); },\n    updateTask(req, res) { const t = tasks.find(x => String(x.id) === String(req.params?.id)); if (!t) return res.status(404).json({ error: 'Missing' }); Object.assign(t, req.body); return res.status(200).json({ task: t }); },\n    deleteTask(req, res) { const idx = tasks.findIndex(x => String(x.id) === String(req.params?.id)); if (idx === -1) return res.status(404).json({ error: 'Missing' }); tasks.splice(idx, 1); return res.status(200).json({ deleted: true }); },\n  };\n}\nmodule.exports = { createTaskController };`,
      writtenAnswerText: 'Separate 400 validation and 404 missing entities cleanly.',
      testsPassed: 4,
      testsTotal: 5,
      customBreakdownOverrides: {
        functionalCorrectness: 28,
        apiAndDatabase: 16,
        codeQuality: 12,
        validationAndErrorHandling: 8,
        problemSolving: 8,
        technicalUnderstanding: 7,
      },
    });

    // Seed pipeline applications for Elena's demo job
    await Application.findOneAndUpdate(
      { jobId: demoJob._id, candidateId: candidateUser._id },
      {
        $setOnInsert: {
          jobId: demoJob._id,
          candidateId: candidateUser._id,
          recruiterId: recruiterUser._id,
          status: 'assessment_completed',
          assessmentId: restApiAssignment?._id,
          activityHistory: [
            {
              status: 'assessment_completed',
              note: 'Completed Task Management REST API assessment (62%)',
              updatedBy: candidateUser._id,
            },
          ],
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    await Application.findOneAndUpdate(
      { jobId: demoJob._id, candidateId: mayaUser._id },
      {
        $setOnInsert: {
          jobId: demoJob._id,
          candidateId: mayaUser._id,
          recruiterId: recruiterUser._id,
          status: 'shortlisted',
          assessmentId: restApiAssignment?._id,
          activityHistory: [
            {
              status: 'shortlisted',
              note: 'Shortlisted after 93% score on Task Management REST API',
              updatedBy: recruiterUser._id,
            },
          ],
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
  }

  return {
    competenciesCount: allCompetencies.length,
    modulesCount: JUNIOR_MERN_COMPETENCIES.length,
    assignmentsCount: seededAssignments.length,
  };
}
