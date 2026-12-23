/**
 * URL sanitization with no DOM dependencies.
 *
 * Kept separate from ./security (which imports isomorphic-dompurify/jsdom)
 * so SSR-rendered pages can validate URLs without pulling jsdom into the
 * server bundle — that import crashed /skills and /trending SSR with 503s.
 */

// Validate and sanitize URLs: only http/https, no scriptable schemes.
export function sanitizeUrl(url: string): string {
  try {
    const urlObj = new URL(url);

    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      return '#';
    }

    const suspiciousPatterns = [/javascript:/i, /data:/i, /vbscript:/i, /file:/i];

    if (suspiciousPatterns.some(pattern => pattern.test(url))) {
      return '#';
    }

    return urlObj.toString();
  } catch {
    return '#';
  }
}
