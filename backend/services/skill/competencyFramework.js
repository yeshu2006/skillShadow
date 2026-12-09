export const SUPPORTED_ROLES = [
  'Junior MERN Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Full-Stack Developer',
];

const LEVEL_RANK = {
  none: 0,
  beginner: 1,
  intermediate: 2,
  advanced: 3,
};

export function getLevelRank(level) {
  return LEVEL_RANK[(level || 'none').toLowerCase()] ?? 0;
}

export function normalizeSkillName(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\.js$/i, '')
    .replace(/\s+/g, ' ');
}

export function computeProfileCompletion(profile) {
  if (!profile) return 0;
  let score = 0;
  if (profile.fullName) score += 15;
  if (profile.headline || profile.careerGoal) score += 10;
  if (profile.targetRole) score += 10;
  if (Array.isArray(profile.education) && profile.education.length > 0) score += 15;
  if (Array.isArray(profile.projects) && profile.projects.length > 0) score += 15;
  if (Array.isArray(profile.claimedSkills) && profile.claimedSkills.length > 0) score += 15;
  if (profile.resumeMeta?.verifiedByCandidate || (profile.experience && profile.experience.length > 0)) {
    score += 10;
  }
  if (Array.isArray(profile.demonstratedSkills) && profile.demonstratedSkills.length > 0) {
    score += 10;
  }
  return Math.min(100, score);
}
