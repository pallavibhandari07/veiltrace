import { AuditLog } from '../models/AuditLog.js';

export async function recordAudit({ userId, action, resourceType, resourceId = '', details }) {
  try {
    await AuditLog.create({
      userId,
      action,
      resourceType,
      resourceId: String(resourceId || ''),
      details: String(details || '').slice(0, 400),
    });
  } catch {
    // Audit write failures should not block the primary security response
  }
}
