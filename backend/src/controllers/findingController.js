import { Finding } from '../models/Finding.js';
import { AppError } from '../middleware/errorHandler.js';
import { recordAudit } from '../services/auditService.js';

export async function listFindings(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit || '15', 10)));
    const skip = (page - 1) * limit;

    const filter = { userId: req.user._id };
    if (req.query.severity) filter.severity = req.query.severity;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.projectId) filter.projectId = req.query.projectId;
    if (req.query.q) {
      const q = String(req.query.q).trim();
      filter.$or = [
        { entityType: { $regex: q, $options: 'i' } },
        { maskedValue: { $regex: q, $options: 'i' } },
        { contextSnippet: { $regex: q, $options: 'i' } },
      ];
    }

    const sortParam = req.query.sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };

    const [findings, total] = await Promise.all([
      Finding.find(filter)
        .populate('projectId', 'name environment')
        .sort(sortParam)
        .skip(skip)
        .limit(limit)
        .lean(),
      Finding.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        findings,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateFinding(req, res, next) {
  try {
    const finding = await Finding.findOne({ _id: req.params.id, userId: req.user._id });
    if (!finding) {
      throw new AppError(404, 'Finding not found');
    }

    const { status, analystNotes } = req.body;
    if (status) {
      finding.status = status;
      finding.resolvedAt = status === 'mitigated' || status === 'false_positive' ? new Date() : null;
    }
    if (typeof analystNotes === 'string') {
      finding.analystNotes = analystNotes;
    }

    await finding.save();

    await recordAudit({
      userId: req.user._id,
      action: 'FINDING_TRIAGED',
      resourceType: 'finding',
      resourceId: finding._id,
      details: `Updated finding ${finding.entityType} status="${finding.status}"`,
    });

    res.json({ success: true, data: { finding } });
  } catch (err) {
    next(err);
  }
}
