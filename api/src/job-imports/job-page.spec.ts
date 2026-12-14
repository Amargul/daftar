import { decodeEntities, findJobPosting, htmlToText, pageText, pageTitle } from './job-page.js';

const jsonLd = (value: unknown) => `<script type="application/ld+json">${JSON.stringify(value)}</script>`;

const GREENHOUSE_STYLE = `<!doctype html><html><head><title>Senior React Developer - Northwind Labs</title>
${jsonLd({
  '@context': 'https://schema.org',
  '@type': 'JobPosting',
  title: 'Senior React Developer',
  hiringOrganization: { '@type': 'Organization', name: 'Northwind Labs' },
  jobLocation: [{ '@type': 'Place', address: { addressLocality: 'Lahore', addressCountry: 'PK' } }],
  description: '&lt;p&gt;We build checkout tools &amp;amp; apps.&lt;/p&gt;&lt;ul&gt;&lt;li&gt;React&lt;/li&gt;&lt;li&gt;Node.js&lt;/li&gt;&lt;/ul&gt;',
})}</head><body><main>Apply</main></body></html>`;

describe('findJobPosting', () => {
  it('reads the company, role, location and description from JSON-LD', () => {
    expect(findJobPosting(GREENHOUSE_STYLE)).toEqual({
      company: 'Northwind Labs',
      role: 'Senior React Developer',
      location: 'Lahore, Pakistan',
      description: 'We build checkout tools & apps.\n\n- React\n- Node.js',
    });
  });

  it('finds a posting inside @graph, with @type as a list, and skips broken blocks', () => {
    const html = `<script type="application/ld+json">{ broken json </script>${jsonLd({
      '@graph': [
        { '@type': 'WebSite', name: 'Jobs board' },
        { '@type': ['JobPosting'], title: 'Backend Engineer', hiringOrganization: 'Bluecrest', jobLocationType: 'TELECOMMUTE' },
      ],
    })}`;
    expect(findJobPosting(html)).toMatchObject({ company: 'Bluecrest', role: 'Backend Engineer', location: 'Remote', description: null });
  });

  it('says "Remote or" a place when the job is both, and counts extra places', () => {
    const html = jsonLd({
      '@type': 'JobPosting',
      title: 'Engineer',
      jobLocationType: 'TELECOMMUTE',
      jobLocation: [
        { address: { addressLocality: 'Karachi', addressCountry: { name: 'Pakistan' } } },
        { address: { addressRegion: 'Punjab', addressCountry: 'Pakistan' } },
        { address: 'Dubai, UAE' },
      ],
    });
    expect(findJobPosting(html)?.location).toBe('Remote or Karachi, Pakistan or Punjab, Pakistan and 1 more');
  });

  it('returns null when the page has no job data, and cuts long fields to 120 characters', () => {
    expect(findJobPosting('<html><body>No data</body></html>')).toBeNull();
    expect(findJobPosting(jsonLd({ '@type': 'Organization', name: 'X' }))).toBeNull();
    const long = findJobPosting(jsonLd({ '@type': 'JobPosting', title: 'A'.repeat(300) }));
    expect(long?.role).toHaveLength(120);
    expect(long?.company).toBeNull();
  });
});

describe('page text', () => {
  it('decodes entities and turns HTML into lines', () => {
    expect(decodeEntities('Tom &amp; Jerry&#39;s &#x2019;x&#x2019; &nbsp;&unknown;')).toBe("Tom & Jerry's ’x’  &unknown;");
    expect(htmlToText('<p>One<br>Two</p><script>alert(1)</script><ul><li>A</li><li>B</li></ul>')).toBe('One\nTwo\n\n- A\n- B');
  });

  it('prefers <main> with enough text and drops navigation and footers', () => {
    const job = 'Requirements: React, TypeScript and Node.js. '.repeat(12);
    const html = `<html><head><title> Job &amp; more </title></head><body><nav>Home Jobs About</nav><main><h1>Engineer</h1><p>${job}</p></main><footer>Copyright</footer></body></html>`;
    const text = pageText(html);
    expect(text.startsWith('Engineer\n')).toBe(true);
    expect(text).not.toContain('Home Jobs');
    expect(text).not.toContain('Copyright');
    expect(pageTitle(html)).toBe('Job & more');
  });

  it('falls back to the body when <main> is short', () => {
    const html = '<body><main>Apply</main><div>The full job post text is here.</div><footer>x</footer></body>';
    expect(pageText(html)).toBe('Apply\nThe full job post text is here.');
  });
});
