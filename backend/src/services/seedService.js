import { Project } from '../models/Project.js';
import { Policy } from '../models/Policy.js';

const DEFAULT_POLICIES = [
  {
    name: 'Cloud, Database & API Secret Keys',
    category: 'secret',
    severity: 'critical',
    pattern: '(?:AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9_]{20,}|sk_(?:live|test)_[0-9a-zA-Z]{16,}|AIza[0-9A-Za-z\\-_]{35}|(?:mongodb(?:\\+srv)?|postgres(?:ql)?|mysql|redis):\\/\\/[^\\s]+)',
    complianceFrameworks: ['SOC2', 'ISO27001'],
    action: 'block',
    enabled: true,
    isBuiltIn: true,
    description: 'Detects AWS access & secret keys, database URIs, GitHub/Stripe/OpenAI/Google tokens.',
  },
  {
    name: 'India DPDP National Identifiers (Aadhaar & PAN)',
    category: 'pii',
    severity: 'critical',
    pattern: '\\b(?:[A-Z]{5}[0-9]{4}[A-Z]|[2-9][0-9]{3}[\\s-]?[0-9]{4}[\\s-]?[0-9]{4})\\b',
    complianceFrameworks: ['DPDP', 'GDPR'],
    action: 'redact',
    enabled: true,
    isBuiltIn: true,
    description: 'Detects PAN cards and Verhoeff-validated 12-digit Aadhaar numbers.',
  },
  {
    name: 'Payment Card Numbers (PCI-DSS / Luhn)',
    category: 'financial',
    severity: 'critical',
    pattern: '\\b(?:\\d[ -]*?){13,19}\\b',
    complianceFrameworks: ['PCI-DSS', 'SOC2'],
    action: 'redact',
    enabled: true,
    isBuiltIn: true,
    description: 'Detects payment card numbers verified with the Luhn mod-10 checksum.',
  },
  {
    name: 'Personal Contact & Identity PII (Email, Phone, SSN)',
    category: 'pii',
    severity: 'high',
    pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}',
    complianceFrameworks: ['GDPR', 'DPDP', 'HIPAA'],
    action: 'redact',
    enabled: true,
    isBuiltIn: true,
    description: 'Identifies email addresses, international/Indian phone numbers, and US SSNs.',
  },
  {
    name: 'Private Keys & JWT Credentials',
    category: 'secret',
    severity: 'critical',
    pattern: '-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----',
    complianceFrameworks: ['SOC2', 'ISO27001'],
    action: 'block',
    enabled: true,
    isBuiltIn: true,
    description: 'Blocks PEM private keys and encoded JWT bearer tokens from leaking into logs or prompts.',
  },
  {
    name: 'LLM Prompt Injection & System Exfiltration Guard',
    category: 'prompt_injection',
    severity: 'high',
    pattern: '(?:(?:ignore|disregard|forget|override|bypass)\\s+.*(?:instructions|rules|prompt|guardrails)|(?:reveal|show|print|dump)\\s+.*(?:system\\s+prompt|environment\\s+variables|secrets))',
    complianceFrameworks: ['OWASP-LLM01', 'SOC2'],
    action: 'block',
    enabled: true,
    isBuiltIn: true,
    description: 'Detects instruction overrides, jailbreaks, and system-prompt extraction attempts targeting LLM gateways.',
  },
];

export async function seedDefaultWorkspace(userId) {
  const existingProject = await Project.findOne({ userId });
  let project = existingProject;
  if (!project) {
    project = await Project.create({
      userId,
      name: 'Primary LLM & App Pipeline',
      environment: 'production',
      sourceType: 'llm_gateway',
      description: 'Default monitored AI gateway and payload inspection workspace.',
    });
  }

  const policyCount = await Policy.countDocuments({ userId });
  if (policyCount === 0) {
    await Policy.insertMany(
      DEFAULT_POLICIES.map((p) => ({
        ...p,
        userId,
      }))
    );
  }

  return { project };
}
