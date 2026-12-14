// Fetches one public web page for the job import, safely.
// The server fetches an address the visitor typed, so it must never be pointed at itself or at
// another machine on a private network (SSRF). Every address is checked when it is resolved, at
// connect time, and again after each redirect. Time and size are capped.
import { lookup as dnsLookup, type LookupAddress } from 'node:dns';
import http, { type IncomingMessage } from 'node:http';
import https from 'node:https';
import { BlockList, isIP, type LookupFunction } from 'node:net';
import type { Readable } from 'node:stream';
import zlib from 'node:zlib';

export type PageFetchErrorCode =
  | 'bad_url' // not http(s), has a password, or an unusual port
  | 'private_address' // points at this machine or a private network
  | 'not_found' // 404 or 410
  | 'refused' // the site blocks apps (401, 403, 429, 451, 999)
  | 'not_html' // a PDF, an image, JSON...
  | 'too_large'
  | 'timeout'
  | 'unreachable'; // no such host, connection failed, too many redirects, other errors

export class PageFetchError extends Error {
  constructor(readonly code: PageFetchErrorCode) {
    super(`Page fetch failed: ${code}`);
    this.name = 'PageFetchError';
  }
}

export type FetchedPage = { html: string; finalUrl: string };

// Addresses that are not on the public internet (RFC 6890 and friends).
const blocked = new BlockList();
for (const [network, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
] as const) {
  blocked.addSubnet(network, prefix, 'ipv4');
}
for (const [network, prefix] of [
  ['::', 128],
  ['::1', 128],
  ['64:ff9b::', 96],
  ['100::', 64],
  ['2001:db8::', 32],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
] as const) {
  blocked.addSubnet(network, prefix, 'ipv6');
}

/** True only for an IP address on the public internet. */
export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return !blocked.check(address, 'ipv4');
  if (family !== 6) return false;
  // An IPv4 address written as IPv6 ("::ffff:127.0.0.1") is checked as the IPv4 address.
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
  if (mapped) return isPublicAddress(mapped[1]);
  return !blocked.check(address, 'ipv6');
}

/** Checks the address itself: http or https, no password, the usual port. */
export function checkUrl(value: string | URL, anyPort = false): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new PageFetchError('bad_url');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new PageFetchError('bad_url');
  if (url.username || url.password) throw new PageFetchError('bad_url');
  if (!anyPort && url.port && url.port !== '80' && url.port !== '443') throw new PageFetchError('bad_url');
  return url;
}

export type SafeFetchOptions = {
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  // Which resolved addresses may be used. Tests allow 127.0.0.1 here; the app never does.
  allowAddress?: (address: string) => boolean;
  // Tests run a local server on a random port; the app only uses ports 80 and 443.
  allowAnyPort?: boolean;
};

const DEFAULTS = { timeoutMs: 15_000, maxBytes: 3_000_000, maxRedirects: 4 };

const HEADERS = {
  'user-agent': 'Mozilla/5.0 (compatible; Daftar job reader)',
  accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
  'accept-language': 'en',
  'accept-encoding': 'gzip, deflate, br',
};

/** Fetches a page and returns its HTML as text. Throws PageFetchError for every failure. */
export async function safeFetchPage(input: string | URL, options: SafeFetchOptions = {}): Promise<FetchedPage> {
  const settings = { ...DEFAULTS, ...options };
  const allow = options.allowAddress ?? isPublicAddress;
  const deadline = Date.now() + settings.timeoutMs;
  const anyPort = options.allowAnyPort ?? false;
  let url = checkUrl(input, anyPort);

  for (let hop = 0; hop <= settings.maxRedirects; hop += 1) {
    const result = await requestOnce(url, deadline, settings.maxBytes, allow);
    if (result.kind === 'page') return { html: result.html, finalUrl: url.toString() };
    url = checkUrl(new URL(result.location, url), anyPort);
  }
  throw new PageFetchError('unreachable'); // too many redirects
}

type Hop = { kind: 'page'; html: string } | { kind: 'redirect'; location: string };

