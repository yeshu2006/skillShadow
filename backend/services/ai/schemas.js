export function parseJsonSafe(rawText) {
  if (typeof rawText !== 'string') return null;
  let cleaned = rawText.trim();
  // Strip optional markdown code fences
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

export const AI_SCHEMAS = {
  skillGapExplanation(data) {
    return (
      data &&
      typeof data === 'object' &&
      typeof data.overview === 'string' &&
      Array.isArray(data.actionableAdvice)
    );
  },
  roadmap(data) {
    return (
      data &&
      typeof data === 'object' &&
      typeof data.roadmapSummary === 'string' &&
      Array.isArray(data.moduleTips)
    );
  },
  recruiterSummary(data) {
    return (
      data &&
      typeof data === 'object' &&
      typeof data.evidenceSummary === 'string' &&
      Array.isArray(data.verifiedMatches) &&
      Array.isArray(data.gapsToProbe)
    );
  },
  interviewQuestions(data) {
    return (
      data &&
      typeof data === 'object' &&
      Array.isArray(data.questions) &&
      data.questions.length > 0 &&
      data.questions.every((q) => typeof q.question === 'string')
    );
  },
};
