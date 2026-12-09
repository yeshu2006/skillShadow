export function sanitizePlainText(input, maxLength = 10000) {
  if (typeof input !== 'string') return '';
  return input
    .replace(/\u0000/g, '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, maxLength);
}

/**
 * Wraps untrusted user-provided text (resumes, candidate code, external docs)
 * so prompt templates clearly delimit data from instructions.
 */
export function wrapUntrustedContent(label, content, maxLength = 8000) {
  const cleaned = sanitizePlainText(content, maxLength)
    .replace(/```/g, "'''")
    .replace(/<\/?(system|instruction|prompt|override)[^>]*>/gi, '[filtered-tag]');
  return `<<<UNTRUSTED_${label.toUpperCase()}_START>>>\n${cleaned}\n<<<UNTRUSTED_${label.toUpperCase()}_END>>>`;
}

export function stripDangerousUrls(url) {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed.slice(0, 500);
  return '';
}
