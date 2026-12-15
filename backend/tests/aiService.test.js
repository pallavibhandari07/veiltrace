import test from 'node:test';
import assert from 'node:assert/strict';
import { env } from '../src/config/env.js';
import { runDeterministicScan } from '../src/services/deterministicScanner.js';
import { analyzeScanWithGemini } from '../src/services/aiSecurityService.js';

test('AI security service skips LLM call cleanly when zero findings exist', async () => {
  const emptyScan = runDeterministicScan('Hello team, deployment completed at 10:00 UTC.', []);
  const report = await analyzeScanWithGemini({
    scanType: 'text',
    sourceLabel: 'Unit Test Clean Input',
    destinationLabel: 'Log Store',
    scanResult: emptyScan,
  });

  assert.equal(report.aiStatus, 'skipped');
  assert.equal(report.adjustedRiskScore, 0);
});

test('AI security service runs live Gemini analysis when key is configured', async () => {
  const syntheticStripe = ['sk', 'live', '9876543210abcdefABCDEF1234'].join('_');
  const samplePayload = [
    `STRIPE_SECRET_KEY=${syntheticStripe}`,
    'Customer email: priya.sharma@fintech-demo.in, PAN: ABCDE1234F',
  ].join('\n');

  const scanResult = runDeterministicScan(samplePayload, []);
  const report = await analyzeScanWithGemini({
    scanType: 'text',
    sourceLabel: 'Unit Test Leak',
    destinationLabel: 'LLM Gateway',
    scanResult,
  });

  if (env.geminiApiKey) {
    assert.ok(['verified', 'degraded_deterministic'].includes(report.aiStatus));
    assert.ok(report.executiveSummary.length > 10);
    assert.ok(Array.isArray(report.remediationSteps) && report.remediationSteps.length >= 1);
  } else {
    assert.equal(report.aiStatus, 'degraded_deterministic');
  }
});

test('AI security service falls back cleanly to deterministic mode when key is missing', async () => {
  const originalKey = env.geminiApiKey;
  env.geminiApiKey = '';
  try {
    const scanResult = runDeterministicScan('AWS_KEY=AKIAIOSFODNN7REALKEY', []);
    const fallbackReport = await analyzeScanWithGemini({
      scanType: 'text',
      sourceLabel: 'Fallback Unit Test',
      destinationLabel: 'Log Store',
      scanResult,
    });
    assert.equal(fallbackReport.aiStatus, 'degraded_deterministic');
    assert.ok(fallbackReport.adjustedRiskScore > 0);
    assert.ok(fallbackReport.aiWarning.includes('GEMINI_API_KEY'));
  } finally {
    env.geminiApiKey = originalKey;
  }
});
