import { Policy } from '../models/Policy.js';
import { AppError } from '../middleware/errorHandler.js';
import { recordAudit } from '../services/auditService.js';

export async function listPolicies(req, res, next) {
  try {
    const policies = await Policy.find({ userId: req.user._id })
      .sort({ isBuiltIn: -1, createdAt: -1 })
      .lean();
    res.json({ success: true, data: { policies } });
  } catch (err) {
    next(err);
  }
}

export async function createPolicy(req, res, next) {
  try {
    const policy = await Policy.create({
      ...req.body,
      userId: req.user._id,
      isBuiltIn: false,
    });

    await recordAudit({
      userId: req.user._id,
      action: 'POLICY_CREATED',
      resourceType: 'policy',
      resourceId: policy._id,
      details: `Created policy "${policy.name}" (${policy.severity})`,
    });

    res.status(201).json({ success: true, data: { policy } });
  } catch (err) {
    next(err);
  }
}

export async function updatePolicy(req, res, next) {
  try {
    const existing = await Policy.findOne({ _id: req.params.id, userId: req.user._id });
    if (!existing) {
      throw new AppError(404, 'Policy not found');
    }

    const allowedUpdates = { ...req.body };
    if (existing.isBuiltIn) {
      delete allowedUpdates.pattern;
      delete allowedUpdates.category;
    }

    Object.assign(existing, allowedUpdates);
    await existing.save();

    await recordAudit({
      userId: req.user._id,
      action: 'POLICY_UPDATED',
      resourceType: 'policy',
      resourceId: existing._id,
      details: `Updated policy "${existing.name}" (enabled=${existing.enabled})`,
    });

    res.json({ success: true, data: { policy: existing } });
  } catch (err) {
    next(err);
  }
}

export async function deletePolicy(req, res, next) {
  try {
    const policy = await Policy.findOne({ _id: req.params.id, userId: req.user._id });
    if (!policy) {
      throw new AppError(404, 'Policy not found');
    }
    if (policy.isBuiltIn) {
      throw new AppError(400, 'Built-in baseline policies cannot be deleted; disable them instead');
    }

    await policy.deleteOne();
    await recordAudit({
      userId: req.user._id,
      action: 'POLICY_DELETED',
      resourceType: 'policy',
      resourceId: policy._id,
      details: `Deleted custom policy "${policy.name}"`,
    });

    res.json({ success: true, data: { deletedId: policy._id } });
  } catch (err) {
    next(err);
  }
}
