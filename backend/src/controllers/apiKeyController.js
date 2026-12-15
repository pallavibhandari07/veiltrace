import crypto from 'node:crypto';
import { ApiKey } from '../models/ApiKey.js';
import { Project } from '../models/Project.js';
import { AppError } from '../middleware/errorHandler.js';
import { sha256 } from '../utils/masking.js';
import { recordAudit } from '../services/auditService.js';

export async function listApiKeys(req, res, next) {
  try {
    const keys = await ApiKey.find({ userId: req.user._id })
      .populate('projectId', 'name environment')
      .select('-keyHash')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: { apiKeys: keys } });
  } catch (err) {
    next(err);
  }
}

export async function createApiKey(req, res, next) {
  try {
    const { projectId, name } = req.body;
    const project = await Project.findOne({ _id: projectId, userId: req.user._id });
    if (!project) {
      throw new AppError(404, 'Project not found');
    }

    const rawSecret = `vt_live_${crypto.randomBytes(24).toString('hex')}`;
    const keyPrefix = rawSecret.slice(0, 14);
    const keyHash = sha256(rawSecret);

    const apiKey = await ApiKey.create({
      userId: req.user._id,
      projectId: project._id,
      name,
      keyPrefix,
      keyHash,
    });

    await recordAudit({
      userId: req.user._id,
      action: 'API_KEY_CREATED',
      resourceType: 'api_key',
      resourceId: apiKey._id,
      details: `Created API key "${name}" (${keyPrefix}...)`,
    });

    res.status(201).json({
      success: true,
      data: {
        apiKey: {
          _id: apiKey._id,
          name: apiKey.name,
          keyPrefix: apiKey.keyPrefix,
          projectId: apiKey.projectId,
          createdAt: apiKey.createdAt,
        },
        plainTextKey: rawSecret,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function revokeApiKey(req, res, next) {
  try {
    const apiKey = await ApiKey.findOne({ _id: req.params.id, userId: req.user._id });
    if (!apiKey) {
      throw new AppError(404, 'API key not found');
    }

    apiKey.revokedAt = new Date();
    await apiKey.save();

    await recordAudit({
      userId: req.user._id,
      action: 'API_KEY_REVOKED',
      resourceType: 'api_key',
      resourceId: apiKey._id,
      details: `Revoked API key "${apiKey.name}" (${apiKey.keyPrefix}...)`,
    });

    res.json({ success: true, data: { revokedId: apiKey._id } });
  } catch (err) {
    next(err);
  }
}
