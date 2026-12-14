import { tidyBody, tidySubject } from './tidy-draft.js';

describe('tidySubject', () => {
  it('keeps one line, drops a "Subject:" prefix and plain-dashes it', () => {
    expect(tidySubject('Subject: Front End Developer — following up\n')).toBe(
      'Front End Developer, following up',
    );
  });

  it('cuts a long subject at a word', () => {
    const subject = tidySubject(
      'Following up on my application for the Senior Front End Developer role at TechSurge Lahore office',
    );
    expect(subject.length).toBeLessThanOrEqual(90);
    expect(subject.endsWith(' ')).toBe(false);
  });
});

describe('tidyBody', () => {
  it('removes a sign-off and name the app adds itself', () => {
    const body =
      'Hi Sana,\n\nThanks for the update.\n\nCould we speak on Monday?\n\nBest regards,\n[Your name]';
    expect(tidyBody(body)).toBe(
      'Hi Sana,\n\nThanks for the update.\n\nCould we speak on Monday?',
    );
  });

  it('keeps "Thank you" when it is part of the message, not a sign-off', () => {
    const body =
      'Hi Sana,\n\nThank you for your time today. Could you share the next step?';
    expect(tidyBody(body)).toBe(body);
  });

  it('puts a greeting written on the same line as the message on its own line', () => {
    expect(
      tidyBody(
        'Hi Ayesha, I applied for the role on 3 Dec. Is there an update?',
      ),
    ).toBe(
      'Hi Ayesha,\n\nI applied for the role on 3 Dec. Is there an update?',
    );
    expect(tidyBody('Hello, thanks for the call.')).toBe(
      'Hello,\n\nThanks for the call.',
    );
  });

  it('turns long dashes into plain punctuation and tidies blank lines', () => {
    expect(tidyBody('Hello,\r\n\r\n\r\nAvailable Mon–Fri — any time.  ')).toBe(
      'Hello,\n\nAvailable Mon-Fri, any time.',
    );
  });
});
