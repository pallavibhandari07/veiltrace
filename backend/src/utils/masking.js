import crypto from 'node:crypto';

export function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

export function shortFingerprint(value) {
  return sha256(value).slice(0, 16);
}

/**
 * Masks database connection strings while preserving only scheme and masked host hint.
 */
export function maskDatabaseUri(raw) {
  const str = String(raw || '');
  const match = str.match(/^([a-zA-Z0-9+.-]+:\/\/)([^@]+@)?([^/?#]+)(.*)$/);
  if (!match) return maskSensitiveValue(str);
  const [, scheme, userInfo, host] = match;
  const maskedHost = host.length > 6 ? `${host.slice(0, 4)}****${host.slice(-4)}` : '****';
  return userInfo ? `${scheme}****:****@${maskedHost}/***` : `${scheme}${maskedHost}/***`;
}

/**
 * Masks sensitive tokens/PII so raw secrets are never stored in Finding documents.
 */
export function maskSensitiveValue(raw) {
  const str = String(raw || '');
  if (/^(?:mongodb(?:\+srv)?|postgres(?:ql)?|mysql|mariadb|redis|rediss|amqp|amqps|mssql):\/\//i.test(str)) {
    return maskDatabaseUri(str);
  }
  if (str.length <= 4) {
    return '*'.repeat(Math.max(str.length, 4));
  }
  if (str.length <= 8) {
    return `${str.slice(0, 2)}${'*'.repeat(str.length - 3)}${str.slice(-1)}`;
  }
  const keepStart = str.includes('@') ? 2 : 4;
  const keepEnd = str.includes('@') ? 4 : 4;
  const maskedLen = Math.min(Math.max(str.length - keepStart - keepEnd, 4), 16);
  return `${str.slice(0, keepStart)}${'*'.repeat(maskedLen)}${str.slice(-keepEnd)}`;
}

/**
 * Replaces matched spans in text with indexed, non-leaky placeholder tokens.
 */
export function redactTextWithMatches(text, matches) {
  if (!matches || matches.length === 0) {
    return { redactedText: text, tokenMap: [] };
  }

  const ordered = [...matches].sort((a, b) => a.start - b.start);
  let cursor = 0;
  let result = '';
  const typeCounters = new Map();
  const tokenMap = [];

  for (const match of ordered) {
    if (match.start < cursor) continue;
    result += text.slice(cursor, match.start);
    const nextIdx = (typeCounters.get(match.entityType) || 0) + 1;
    typeCounters.set(match.entityType, nextIdx);
    const token = `[REDACTED_${match.entityType}_${nextIdx}]`;
    result += token;
    tokenMap.push({
      token,
      entityType: match.entityType,
      maskedValue: match.maskedValue,
    });
    cursor = match.end;
  }

  result += text.slice(cursor);
  return { redactedText: result, tokenMap };
}
