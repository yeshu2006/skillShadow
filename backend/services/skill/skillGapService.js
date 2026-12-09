import { Competency } from '../../models/Competency.js';
import { SkillEvidence } from '../../models/SkillEvidence.js';
import { getLevelRank, normalizeSkillName } from './competencyFramework.js';

function matchesCompetency(skillName, competency) {
  const norm = normalizeSkillName(skillName);
  const compNorm = normalizeSkillName(competency.name);
  if (norm === compNorm || norm.includes(compNorm) || compNorm.includes(norm)) {
    return true;
  }
  return (competency.keywords || []).some((kw) => {
    const k = normalizeSkillName(kw);
    return norm === k || norm.includes(k) || k.includes(norm);
  });
}

/**
 * Deterministically analyzes candidate profile & verified SkillEvidence against
 * the target role's competency framework. Never treats claimed resume keywords
 * as demonstrated skills.
 */
export async function computeSkillGapReport(profile, targetRoleOverride = null) {
  const targetRole = targetRoleOverride || profile.targetRole || 'Junior MERN Stack Developer';
  let competencies = await Competency.find({ role: targetRole }).sort({ order: 1 }).lean();

  // Fallback to Junior MERN Stack Developer competencies if a secondary role has fewer entries
  if (competencies.length === 0) {
    competencies = await Competency.find({ role: 'Junior MERN Stack Developer' }).sort({ order: 1 }).lean();
  }

  const evidenceRows = await SkillEvidence.find({
    candidateId: profile.userId,
    verificationStatus: { $in: ['verified', 'partial'] },
  }).lean();

  const claimed = profile.claimedSkills || [];
  const practiced = profile.practicedSkills || [];
  const demonstrated = profile.demonstratedSkills || [];

  const existingClaimedSkills = claimed.map((s) => s.name);
  const demonstratedSkillNames = [];
  const missingCompetencies = [];
  const skillsRequiringImprovement = [];
  const competencyBreakdown = [];

  let totalWeight = competencies.length || 1;
  let earnedWeight = 0;

  for (const comp of competencies) {
    const matchingEvidence = evidenceRows.filter(
      (ev) =>
        (ev.competencyId && String(ev.competencyId) === String(comp._id)) ||
        matchesCompetency(ev.skillName, comp)
    );
    const matchingDemonstrated = demonstrated.find((s) => matchesCompetency(s.name, comp));
    const matchingPracticed = practiced.find((s) => matchesCompetency(s.name, comp));
    const matchingClaimed = claimed.find((s) => matchesCompetency(s.name, comp));

    const verifiedScore = matchingEvidence.length
      ? Math.max(...matchingEvidence.map((e) => e.score))
      : matchingDemonstrated?.verifiedScore ?? null;

    if (matchingEvidence.length > 0 || matchingDemonstrated) {
      demonstratedSkillNames.push(comp.name);
      const achievedLevel =
        verifiedScore >= 85 ? 'advanced' : verifiedScore >= 65 ? 'intermediate' : 'beginner';
      const meetsRequired = getLevelRank(achievedLevel) >= getLevelRank(comp.requiredLevel);

      if (meetsRequired) {
        earnedWeight += 1;
      } else {
        earnedWeight += 0.65;
        skillsRequiringImprovement.push({
          competencyName: comp.name,
          currentStatus: `Demonstrated (${achievedLevel}${verifiedScore !== null ? `, ${verifiedScore}%` : ''})`,
          requiredLevel: comp.requiredLevel,
          gapNote: `Target proficiency for ${targetRole} is ${comp.requiredLevel}. Retry or complete advanced tasks to raise evidence score.`,
        });
      }

      competencyBreakdown.push({
        competencyId: comp._id,
        competencyName: comp.name,
        requiredLevel: comp.requiredLevel,
        status: meetsRequired ? 'demonstrated' : 'needs_improvement',
        claimed: Boolean(matchingClaimed),
        practiced: Boolean(matchingPracticed),
        demonstrated: true,
        verifiedScore,
      });
    } else if (matchingPracticed) {
      earnedWeight += 0.35;
      skillsRequiringImprovement.push({
        competencyName: comp.name,
        currentStatus: 'Practiced (learning module started, assessment not passed yet)',
        requiredLevel: comp.requiredLevel,
        gapNote: `Complete and pass the practical assignment for ${comp.name} to turn practice into verified evidence.`,
      });
      competencyBreakdown.push({
        competencyId: comp._id,
        competencyName: comp.name,
        requiredLevel: comp.requiredLevel,
        status: 'practiced',
        claimed: Boolean(matchingClaimed),
        practiced: true,
        demonstrated: false,
        verifiedScore: null,
      });
    } else if (matchingClaimed) {
      earnedWeight += 0.15;
      skillsRequiringImprovement.push({
        competencyName: comp.name,
        currentStatus: 'Claimed only (unverified resume/manual entry)',
        requiredLevel: comp.requiredLevel,
        gapNote: `${comp.name} appears in your profile claims, but no practical submission verifies it yet.`,
      });
      competencyBreakdown.push({
        competencyId: comp._id,
        competencyName: comp.name,
        requiredLevel: comp.requiredLevel,
        status: 'claimed_unverified',
        claimed: true,
        practiced: false,
        demonstrated: false,
        verifiedScore: null,
      });
    } else {
      missingCompetencies.push({
        competencyName: comp.name,
        requiredLevel: comp.requiredLevel,
        reason: `Not yet claimed or demonstrated. Required for ${targetRole} at ${comp.requiredLevel} level.`,
      });
      competencyBreakdown.push({
        competencyId: comp._id,
        competencyName: comp.name,
        requiredLevel: comp.requiredLevel,
        status: 'missing',
        claimed: false,
        practiced: false,
        demonstrated: false,
        verifiedScore: null,
      });
    }
  }

  const readinessPercent = Math.round((earnedWeight / totalWeight) * 100);
  const suggestedNextSteps = [];

  for (const miss of missingCompetencies.slice(0, 3)) {
    suggestedNextSteps.push(`Start learning module for "${miss.competencyName}" (${miss.requiredLevel} target).`);
  }
  for (const imp of skillsRequiringImprovement.slice(0, 3)) {
    suggestedNextSteps.push(`Verify "${imp.competencyName}" by passing its practical coding assignment.`);
  }
  if (suggestedNextSteps.length === 0) {
    suggestedNextSteps.push(
      `All core competencies for ${targetRole} are demonstrated. Generate a SkillShadow credential and apply to matching roles.`
    );
  }

  return {
    targetRole,
    readinessPercent,
    existingClaimedSkills,
    demonstratedSkills: demonstratedSkillNames,
    missingCompetencies,
    skillsRequiringImprovement,
    suggestedNextSteps,
    competencyBreakdown,
    generatedAt: new Date(),
  };
}
