// Cleans the model's draft before it reaches the person. The prompt already asks for all of this;
// the code makes sure of it, because a model does not always follow every rule.

const MAX_SUBJECT = 90;

// A sign-off line on its own: "Best regards,", "Regards", "Thanks,", "Sincerely" and similar.
const SIGN_OFF =
  /^(?:(?:best|kind|warm|warmest)(?: regards)?|regards|many thanks|thanks|thank you|sincerely|cheers|yours (?:sincerely|truly|faithfully)),?$/i;
// A leftover name blank such as "[Your name]".
const NAME_BLANK = /^\[your (?:full )?name\]$/i;

function cutAtWord(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd();
}

/** Spaced dashes become commas; any other long dash becomes a hyphen ("Mon–Fri" to "Mon-Fri"). */
function plainDashes(text: string): string {
  return text.replace(/[ \t]+[—–][ \t]+/g, ', ').replace(/[—–]/g, '-');
}

export function tidySubject(subject: string): string {
  const oneLine = plainDashes(subject)
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^subject:\s*/i, '');
  return cutAtWord(oneLine, MAX_SUBJECT);
}

// "Hi Sana, Thanks for..." on one line: the greeting gets its own line, as in any real email.
const GREETING_ON_SAME_LINE =
  /^((?:hi|hello|dear|good (?:morning|afternoon|evening))\b[^,\n]{0,40},)[ \t]+(\S)/i;

export function tidyBody(body: string): string {
  const normalised = plainDashes(body.replace(/\r\n?/g, '\n'))
    .trimStart()
    .replace(
      GREETING_ON_SAME_LINE,
      (_match, greeting: string, first: string) =>
        `${greeting}\n\n${first.toUpperCase()}`,
    );
  const lines = normalised.split('\n');

  // Drop a sign-off block the app will add itself: from the last sign-off line within the final
  // three non-empty lines, to the end.
  const nonEmpty = lines
    .map((line, index) => ({ line: line.trim(), index }))
    .filter(({ line }) => line !== '');
  const tail = nonEmpty.slice(-3);
  const signOff = tail.find(
    ({ line }) => SIGN_OFF.test(line) || NAME_BLANK.test(line),
  );
  const kept = signOff ? lines.slice(0, signOff.index) : lines;

  return kept
    .join('\n')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
