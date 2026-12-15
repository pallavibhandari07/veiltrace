import { Project } from '../models/Project.js';
import { AppError } from '../middleware/errorHandler.js';
import { executeAndPersistScan } from '../services/scanOrchestrator.js';
import { executeSafePromptWithGemini } from '../services/aiSecurityService.js';
import { runDeterministicScan } from '../services/deterministicScanner.js';
import { Policy } from '../models/Policy.js';

export async function inspectPrompt(req, res, next) {
  try {
    const { projectId, prompt, sourceLabel, destinationLabel, runSafeModel } = req.body;
    const targetProjectId = req.apiKeyProjectId || projectId;

    let project;
    if (targetProjectId) {
      project = await Project.findOne({ _id: targetProjectId, userId: req.user._id });
    } else {
      project = await Project.findOne({ userId: req.user._id }).sort({ createdAt: 1 });
    }
    if (!project) {
      throw new AppError(404, 'No valid project found for Prompt Firewall inspection');
    }

    const policies = await Policy.find({ userId: req.user._id, enabled: true }).lean();
    const preCheck = runDeterministicScan(prompt, policies);

    let decision = 'allowed';
    if (preCheck.shouldBlock) {
      decision = 'blocked';
    } else if (preCheck.findings.length > 0) {
      decision = 'redacted';
    }

    const result = await executeAndPersistScan({
      userId: req.user._id,
      projectId: project._id,
      scanType: 'prompt_firewall',
      sourceLabel,
      destinationLabel,
      content: prompt,
      enableAiAnalysis: preCheck.findings.length > 0,
      firewallDecision: decision,
      auditAction: decision === 'blocked' ? 'PROMPT_BLOCKED' : 'PROMPT_INSPECTED',
      auditResourceType: 'guard',
    });

    let safeModelResponse = null;
    if (runSafeModel && decision !== 'blocked') {
      safeModelResponse = await executeSafePromptWithGemini({
        sanitizedPrompt: result.redactedText || result.scanJob.redactedPreview,
      });
    }

    res.status(200).json({
      success: true,
      data: {
        decision,
        blocked: decision === 'blocked',
        sanitizedPrompt: result.redactedText || result.scanJob.redactedPreview,
        tokenMap: result.tokenMap,
        scanJob: result.scanJob,
        findings: result.findings,
        safeModelResponse,
      },
    });
  } catch (err) {
    next(err);
  }
}