function requestOnce(url: URL, deadline: number, maxBytes: number, allow: (address: string) => boolean): Promise<Hop> {
  // A host written as an IP address is never looked up, so it is checked here.
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (isIP(host) && !allow(host)) return Promise.reject(new PageFetchError('private_address'));

  const lookup: LookupFunction = (hostname, lookupOptions, callback) => {
    dnsLookup(hostname, { all: true, family: lookupOptions.family ?? 0 }, (error, addresses) => {
      if (error) return callback(error, '', 4);
      const list = addresses as LookupAddress[];
      // Every address must be public: a name that also points inside the network is refused.
      if (list.length === 0 || list.some((entry) => !allow(entry.address))) {
        return callback(new PageFetchError('private_address'), '', 4);
      }
      if ((lookupOptions as { all?: boolean }).all) {
        (callback as unknown as (error: null, addresses: LookupAddress[]) => void)(null, list);
      } else {
        callback(null, list[0].address, list[0].family);
      }
    });
  };

  return new Promise<Hop>((resolve, reject) => {
    const remaining = deadline - Date.now();
    if (remaining <= 0) return reject(new PageFetchError('timeout'));
    const client = url.protocol === 'https:' ? https : http;
    let settled = false;
    const finish = (error: PageFetchError | null, hop?: Hop) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) {
        request.destroy();
        reject(error);
      } else resolve(hop as Hop);
    };
    const timer = setTimeout(() => finish(new PageFetchError('timeout')), remaining);

    const request = client.request(url, { method: 'GET', headers: HEADERS, lookup, agent: false }, (response) => {
      const status = response.statusCode ?? 0;
      if (status >= 300 && status < 400 && response.headers.location) {
        response.resume();
        return finish(null, { kind: 'redirect', location: response.headers.location });
      }
      if (status === 404 || status === 410) return finish(new PageFetchError('not_found'));
      if ([401, 403, 429, 451, 999].includes(status)) return finish(new PageFetchError('refused'));
      if (status < 200 || status >= 300) return finish(new PageFetchError('unreachable'));
      const type = String(response.headers['content-type'] ?? '');
      if (type && !/text\/html|application\/xhtml\+xml/i.test(type)) return finish(new PageFetchError('not_html'));
      const declared = Number(response.headers['content-length'] ?? 0);
      if (declared > maxBytes) return finish(new PageFetchError('too_large'));

      readBody(response, maxBytes)
        .then((bytes) => finish(null, { kind: 'page', html: decode(bytes, type) }))
        .catch((error: unknown) => finish(error instanceof PageFetchError ? error : new PageFetchError('unreachable')));
    });
    request.on('error', (error) => finish(error instanceof PageFetchError ? error : new PageFetchError('unreachable')));
    request.end();
  });
}

/** The body, unzipped, stopping as soon as it passes maxBytes. */
function readBody(response: IncomingMessage, maxBytes: number): Promise<Buffer> {
  const encoding = String(response.headers['content-encoding'] ?? '').toLowerCase();
  let stream: Readable = response;
  if (encoding === 'gzip' || encoding === 'x-gzip') stream = response.pipe(zlib.createGunzip());
  else if (encoding === 'deflate') stream = response.pipe(zlib.createInflate());
  else if (encoding === 'br') stream = response.pipe(zlib.createBrotliDecompress());

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    stream.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > maxBytes) {
        response.destroy();
        stream.destroy();
        reject(new PageFetchError('too_large'));
        return;
      }
      chunks.push(chunk);
    });
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', () => reject(new PageFetchError('unreachable')));
  });
}

/** Text in the page's declared character set, UTF-8 when it names none or an unknown one. */
function decode(bytes: Buffer, contentType: string): string {
  const charset = /charset=["']?([\w-]+)/i.exec(contentType)?.[1];
  if (charset) {
    try {
      return new TextDecoder(charset).decode(bytes);
    } catch {
      // Unknown character set name: fall through to UTF-8.
    }
  }
  return new TextDecoder('utf-8').decode(bytes);
}
