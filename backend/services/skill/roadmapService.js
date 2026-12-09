import { LearningModule } from '../../models/LearningModule.js';
import { LearningRoadmap } from '../../models/LearningRoadmap.js';
import { computeSkillGapReport } from './skillGapService.js';

export function calculateRoadmapProgressPercent(modules = []) {
  if (!modules.length) return 0;
  const completedCount = modules.filter((m) => m.status === 'completed').length;
  const inProgressCount = modules.filter((m) => m.status === 'in_progress').length;
  return Math.round(((completedCount + inProgressCount * 0.4) / modules.length) * 100);
}

/**
 * Generates or updates a personalized learning roadmap deterministically
 * from the candidate's skill gap report and persisted LearningModules.
 */
export async function generateDeterministicRoadmap(profile, { aiSummary = '', generatedBy = 'deterministic' } = {}) {
  const targetRole = profile.targetRole || 'Junior MERN Stack Developer';
  const gapReport = await computeSkillGapReport(profile, targetRole);

  let catalogModules = await LearningModule.find({ role: targetRole }).sort({ order: 1 }).lean();
  if (catalogModules.length === 0) {
    catalogModules = await LearningModule.find({ role: 'Junior MERN Stack Developer' }).sort({ order: 1 }).lean();
  }

  const existingRoadmap = await LearningRoadmap.findOne({
    candidateId: profile.userId,
    targetRole,
  }).lean();

  const existingByModuleId = new Map(
    (existingRoadmap?.modules || []).map((m) => [String(m.moduleId), m])
  );

  const statusPriority = {
    missing: 1,
    claimed_unverified: 2,
    practiced: 3,
    needs_improvement: 4,
    demonstrated: 5,
  };

  const breakdownByComp = new Map(
    gapReport.competencyBreakdown.map((c) => [c.competencyName.toLowerCase(), c])
  );

  const orderedModules = [...catalogModules].sort((a, b) => {
    const ga = breakdownByComp.get(a.competencyName.toLowerCase());
    const gb = breakdownByComp.get(b.competencyName.toLowerCase());
    const pa = statusPriority[ga?.status || 'missing'] ?? 1;
    const pb = statusPriority[gb?.status || 'missing'] ?? 1;
    if (pa !== pb) return pa - pb;
    return a.order - b.order;
  });

  const roadmapModules = orderedModules.map((mod, idx) => {
    const prev = existingByModuleId.get(String(mod._id));
    const gap = breakdownByComp.get(mod.competencyName.toLowerCase());
    let priorityReason = 'Core competency in target role track.';
    if (gap?.status === 'missing') {
      priorityReason = 'Priority gap: missing from your profile and assessments.';
    } else if (gap?.status === 'claimed_unverified') {
      priorityReason = 'Claimed on resume — complete practical assignment to verify.';
    } else if (gap?.status === 'practiced' || gap?.status === 'needs_improvement') {
      priorityReason = 'In progress — raise verified score to meet target proficiency.';
    } else if (gap?.status === 'demonstrated') {
      priorityReason = 'Already demonstrated via verified assessment.';
    }

    return {
      moduleId: mod._id,
      title: mod.title,
      competencyName: mod.competencyName,
      order: idx + 1,
      priorityReason,
      status: prev?.status || (gap?.status === 'demonstrated' ? 'completed' : 'not_started'),
      completedTaskIds: prev?.completedTaskIds || [],
      startedAt: prev?.startedAt || undefined,
      completedAt: prev?.completedAt || undefined,
      notes: prev?.notes || '',
    };
  });

  const progressPercent = calculateRoadmapProgressPercent(roadmapModules);

  const saved = await LearningRoadmap.findOneAndUpdate(
    { candidateId: profile.userId, targetRole },
    {
      candidateId: profile.userId,
      targetRole,
      experienceLevel: profile.experienceLevel || 'Student / Fresher',
      learningPace: profile.learningPace || 'Standard (10 hrs/week)',
      generatedBy,
      aiSummary: aiSummary || existingRoadmap?.aiSummary || '',
      modules: roadmapModules,
      progressPercent,
    },
    { upsert: true, returnDocument: 'after' }
  );

  return { roadmap: saved, gapReport };
}
