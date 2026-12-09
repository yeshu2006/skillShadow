import { wrapUntrustedContent } from '../../utils/sanitize.js';

export function buildSkillGapExplanationPrompt({ targetRole, gapReport }) {
  return {
    system:
      'You are SkillShadow Career Advisor. Explain a candidate skill-gap report clearly and constructively in JSON. Never claim unverified resume skills are demonstrated.',
    user: `Target Role: ${targetRole}
Deterministic Skill Gap Report (computed by backend):
${JSON.stringify({
  readinessPercent: gapReport.readinessPercent,
  existingClaimedSkills: gapReport.existingClaimedSkills,
  demonstratedSkills: gapReport.demonstratedSkills,
  missingCompetencies: gapReport.missingCompetencies,
  skillsRequiringImprovement: gapReport.skillsRequiringImprovement,
})}

Return ONLY valid JSON matching:
{
  "overview": string,
  "keyStrengths": string[],
  "priorityGaps": string[],
  "actionableAdvice": string[]
}`,
  };
}

export function buildRoadmapPrompt({ targetRole, experienceLevel, learningPace, gapReport }) {
  return {
    system:
      'You are SkillShadow Curriculum Planner. Provide tailored study guidance for a deterministically ordered learning roadmap. Return strict JSON only.',
    user: `Target Role: ${targetRole}
Experience Level: ${experienceLevel}
Learning Pace: ${learningPace}
Missing Competencies: ${JSON.stringify(gapReport.missingCompetencies.map((m) => m.competencyName))}
Skills Requiring Improvement: ${JSON.stringify(gapReport.skillsRequiringImprovement.map((s) => s.competencyName))}

Return ONLY valid JSON matching:
{
  "roadmapSummary": string,
  "weeklyScheduleTip": string,
  "moduleTips": [{ "competencyName": string, "focusTip": string }]
}`,
  };
}

export function buildRecruiterSummaryPrompt({ job, candidateEvidence }) {
  return {
    system:
      'You are SkillShadow Recruiter Evidence Analyst. Summarize ONLY the provided verified evidence, skill gaps, and project evidence. Do NOT make automated hiring or rejection decisions, and NEVER reference protected demographic attributes. Return strict JSON only.',
    user: `Job: ${job.title} (${job.requiredCompetencies?.map((c) => c.name).join(', ') || 'MERN'})
Candidate Evidence Record:
${wrapUntrustedContent('CANDIDATE_EVIDENCE', JSON.stringify(candidateEvidence), 7000)}

Return ONLY valid JSON matching:
{
  "evidenceSummary": string,
  "verifiedMatches": string[],
  "gapsToProbe": string[],
  "assistanceObservation": string,
  "humanDecisionReminder": string
}`,
  };
}

export function buildInterviewQuestionsPrompt({ job, candidateEvidence }) {
  return {
    system:
      'You are SkillShadow Technical Interview Designer. Generate practical, evidence-linked technical interview questions based ONLY on the candidate demonstrated skills, gaps, and actual code submissions. Do not make hiring decisions. Return strict JSON only.',
    user: `Job Title: ${job?.title || 'Junior MERN Stack Developer'}
Required Competencies: ${JSON.stringify(job?.requiredCompetencies || [])}
Candidate Evidence & Submissions:
${wrapUntrustedContent('CANDIDATE_EVIDENCE', JSON.stringify(candidateEvidence), 7000)}

Return ONLY valid JSON matching:
{
  "questions": [
    {
      "question": string,
      "competency": string,
      "evidenceLink": string,
      "whatToLookFor": string
    }
  ]
}`,
  };
}
