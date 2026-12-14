import { redactContactDetails } from './redact.js';

describe('redactContactDetails', () => {
  it('replaces email addresses', () => {
    expect(
      redactContactDetails('Write to sana.k@techsurge.example.com today'),
    ).toBe('Write to [email] today');
  });

  it('replaces phone numbers in common local and international forms', () => {
    expect(redactContactDetails('Call +92 300 1234567 or 0300-1234567.')).toBe(
      'Call [phone] or [phone].',
    );
    expect(redactContactDetails('Office (042) 3577 1234')).toBe(
      'Office [phone]',
    );
    expect(redactContactDetails('US +1 (312) 847-1928')).toBe('US [phone]');
    expect(redactContactDetails('Desk 312-847-1928')).toBe('Desk [phone]');
  });

  it('keeps salaries, ranges, dates and years', () => {
    const text =
      'Budget is 150000-200000 or PKR 250,000. Start 2026-12-14. Need 5 years.';
    expect(redactContactDetails(text)).toBe(text);
  });

  it('keeps short numbers that start with zero', () => {
    expect(redactContactDetails('Round 02 is on 05 Jan')).toBe(
      'Round 02 is on 05 Jan',
    );
  });
});
