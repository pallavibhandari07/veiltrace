import { Policy } from '../models/Policy.js';
import { ScanJob } from '../models/ScanJob.js';
import { Finding } from '../models/Finding.js';
import { LineageEvent } from '../models/LineageEvent.js';
import { runDeterministicScan } from './deterministicScanner.js';
import { analyzeScanWithGemini } from './aiSecurityService.js';
import { recordAudit } from './auditService.js';
import { sha256 } from '../utils/masking.js';

export async function executeAndPersistScan({
  userId,
  projectId,
  scanType,
  sourceLabel,
  destinationLabel,
  content,
  enableAiAnalysis = true,
  firewallDecision = 'n/a',
  auditAction = 'SCAN_EXECUTED',
  auditResourceType = 'scan',
}) {
  const userPolicies = await Policy.find({ userId, enabled: true }).lean();
  const detResult = runDeterministicScan(content, userPolicies);

  const matchedCategories = new Set(detResult.findings.map((f) => f.category));
  const matchedPolicies = userPolicies.filter((p) => matchedCategories.has(p.category));

  let aiReport;
  if (enableAiAnalysis && detResult.findings.length > 0) {
    aiReport = await analyzeScanWithGemini({
      scanType,
      sourceLabel,
      destinationLabel,
      scanResult: detResult,
      matchedPolicies,
    });
  } else {
    aiReport = {
      aiStatus: 'skipped',
      aiModel: '',
      aiWarning: '',
      isLikelyTestData: false,
      adjustedRiskScore: detResult.riskScore,
      executiveSummary:
        detResult.findings.length === 0
          ? 'Scan completed cleanly with zero sensitive exposures detected.'
          : `Deterministic scan flagged ${detResult.findings.length} finding(s) (AI contextual analysis disabled for this scan).`,
      complianceImpact: detResult.complianceImpact,
      remediationSteps:
        detResult.findings.length === 0
          ? ['No remediation required.']
          : ['Review flagged findings and rotate or redact exposed entities.'],
      entityRationales: {},
    };
  }

  const finalRiskScore =
    aiReport.aiStatus === 'verified' ? Math.round(aiReport.adjustedRiskScore) : detResult.riskScore;
  const mergedCompliance = Array.from(
    new Set([...(detResult.complianceImpact || []), ...(aiReport.complianceImpact || [])])
  );

  const scanJob = await ScanJob.create({
    userId,
    projectId,
    scanType,
    sourceLabel,
    destinationLabel,
    contentHash: sha256(content),
    payloadSizeBytes: Buffer.byteLength(content, 'utf8'),
    riskScore: finalRiskScore,
    findingCount: detResult.findings.length,
    aiStatus: aiReport.aiStatus,
    aiSummary: aiReport.executiveSummary,
    aiModel: aiReport.aiModel,
    aiWarning: aiReport.aiWarning,
    isLikelyTestData: aiReport.isLikelyTestData,
    complianceImpact: mergedCompliance,
    remediationSteps: aiReport.remediationSteps,
    redactedPreview: detResult.redactedPreview,
    firewallDecision,
  });

  let createdFindings = [];
  if (detResult.findings.length > 0) {
    const docsToInsert = detResult.findings.map((f) => ({
      userId,
      projectId,
      scanJobId: scanJob._id,
      policyId: f.policyId || null,
      entityType: f.entityType,
      category: f.category,
      severity: f.severity,
      status: 'open',
      maskedValue: f.maskedValue,
      valueFingerprint: f.valueFingerprint,
      lineNumber: f.lineNumber,
      contextSnippet: f.contextSnippet,
      confidence: f.confidence,
      complianceFrameworks: f.complianceFrameworks,
      aiRationale: aiReport.entityRationales?.[f.entityType] || '',
    }));
    createdFindings = await Finding.insertMany(docsToInsert);
  }

  let lineageAction = 'allowed';
  if (firewallDecision === 'blocked') {
    lineageAction = 'blocked';
  } else if (firewallDecision === 'redacted' || detResult.findings.length > 0) {
    lineageAction = scanType === 'prompt_firewall' ? 'redacted' : 'flagged';
  }

  const lineageEvent = await LineageEvent.create({
    userId,
    projectId,
    scanJobId: scanJob._id,
    sourceNode: sourceLabel,
    detectorStage: 'VeilTrace Hybrid Guard',
    destinationNode: destinationLabel,
    actionTaken: lineageAction,
    highestSeverity: detResult.highestSeverity,
    entityTypes: [...new Set(detResult.findings.map((f) => f.entityType))],
  });

  await recordAudit({
    userId,
    action: auditAction,
    resourceType: auditResourceType,
    resourceId: scanJob._id,
    details: `${scanType} scan on "${sourceLabel}" -> "${destinationLabel}": ${detResult.findings.length} finding(s), risk ${finalRiskScore}/100.`,
  });

  return {
    scanJob,
    findings: createdFindings,
    lineageEvent,
    redactedText: detResult.redactedText,
    tokenMap: detResult.tokenMap,
    shouldBlock: detResult.shouldBlock,
  };
}
