import mongoose from 'mongoose';
import { Project } from '../models/Project.js';
import { ScanJob } from '../models/ScanJob.js';
import { Finding } from '../models/Finding.js';
import { LineageEvent } from '../models/LineageEvent.js';
import { ApiKey } from '../models/ApiKey.js';
import { AppError } from '../middleware/errorHandler.js';
import { recordAudit } from '../services/auditService.js';

export async function listProjects(req, res, next) {
  try {
    const userId = req.user._id;
    const projects = await Project.find({ userId }).sort({ createdAt: -1 }).lean();

    const [scanCounts, openFindingCounts] = await Promise.all([
      ScanJob.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(userId) } },
        { $group: { _id: '$projectId', totalScans: { $sum: 1 }, avgRisk: { $avg: '$riskScore' } } },
      ]),
      Finding.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(userId), status: 'open' } },
        { $group: { _id: '$projectId', openFindings: { $sum: 1 } } },
      ]),
    ]);

    const scanMap = new Map(scanCounts.map((s) => [String(s._id), s]));
    const openMap = new Map(openFindingCounts.map((f) => [String(f._id), f.openFindings]));

    const enriched = projects.map((p) => {
      const s = scanMap.get(String(p._id));
      return {
        ...p,
        stats: {
          totalScans: s?.totalScans || 0,
          avgRiskScore: s ? Math.round(s.avgRisk) : 0,
          openFindings: openMap.get(String(p._id)) || 0,
        },
      };
    });

    res.json({ success: true, data: { projects: enriched } });
  } catch (err) {
    next(err);
  }
}

export async function createProject(req, res, next) {
  try {
    const project = await Project.create({
      ...req.body,
      userId: req.user._id,
    });

    await recordAudit({
      userId: req.user._id,
      action: 'PROJECT_CREATED',
      resourceType: 'project',
      resourceId: project._id,
      details: `Created project "${project.name}" (${project.environment})`,
    });

    res.status(201).json({ success: true, data: { project } });
  } catch (err) {
    next(err);
  }
}

export async function updateProject(req, res, next) {
  try {
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!project) {
      throw new AppError(404, 'Project not found');
    }

    await recordAudit({
      userId: req.user._id,
      action: 'PROJECT_UPDATED',
      resourceType: 'project',
      resourceId: project._id,
      details: `Updated project "${project.name}"`,
    });

    res.json({ success: true, data: { project } });
  } catch (err) {
    next(err);
  }
}

export async function deleteProject(req, res, next) {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!project) {
      throw new AppError(404, 'Project not found');
    }

    const totalProjects = await Project.countDocuments({ userId: req.user._id });
    if (totalProjects <= 1) {
      throw new AppError(400, 'Cannot delete your only remaining project');
    }

    await project.deleteOne();

    await Promise.all([
      ScanJob.deleteMany({ projectId: project._id, userId: req.user._id }),
      Finding.deleteMany({ projectId: project._id, userId: req.user._id }),
      LineageEvent.deleteMany({ projectId: project._id, userId: req.user._id }),
      ApiKey.deleteMany({ projectId: project._id, userId: req.user._id }),
    ]);

    await recordAudit({
      userId: req.user._id,
      action: 'PROJECT_DELETED',
      resourceType: 'project',
      resourceId: project._id,
      details: `Deleted project "${project.name}" and associated telemetry`,
    });

    res.json({ success: true, data: { deletedId: project._id } });
  } catch (err) {
    next(err);
  }
}
