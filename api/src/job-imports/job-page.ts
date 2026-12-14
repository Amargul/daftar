// Reads a job page's HTML without a browser: the structured job data most job boards publish for
// search engines (schema.org JobPosting in JSON-LD), and the readable text as a fallback.
// Pure functions, so they are easy to test with saved pages.

export type PostingFields = {
  company: string | null;
  role: string | null;
  location: string | null;
  description: string | null;
};

// The same limits as the application fields, so a filled form always saves.
export const FIELD_MAX = 120;
export const DESCRIPTION_MAX = 20_000;

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: "'",
  lsquo: "'",
  ldquo: '"',
  rdquo: '"',
  ndash: '-',
  mdash: '-',
  hellip: '...',
  bull: '-',
  middot: '-',
  trade: '(TM)',
  reg: '(R)',
  copy: '(c)',
};

/** "&amp;" becomes "&", "&#39;" and "&#x27;" become "'". Unknown names are left as they are. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === '#') {
      const value = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(value) && value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : match;
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match;
  });
}

/** HTML as plain text: paragraphs and list items on their own lines, tags removed, spaces tidied. */
export function htmlToText(html: string): string {
  const text = html
    .replace(/<(script|style|noscript|template|svg|iframe)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '\n- ')
    // Each list item starts its own line above, so a closing </li> adds nothing.
    .replace(/<\/(p|div|ul|ol|h[1-6]|tr|section|article|main|aside|nav|header|footer|blockquote|table|dl|dt|dd|pre|figure)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  return tidy(decodeEntities(text));
}

/** One space between words, no blank lines at the ends, at most one empty line in a row. */
function tidy(text: string): string {
  return text
    .replace(/\r/g, '')
    .replace(/[ \t\f\v ]+/g, ' ')
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^- *$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** A short field: tags and entities removed, one line, cut to the field's limit. */
function field(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = htmlToText(decodeEntities(value)).replace(/\s+/g, ' ').trim();
  if (!text) return null;
  return text.length > FIELD_MAX ? text.slice(0, FIELD_MAX).trimEnd() : text;
}

export function clipDescription(text: string): string {
  return text.length > DESCRIPTION_MAX ? text.slice(0, DESCRIPTION_MAX).trimEnd() : text;
}

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

/** "PK" becomes "Pakistan"; a full name stays as it is. */
function countryName(value: unknown): string | null {
  const name = typeof value === 'object' && value !== null ? (value as { name?: unknown }).name : value;
  if (typeof name !== 'string' || !name.trim()) return null;
  const trimmed = name.trim();
  if (/^[A-Z]{2}$/i.test(trimmed)) {
    try {
      return regionNames.of(trimmed.toUpperCase()) ?? trimmed;
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]);

/** One place from a JobPosting's jobLocation: "Lahore, Pakistan". */
function placeName(place: unknown): string | null {
  if (typeof place === 'string') return field(place);
  if (typeof place !== 'object' || place === null) return null;
  const address = (place as { address?: unknown }).address;
  if (typeof address === 'string') return field(address);
  if (typeof address !== 'object' || address === null) return field((place as { name?: unknown }).name);
  const a = address as Record<string, unknown>;
  const city = field(a.addressLocality) ?? field(a.addressRegion);
  const country = countryName(a.addressCountry);
  const parts = [city, country].filter((part, i, all): part is string => Boolean(part) && all.indexOf(part) === i);
  return parts.length ? parts.join(', ') : null;
}

function locationOf(posting: Record<string, unknown>): string | null {
  const places = [...new Set(asList(posting.jobLocation).map(placeName).filter((p): p is string => Boolean(p)))];
  const remote = asList(posting.jobLocationType).some((t) => typeof t === 'string' && /telecommute|remote/i.test(t));
  const where = places.slice(0, 2).join(' or ') + (places.length > 2 ? ` and ${places.length - 2} more` : '');
  const text = remote ? (where ? `Remote or ${where}` : 'Remote') : where;
  return text ? (field(text) ?? null) : null;
}

function companyOf(posting: Record<string, unknown>): string | null {
  for (const organisation of asList(posting.hiringOrganization)) {
    const name = typeof organisation === 'string' ? organisation : (organisation as { name?: unknown } | null)?.name;
    const value = field(name);
    if (value) return value;
  }
  return null;
}

function isJobPosting(value: Record<string, unknown>): boolean {
  return asList(value['@type']).some((type) => typeof type === 'string' && /(^|[/:])JobPosting$/.test(type));
}

/** Finds the first JobPosting object anywhere inside parsed JSON-LD (lists, @graph, nested objects). */
function findPosting(value: unknown, depth = 0): Record<string, unknown> | null {
  if (depth > 8 || value === null || typeof value !== 'object') return null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findPosting(item, depth + 1);
      if (found) return found;
    }
    return null;
  }
  const object = value as Record<string, unknown>;
  if (isJobPosting(object)) return object;
  for (const child of Object.values(object)) {
    const found = findPosting(child, depth + 1);
    if (found) return found;
  }
  return null;
}

const JSON_LD = /<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi;

/** The job data the page publishes for search engines, or null when it has none. */
export function findJobPosting(html: string): PostingFields | null {
  for (const match of html.matchAll(JSON_LD)) {
    const raw = match[1]
      .replace(/^\s*<!--/, '')
      .replace(/-->\s*$/, '')
      .replace(/^\s*\/\/<!\[CDATA\[/, '')
      .replace(/\/\/\]\]>\s*$/, '')
      .trim();
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      continue; // Broken JSON-LD is common. Try the next block.
    }
    const posting = findPosting(parsed);
    if (!posting) continue;
    const description = typeof posting.description === 'string' ? htmlToText(decodeEntities(posting.description)) : '';
    return {
      company: companyOf(posting),
      role: field(posting.title),
      location: locationOf(posting),
      description: description ? clipDescription(description) : null,
    };
  }
  return null;
}

/** The page's <title>, for the AI to read alongside the text. */
export function pageTitle(html: string): string | null {
  const match = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return match ? field(match[1]) : null;
}

// Page parts that never hold the job itself.
const CHROME = /<(head|nav|footer|aside|form|button|select)\b[\s\S]*?<\/\1>/gi;

/** The page's readable text, from <main> or <article> when the page has one with enough text. */
export function pageText(html: string): string {
  const withoutChrome = html.replace(/<(script|style|noscript|template|svg|iframe)\b[\s\S]*?<\/\1>/gi, ' ').replace(CHROME, ' ');
  for (const tag of ['main', 'article']) {
    const match = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i').exec(withoutChrome);
    if (match) {
      const text = htmlToText(match[1]);
      if (text.length >= 400) return clipDescription(text);
    }
  }
  const body = /<body\b[^>]*>([\s\S]*)<\/body>/i.exec(withoutChrome);
  return clipDescription(htmlToText(body ? body[1] : withoutChrome));
}
