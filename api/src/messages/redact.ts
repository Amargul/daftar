// Removes email addresses and phone numbers from text before it is sent to the AI.
// HR messages often end with a signature full of contact details; the draft never needs them,
// and on Gemini's free tier people at Google may read prompts.

const EMAIL =
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;

// A number that starts like a phone number: "+92 300 1234567", "0300-1234567", "(042) 3577 1234".
// It must start with "+", "0" or "(", so a salary range such as "150000-200000" is left alone.
const DIALLED = /(?:\+|\(|\b0)[\d\s().-]{8,}\d/g;

// North American style without a country code: "312-847-1928", "(312) 847-1928".
const NORTH_AMERICAN = /\(?\b\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g;

function digitCount(text: string): number {
  return text.replace(/\D/g, '').length;
}

/** Text with each email address replaced by "[email]" and each phone number by "[phone]". */
export function redactContactDetails(text: string): string {
  return (
    text
      .replace(EMAIL, '[email]')
      // 9 to 15 digits is a phone number; fewer is a date such as "05-01-2026" or a short code.
      .replace(DIALLED, (match) => {
        const digits = digitCount(match);
        return digits >= 9 && digits <= 15 ? '[phone]' : match;
      })
      .replace(NORTH_AMERICAN, '[phone]')
  );
}
