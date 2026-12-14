import http from 'node:http';
import type { AddressInfo } from 'node:net';
import zlib from 'node:zlib';
import { checkUrl, isPublicAddress, PageFetchError, safeFetchPage, type SafeFetchOptions } from './safe-fetch.js';

describe('isPublicAddress', () => {
  it.each([
    ['8.8.8.8', true],
    ['172.32.0.1', true],
    ['2606:4700:4700::1111', true],
    ['::ffff:8.8.8.8', true],
    ['127.0.0.1', false],
    ['10.1.2.3', false],
    ['172.16.5.4', false],
    ['192.168.1.1', false],
    ['169.254.169.254', false], // cloud metadata
    ['100.64.0.1', false],
    ['0.0.0.0', false],
    ['::1', false],
    ['::ffff:127.0.0.1', false],
    ['fe80::1', false],
    ['fd00::1', false],
    ['not-an-ip', false],
  ])('%s is public: %s', (address, expected) => {
    expect(isPublicAddress(address)).toBe(expected);
  });
});

describe('checkUrl', () => {
  const code = (value: string) => {
    try {
      checkUrl(value);
      return 'ok';
    } catch (error) {
      return (error as PageFetchError).code;
    }
  };

  it('accepts http and https on the usual ports only', () => {
    expect(code('https://jobs.example.com/123')).toBe('ok');
    expect(code('http://jobs.example.com:443/x')).toBe('ok');
    expect(code('ftp://jobs.example.com/')).toBe('bad_url');
    expect(code('https://user:pass@jobs.example.com/')).toBe('bad_url');
    expect(code('https://jobs.example.com:8080/')).toBe('bad_url');
    expect(code('not a url')).toBe('bad_url');
  });
});

describe('safeFetchPage', () => {
  let server: http.Server;
  let base: string;
  // The local test server is on 127.0.0.1, which the app never allows. These options allow it.
  const local: SafeFetchOptions = { allowAddress: (ip) => ip === '127.0.0.1', allowAnyPort: true, timeoutMs: 2000 };
  const failure = async (promise: Promise<unknown>) => {
    try {
      await promise;
      return 'no error';
    } catch (error) {
      return error instanceof PageFetchError ? error.code : String(error);
    }
  };

  beforeAll(async () => {
    server = http.createServer((req, res) => {
      const path = req.url ?? '/';
      if (path === '/job') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-encoding': 'gzip' });
        res.end(zlib.gzipSync('<html><title>Job</title><body>Hello é</body></html>'));
      } else if (path === '/moved') {
        res.writeHead(301, { location: '/job' });
        res.end();
      } else if (path === '/to-private') {
        res.writeHead(302, { location: `http://127.0.0.2:${(server.address() as AddressInfo).port}/job` });
        res.end();
      } else if (path === '/loop') {
        res.writeHead(302, { location: '/loop' });
        res.end();
      } else if (path === '/forbidden') {
        res.writeHead(403);
        res.end();
      } else if (path === '/pdf') {
        res.writeHead(200, { 'content-type': 'application/pdf' });
        res.end('%PDF');
      } else if (path === '/big') {
        res.writeHead(200, { 'content-type': 'text/html' });
        res.end('x'.repeat(5000));
      } else if (path === '/slow') {
        // Never answers: the request must time out.
      } else {
        res.writeHead(404);
        res.end();
      }
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });

  it('reads a gzipped page and follows a redirect', async () => {
    const page = await safeFetchPage(`${base}/moved`, local);
    expect(page.html).toContain('Hello é');
    expect(page.finalUrl).toBe(`${base}/job`);
  });

  it('refuses this machine and private networks, also after a redirect', async () => {
    expect(await failure(safeFetchPage(`${base}/job`, { allowAnyPort: true }))).toBe('private_address');
    expect(await failure(safeFetchPage(`http://localhost:${new URL(base).port}/job`, { allowAnyPort: true }))).toBe('private_address');
    expect(await failure(safeFetchPage(`${base}/to-private`, local))).toBe('private_address');
  });

  it('names each kind of failure', async () => {
    expect(await failure(safeFetchPage(`${base}/missing`, local))).toBe('not_found');
    expect(await failure(safeFetchPage(`${base}/forbidden`, local))).toBe('refused');
    expect(await failure(safeFetchPage(`${base}/pdf`, local))).toBe('not_html');
    expect(await failure(safeFetchPage(`${base}/big`, { ...local, maxBytes: 1000 }))).toBe('too_large');
    expect(await failure(safeFetchPage(`${base}/loop`, local))).toBe('unreachable');
    expect(await failure(safeFetchPage(`${base}/slow`, { ...local, timeoutMs: 300 }))).toBe('timeout');
  });
});
