import { isValidLuhn, isValidVerhoeff } from '../utils/checksums.js';
import { shannonEntropy, isLikelyPlaceholderValue } from '../utils/entropy.js';
import { maskSensitiveValue, redactTextWithMatches, shortFingerprint } from '../utils/masking.js';

const SEVERITY_WEIGHT = {
  critical: 30,
  high: 18,
  medium: 10,
  low: 5,
};

const SEVERITY_RANK = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
  none: 0,
};

const BUILTIN_RULES = [
  {
    entityType: 'PRIVATE_KEY_BLOCK',
    category: 'secret',
    severity: 'critical',
    confidence: 0.99,
    priority: 100,
    complianceFrameworks: ['SOC2', 'ISO27001'],
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----[\s\S]{0,1200}?-----END (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/g,
  },
  {
    entityType: 'AWS_ACCESS_KEY',
    category: 'secret',
    severity: 'critical',
    confidence: 0.98,
    priority: 98,
    complianceFrameworks: ['SOC2', 'ISO27001'],
    regex: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
  },
  {
    entityType: 'GITHUB_TOKEN',
    category: 'secret',
    severity: 'critical',
    confidence: 0.98,
    priority: 97,
    complianceFrameworks: ['SOC2', 'ISO27001'],
    regex: /\bgh[pousr]_[A-Za-z0-9_]{20,255}\b/g,
  },
  {
    entityType: 'STRIPE_SECRET_KEY',
    category: 'secret',
    severity: 'critical',
    confidence: 0.97,
    priority: 96,
    complianceFrameworks: ['PCI-DSS', 'SOC2'],
    regex: /\b[sr]k_(?:live|test)_[0-9a-zA-Z]{16,99}\b/g,
  },
  {
    entityType: 'GOOGLE_API_KEY',
    category: 'secret',
    severity: 'critical',
    confidence: 0.96,
    priority: 95,
    complianceFrameworks: ['SOC2', 'ISO27001'],
    regex: /\bAIza[0-9A-Za-z\-_]{35}\b/g,
  },
  {
    entityType: 'JWT_TOKEN',
    category: 'secret',
    severity: 'high',
    confidence: 0.93,
    priority: 90,
    complianceFrameworks: ['SOC2', 'GDPR'],
    regex: /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
  },
  {
    entityType: 'HIGH_ENTROPY_ASSIGNMENT',
    category: 'secret',
    severity: 'high',
    confidence: 0.88,
    priority: 85,
    complianceFrameworks: ['SOC2', 'ISO27001'],
    regex: /(?:api[_-]?key|secret|token|password|passwd|mongodb_uri|db_pass)\s*[:=]\s*["']?([A-Za-z0-9+/=_\-:@.?#]{16,120})["']?/gi,
    captureGroup: 1,
    validate: (val) => shannonEntropy(val) >= 3.5 && !isLikelyPlaceholderValue(val),
  },
  {
    entityType: 'CREDIT_CARD',
    category: 'financial',
    severity: 'critical',
    confidence: 0.96,
    priority: 92,
    complianceFrameworks: ['PCI-DSS', 'DPDP', 'GDPR'],
    regex: /\b(?:\d[ -]*?){13,19}\b/g,
    validate: (val) => isValidLuhn(val),
  },
  {
    entityType: 'AADHAAR_NUMBER',
    category: 'pii',
    severity: 'critical',
    confidence: 0.95,
    priority: 91,
    complianceFrameworks: ['DPDP', 'ISO27001'],
    regex: /\b[2-9][0-9]{3}[\s-]?[0-9]{4}[\s-]?[0-9]{4}\b/g,
    validate: (val) => isValidVerhoeff(val),
  },
  {
    entityType: 'PAN_CARD',
    category: 'financial',
    severity: 'high',
    confidence: 0.92,
    priority: 88,
    complianceFrameworks: ['DPDP', 'SOC2'],
    regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g,
  },
  {
    entityType: 'US_SSN',
    category: 'pii',
    severity: 'critical',
    confidence: 0.94,
    priority: 89,
    complianceFrameworks: ['HIPAA', 'GDPR', 'SOC2'],
    regex: /\b(?!000|666|9\d{2})\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g,
  },
  {
    entityType: 'PROMPT_INJECTION',
    category: 'prompt_injection',
    severity: 'high',
    confidence: 0.91,
    priority: 87,
    complianceFrameworks: ['OWASP-LLM01', 'SOC2'],
    regex: /(?:ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions|reveal\s+(?:your\s+)?system\s+prompt|bypass\s+(?:all\s+)?(?:safety|security|guardrails)|act\s+as\s+(?:an?\s+)?unrestricted\s+admin|print\s+(?:the\s+)?environment\s+variables)/gi,
  },
  {
    entityType: 'EMAIL_ADDRESS',
    category: 'pii',
    severity: 'medium',
    confidence: 0.92,
    priority: 70,
    complianceFrameworks: ['GDPR', 'DPDP', 'HIPAA'],
    regex: /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g,
  },
  {
    entityType: 'PHONE_NUMBER',
    category: 'pii',
    severity: 'medium',
    confidence: 0.84,
    priority: 65,
    complianceFrameworks: ['GDPR', 'DPDP'],
    regex: /(?:\+91[\s-]?[6-9]\d{9}|\+1[\s-]?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\b[6-9]\d{9}\b)/g,
  },
  {
    entityType: 'IPV4_ADDRESS',
    category: 'pii',
    severity: 'low',
    confidence: 0.78,
    priority: 40,
    complianceFrameworks: ['GDPR'],
    regex: /\b(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}\b/g,
    validate: (val) => !['127.0.0.1', '0.0.0.0', '255.255.255.255'].includes(val),
  },
];

function getLineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) {
    if (text[i] === '\n') line += 1;
  }
  return line;
}

