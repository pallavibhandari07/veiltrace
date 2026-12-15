import mongoose from 'mongoose';
import { ScanJob } from '../models/ScanJob.js';
import { Finding } from '../models/Finding.js';
import { LineageEvent } from '../models/LineageEvent.js';
import { Policy } from '../models/Policy.js';
import { Project } from '../models/Project.js';
import { AuditLog } from '../models/AuditLog.js';

export async function getOverview(req, res, next) {
  try {
    const userObjectId = new mongoose.Types.ObjectId(req.user._id);
    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

    const [
      totalScans,
      totalProjects,
      activePolicies,
      scanAgg,
      severityAgg,
      statusAgg,
      categoryAgg,
      complianceAgg,
      trendAgg,
      recentScans,
    ] = await Promise.all([
      ScanJob.countDocuments({ userId: userObjectId }),
      Project.countDocuments({ userId: userObjectId }),
      Policy.countDocuments({ userId: userObjectId, enabled: true }),
      ScanJob.aggregate([
        { $match: { userId: userObjectId } },
        {
          $group: {
            _id: null,
            avgRiskScore: { $avg: '$riskScore' },
            blockedPrompts: {
              $sum: { $cond: [{ $eq: ['$firewallDecision', 'blocked'] }, 1, 0] },
            },
          },
        },
      ]),
      Finding.aggregate([
        { $match: { userId: userObjectId, status: { $in: ['open', 'investigating'] } } },
        { $group: { _id: '$severity', count: { $sum: 1 } } },
      ]),
      Finding.aggregate([
        { $match: { userId: userObjectId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Finding.aggregate([
        { $match: { userId: userObjectId } },
        { $group: { _id: '$entityType', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
      Finding.aggregate([
        { $match: { userId: userObjectId, status: { $in: ['open', 'investigating'] } } },
        { $unwind: '$complianceFrameworks' },
        { $group: { _id: '$complianceFrameworks', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      ScanJob.aggregate([
        { $match: { userId: userObjectId, createdAt: { $gte: fourteenDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            scans: { $sum: 1 },
            findings: { $sum: '$findingCount' },
            avgRisk: { $avg: '$riskScore' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      ScanJob.find({ userId: userObjectId })
        .populate('projectId', 'name')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
    ]);

    const severityCounts = { critical: 0, high: 0, medium: 0, low: 0 };
    for (const s of severityAgg) {
      if (s._id in severityCounts) severityCounts[s._id] = s.count;
    }

    const statusCounts = { open: 0, investigating: 0, mitigated: 0, false_positive: 0 };
    for (const s of statusAgg) {
      if (s._id in statusCounts) statusCounts[s._id] = s.count;
    }

    const openActiveFindings = statusCounts.open + statusCounts.investigating;
    const avgRiskScore = scanAgg[0] ? Math.round(scanAgg[0].avgRiskScore) : 0;
    const blockedPrompts = scanAgg[0]?.blockedPrompts || 0;

    // Posture score (100 = completely clean, penalized by active open/investigating findings)
    const penalty = Math.min(
      85,
      severityCounts.critical * 12 +
        severityCounts.high * 6 +
        severityCounts.medium * 2 +
        severityCounts.low
    );
    const postureScore = totalScans === 0 ? 100 : Math.max(15, 100 - penalty);

    res.json({
      success: true,
      data: {
        summary: {
          postureScore,
          totalScans,
          totalProjects,
          activePolicies,
          openFindings: openActiveFindings,
          avgRiskScore,
          blockedPrompts,
        },
        severityCounts,
        statusCounts,
        topEntities: categoryAgg.map((e) => ({ entityType: e._id, count: e.count })),
        complianceExposure: complianceAgg.map((c) => ({ framework: c._id, count: c.count })),
        trend: trendAgg.map((t) => ({
          date: t._id,
          scans: t.scans,
          findings: t.findings,
          avgRisk: Math.round(t.avgRisk),
        })),
        recentScans,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getLineage(req, res, next) {
  try {
    const filter = { userId: req.user._id };
    if (req.query.projectId) filter.projectId = req.query.projectId;

    const events = await LineageEvent.find(filter)
      .populate('projectId', 'name environment')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const nodeMap = new Map();
    const edgeMap = new Map();

    const registerNode = (id, label, stage, severity = 'none') => {
      const existing = nodeMap.get(id);
      if (!existing) {
        nodeMap.set(id, { id, label, stage, eventCount: 1, highestSeverity: severity });
      } else {
        existing.eventCount += 1;
      }
    };

    const addEdge = (source, target, actionTaken, severity) => {
      const key = `${source}=>${target}=>${actionTaken}`;
      const existing = edgeMap.get(key);
      if (!existing) {
        edgeMap.set(key, { id: key, source, target, actionTaken, severity, count: 1 });
      } else {
        existing.count += 1;
      }
    };

    for (const ev of events) {
      const srcId = `src:${ev.sourceNode}`;
      const detId = `det:${ev.detectorStage}`;
      const dstId = `dst:${ev.destinationNode}`;

      registerNode(srcId, ev.sourceNode, 'source', ev.highestSeverity);
      registerNode(detId, ev.detectorStage, 'detector', ev.highestSeverity);
      registerNode(dstId, ev.destinationNode, 'destination', ev.highestSeverity);

      addEdge(srcId, detId, 'inspected', ev.highestSeverity);
      addEdge(detId, dstId, ev.actionTaken, ev.highestSeverity);
    }

    res.json({
      success: true,
      data: {
        nodes: Array.from(nodeMap.values()),
        edges: Array.from(edgeMap.values()),
        events,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAuditLogs(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit || '20', 10)));
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      AuditLog.find({ userId: req.user._id }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      AuditLog.countDocuments({ userId: req.user._id }),
    ]);

    res.json({
      success: true,
      data: {
        logs,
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
