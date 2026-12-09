import { ActivityLog } from '../models/ActivityLog.js';

export async function logActivity({ userId, role, action, entityType = '', entityId = '', summary, metadata = {} }) {
  try {
    if (!userId || !role || !action || !summary) return;
    await ActivityLog.create({
      userId,
      role,
      action,
      entityType,
      entityId: entityId ? String(entityId) : '',
      summary,
      metadata,
    });
  } catch {
    // Activity logging should not crash primary user flows
  }
}