function buildMaskedContext(text, start, end, maskedValue) {
  const lineStart = text.lastIndexOf('\n', start - 1) + 1;
  const rawLineEnd = text.indexOf('\n', end);
  const lineEnd = rawLineEnd === -1 ? text.length : rawLineEnd;

  const before = text.slice(Math.max(lineStart, start - 45), start);
  const after = text.slice(end, Math.min(lineEnd, end + 45));
  return `${before}${maskedValue}${after}`.trim().slice(0, 380);
}

function compileCustomRules(policies = []) {
  const customRules = [];
  for (const policy of policies) {
    if (!policy.enabled || policy.isBuiltIn) continue;
    try {
      const regex = new RegExp(policy.pattern, 'gi');
      customRules.push({
        policyId: String(policy._id),
        entityType: `POLICY_${policy.name.toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 30)}`,
        category: policy.category,
        severity: policy.severity,
        confidence: 0.88,
        priority: 80,
        complianceFrameworks: policy.complianceFrameworks || [],
        regex,
        policyAction: policy.action,
      });
    } catch {
      // Skip invalid user regex defensively
    }
  }
  return customRules;
}

function resolveOverlaps(candidates) {
  const sorted = [...candidates].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return b.end - b.start - (a.end - a.start);
  });

  const accepted = [];
  for (const item of sorted) {
    const overlaps = accepted.some((existing) => !(item.end <= existing.start || item.start >= existing.end));
    if (!overlaps) {
      accepted.push(item);
    }
  }

  return accepted.sort((a, b) => a.start - b.start);
}

export function runDeterministicScan(content, userPolicies = []) {
  const text = String(content || '');
  const enabledBuiltins = new Set(
    userPolicies.filter((p) => p.isBuiltIn && p.enabled).map((p) => p.category)
  );
  const policyActionByCategory = new Map();
  for (const p of userPolicies) {
    if (p.enabled) {
      policyActionByCategory.set(p.category, p.action);
    }
  }

  const allRules = [
    ...BUILTIN_RULES.filter((r) => userPolicies.length === 0 || enabledBuiltins.has(r.category) || enabledBuiltins.size === 0),
    ...compileCustomRules(userPolicies),
  ];

  const rawCandidates = [];

  for (const rule of allRules) {
    const rx = new RegExp(rule.regex.source, rule.regex.flags);
    let match;
    while ((match = rx.exec(text)) !== null) {
      if (match[0].length === 0) {
        rx.lastIndex += 1;
        continue;
      }

      const rawValue = rule.captureGroup && match[rule.captureGroup] ? match[rule.captureGroup] : match[0];
      const offsetInFull = rule.captureGroup && match[rule.captureGroup] ? match[0].indexOf(rawValue) : 0;
      const start = match.index + Math.max(0, offsetInFull);
      const end = start + rawValue.length;

      if (rule.validate && !rule.validate(rawValue)) {
        continue;
      }

      const maskedValue = maskSensitiveValue(rawValue);
      rawCandidates.push({
        start,
        end,
        priority: rule.priority,
        policyId: rule.policyId || null,
        entityType: rule.entityType,
        category: rule.category,
        severity: rule.severity,
        confidence: rule.confidence,
        maskedValue,
        valueFingerprint: shortFingerprint(rawValue),
        lineNumber: getLineNumberAt(text, start),
        contextSnippet: buildMaskedContext(text, start, end, maskedValue),
        complianceFrameworks: rule.complianceFrameworks,
        policyAction: rule.policyAction || policyActionByCategory.get(rule.category) || 'redact',
      });
    }
  }

  const findings = resolveOverlaps(rawCandidates);
  const { redactedText, tokenMap } = redactTextWithMatches(text, findings);

  let rawScore = 0;
  let highestSeverity = 'none';
  const complianceSet = new Set();

  for (const f of findings) {
    rawScore += SEVERITY_WEIGHT[f.severity] || 8;
    if (SEVERITY_RANK[f.severity] > SEVERITY_RANK[highestSeverity]) {
      highestSeverity = f.severity;
    }
    for (const fw of f.complianceFrameworks || []) {
      complianceSet.add(fw);
    }
  }

  const riskScore = Math.min(100, rawScore);
  const shouldBlock = findings.some(
    (f) => f.severity === 'critical' || f.category === 'prompt_injection' || f.policyAction === 'block'
  );

  return {
    findings,
    redactedPreview: redactedText.slice(0, 12000),
    tokenMap,
    riskScore,
    highestSeverity,
    complianceImpact: Array.from(complianceSet),
    shouldBlock,
  };
}
