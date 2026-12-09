/**
 * Deterministic Assessment Engine.
 * Calculates rubric scores in JavaScript from actual test execution results,
 * deterministic static code quality checks, and written explanation rubric checks.
 * Never fabricates test results and never executes candidate code on the Express server.
 */

function analyzeCodeDeterministically(code = '', assignment = {}) {
  const src = String(code || '');
  const lines = src.split('\n').filter((l) => l.trim().length > 0);
  const nonEmptyLines = lines.length;

  const hasFunctions = /\b(function|const\s+\w+\s*=\s*(async\s*)?\(|=>)/.test(src);
  const hasValidation = /\b(if\s*\(|throw\s+new\s+Error|status\(\s*40[04]\s*\)|trim\(\)|typeof|Array\.isArray|Number\.isFinite)/.test(src);
  const hasErrorHandling = /\b(try\s*\{|catch\s*\(|next\(|res\.status\(\s*(4\d\d|5\d\d)\s*\))/.test(src);
  const hasApiOrDbStructure =
    /\b(router\.|app\.(get|post|put|patch|delete)|createTask|getTasks|updateTask|deleteTask|mongoose|Schema|findById|create|save|Map|findIndex)/.test(
      src
    );
  const hasHttpMethods =
    ['get', 'post', 'put', 'delete', 'patch'].filter((m) =>
      new RegExp(`\\b(${m}|create|update|delete|get)`, 'i').test(src)
    ).length >= 2;
  const hasCommentsOrCleanStructure =
    nonEmptyLines >= 8 && !/\beval\s*\(|new\s+Function\s*\(/.test(src);

  const expectedPatterns = assignment.expectedPatterns || [];
  let patternHits = 0;
  for (const pat of expectedPatterns) {
    if (new RegExp(pat, 'i').test(src)) {
      patternHits += 1;
    }
  }
  const patternRatio = expectedPatterns.length ? patternHits / expectedPatterns.length : 0.7;

  return {
    nonEmptyLines,
    hasFunctions,
    hasValidation,
    hasErrorHandling,
    hasApiOrDbStructure,
    hasHttpMethods,
    hasCommentsOrCleanStructure,
    patternRatio,
  };
}

function evaluateWrittenAnswers(writtenAnswers = [], writtenQuestions = []) {
  if (!writtenQuestions.length) {
    return { ratio: 0.7, coveredCount: 0, totalConcepts: 0, note: 'No written questions configured for this assignment.' };
  }

  let totalConcepts = 0;
  let coveredCount = 0;
  let answeredQuestions = 0;

  for (const q of writtenQuestions) {
    const answerObj = writtenAnswers.find((a) => a.questionId === q.id || a.prompt === q.prompt);
    const ansText = String(answerObj?.answer || '').trim();
    if (ansText.length >= 20) answeredQuestions += 1;

    const concepts = q.expectedConcepts || [];
    totalConcepts += concepts.length;
    for (const c of concepts) {
      if (ansText.toLowerCase().includes(c.toLowerCase())) {
        coveredCount += 1;
      }
    }
  }

  const conceptRatio = totalConcepts > 0 ? coveredCount / totalConcepts : answeredQuestions / writtenQuestions.length;
  const completionRatio = answeredQuestions / writtenQuestions.length;
  const ratio = Math.min(1, conceptRatio * 0.65 + completionRatio * 0.35);

  return {
    ratio,
    coveredCount,
    totalConcepts,
    answeredQuestions,
    totalQuestions: writtenQuestions.length,
    note: `Answered ${answeredQuestions}/${writtenQuestions.length} technical explanation questions (${coveredCount}/${totalConcepts} expected concepts referenced).`,
  };
}

export function evaluateSubmissionDeterministically({ assignment, submission }) {
  const rubric = assignment.rubric && assignment.rubric.length
    ? assignment.rubric
    : [
        { key: 'functionalCorrectness', criterion: 'Functional correctness', weight: 35 },
        { key: 'apiAndDatabase', criterion: 'API and database implementation', weight: 20 },
        { key: 'codeQuality', criterion: 'Code quality', weight: 15 },
        { key: 'validationAndErrorHandling', criterion: 'Validation and error handling', weight: 10 },
        { key: 'problemSolving', criterion: 'Problem-solving', weight: 10 },
        { key: 'technicalUnderstanding', criterion: 'Technical understanding', weight: 10 },
      ];

  const testsExecuted = Boolean(submission.testsExecuted);
  const passedTests = Number(submission.testResults?.passed || 0);
  const totalTests = Number(submission.testResults?.total || 0);
  const testRatio = testsExecuted && totalTests > 0 ? Math.min(1, passedTests / totalTests) : 0;

  const staticInfo = analyzeCodeDeterministically(submission.code, assignment);
  const writtenInfo = evaluateWrittenAnswers(submission.writtenAnswers, assignment.writtenQuestions);

  const rubricBreakdown = rubric.map((item) => {
    let score = 0;
    let basis = 'deterministic-static-check';
    let explanation = '';

    switch (item.key) {
      case 'functionalCorrectness': {
        basis = 'automated-tests';
        if (!testsExecuted) {
          score = 0;
          explanation =
            'Automated tests were not executed for this submission. Score is 0/35 because SkillShadow never fabricates unexecuted test passes.';
        } else {
          score = Math.round(testRatio * item.weight);
          explanation = `Verified from ${passedTests}/${totalTests} automated test assertions in ${submission.executionEnvironment}.`;
        }
        break;
      }
      case 'apiAndDatabase': {
        const subScore =
          (staticInfo.hasApiOrDbStructure ? 0.5 : 0.1) +
          (staticInfo.hasHttpMethods ? 0.3 : 0.1) +
          staticInfo.patternRatio * 0.2;
        score = Math.round(Math.min(1, subScore) * item.weight);
        explanation = `Static structural check: API/data operations=${staticInfo.hasApiOrDbStructure}, CRUD/method coverage=${staticInfo.hasHttpMethods}.`;
        break;
      }
      case 'codeQuality': {
        const subScore =
          (staticInfo.hasFunctions ? 0.4 : 0.1) +
          (staticInfo.hasCommentsOrCleanStructure ? 0.4 : 0.1) +
          (staticInfo.nonEmptyLines >= 15 ? 0.2 : 0.1);
        score = Math.round(Math.min(1, subScore) * item.weight);
        explanation = `Modular function structure (${staticInfo.nonEmptyLines} non-empty lines) and safe patterns check.`;
        break;
      }
      case 'validationAndErrorHandling': {
        const subScore =
          (staticInfo.hasValidation ? 0.55 : 0.1) +
          (staticInfo.hasErrorHandling ? 0.45 : 0.1);
        score = Math.round(Math.min(1, subScore) * item.weight);
        explanation = `Input validation=${staticInfo.hasValidation}, explicit error/status handling=${staticInfo.hasErrorHandling}.`;
        break;
      }
      case 'problemSolving': {
        basis = 'written-rubric';
        const combined = testsExecuted
          ? testRatio * 0.6 + writtenInfo.ratio * 0.4
          : staticInfo.patternRatio * 0.4 + writtenInfo.ratio * 0.3;
        score = Math.round(Math.min(1, combined) * item.weight);
        explanation = `Evaluated from edge-case handling and problem approach (${writtenInfo.note}).`;
        break;
      }
      case 'technicalUnderstanding': {
        basis = 'written-rubric';
        score = Math.round(Math.min(1, writtenInfo.ratio) * item.weight);
        explanation = writtenInfo.note;
        break;
      }
      default: {
        score = Math.round(staticInfo.patternRatio * item.weight);
        explanation = 'Evaluated against assignment rubric criteria.';
      }
    }

    return {
      key: item.key,
      criterion: item.criterion,
      weight: item.weight,
      score,
      maxScore: item.weight,
      basis,
      explanation,
    };
  });

  const totalScore = rubricBreakdown.reduce((sum, r) => sum + r.score, 0);
  const maxScore = rubricBreakdown.reduce((sum, r) => sum + r.maxScore, 0) || 100;
  const passingScore = assignment.passingScore || 65;

  // Code must have executed tests and achieved passing threshold to pass
  const passed = testsExecuted && totalScore >= passingScore && testRatio >= 0.6;

  const evaluationMethod = testsExecuted ? 'automated-plus-rubric' : 'rubric-only-unexecuted';
  const automaticallyVerifiedSummary = testsExecuted
    ? `Automated suite (${submission.executionEnvironment}): ${passedTests} of ${totalTests} test cases passed.`
    : 'No automated tests were executed. Functional correctness scored 0 until tests are run in the sandbox.';
  const rubricEvaluationSummary = `Deterministic rubric total: ${totalScore}/${maxScore} (passing threshold: ${passingScore}).`;

  return {
    rubricBreakdown,
    totalScore,
    maxScore,
    passed,
    evaluationMethod,
    automaticallyVerifiedSummary,
    rubricEvaluationSummary,
  };
}
