import path from 'node:path';
import { Project } from '../models/Project.js';
import { ScanJob } from '../models/ScanJob.js';
import { Finding } from '../models/Finding.js';
import { AppError } from '../middleware/errorHandler.js';
import { executeAndPersistScan } from '../services/scanOrchestrator.js';
import { fileScanFieldsSchema, textScanSchema } from '../validators/scanValidator.js';

const ALLOWED_EXTENSIONS = new Set([
  '.txt',
  '.json',
  '.csv',
  '.env',
  '.md',
  '.log',
  '.yaml',
  '.yml',
  '.js',
  '.ts',
  '.py',
]);

function parseBoolFlag(val, fallback = true) {
  if (typeof val === 'boolean') return val;
  if (val === 'false') return false;
  if (val === 'true') return true;
  return fallback;
}

export async function runScan(req, res, next) {
  try {
    let payloadData;
    let scanType = 'text';

    if (req.file) {
      const ext = path.extname(req.file.originalname || '').toLowerCase();
      if (ext && !ALLOWED_EXTENSIONS.has(ext)) {
        throw new AppError(
          400,
          `Unsupported file type "${ext}". Allowed: ${Array.from(ALLOWED_EXTENSIONS).join(', ')}`
        );
      }

      const content = req.file.buffer.toString('utf8');
      if (!content.trim()) {
        throw new AppError(400, 'Uploaded file is empty');
      }
      if (content.includes('\u0000')) {
        throw new AppError(400, 'Binary files are not supported; upload plain-text formats only');
      }

      const parsedFields = fileScanFieldsSchema.parse(req.body);
      scanType = 'file';
      payloadData = {
        projectId: parsedFields.projectId,
        sourceLabel: parsedFields.sourceLabel || `File: ${req.file.originalname}`,
        destinationLabel: parsedFields.destinationLabel,
        content: content.slice(0, 200000),
        enableAiAnalysis: parseBoolFlag(parsedFields.enableAiAnalysis, true),
      };
    } else {
      const parsedBody = textScanSchema.parse(req.body);
      payloadData = {
        ...parsedBody,
        enableAiAnalysis: parseBoolFlag(parsedBody.enableAiAnalysis, true),
      };
    }

    const project = await Project.findOne({
      _id: payloadData.projectId,
      userId: req.user._id,
    });
    if (!project) {
      throw new AppError(404, 'Target project not found');
    }

    const result = await executeAndPersistScan({
      userId: req.user._id,
      projectId: project._id,
      scanType,
      sourceLabel: payloadData.sourceLabel,
      destinationLabel: payloadData.destinationLabel,
      content: payloadData.content,
      enableAiAnalysis: payloadData.enableAiAnalysis,
      auditAction: scanType === 'file' ? 'FILE_SCANNED' : 'TEXT_SCANNED',
      auditResourceType: 'scan',
    });

    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function listScans(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit || '15', 10)));
    const skip = (page - 1) * limit;

    const filter = { userId: req.user._id };
    if (req.query.projectId) filter.projectId = req.query.projectId;
    if (req.query.scanType) filter.scanType = req.query.scanType;
    if (req.query.q) {
      const q = String(req.query.q).trim();
      filter.$or = [
        { sourceLabel: { $regex: q, $options: 'i' } },
        { destinationLabel: { $regex: q, $options: 'i' } },
      ];
    }

    const [scans, total] = await Promise.all([
      ScanJob.find(filter)
        .populate('projectId', 'name environment')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ScanJob.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        scans,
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

export async function getScanById(req, res, next) {
  try {
    const scanJob = await ScanJob.findOne({
      _id: req.params.id,
      userId: req.user._id,
    })
      .populate('projectId', 'name environment')
      .lean();

    if (!scanJob) {
      throw new AppError(404, 'Scan record not found');
    }

    const findings = await Finding.find({
      scanJobId: scanJob._id,
      userId: req.user._id,
    })
      .sort({ lineNumber: 1 })
      .lean();

    res.json({
      success: true,
      data: { scanJob, findings },
    });
  } catch (err) {
    next(err);
  }
}
