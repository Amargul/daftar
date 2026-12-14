// The one question the overview answers, set large in Newsreader. The wording comes from the data (chaseSummary).
// The headline takes the full width so a long company name still breaks into two balanced lines;
// the context sentence sits under it rather than floating in a side column.
export function QuestionHeadline({ headline, context }: { headline: string; context: string }) {
  return (
    <div>
      <h1 className="font-serif text-[48px] leading-[1.04] font-normal tracking-[-0.02em] text-balance text-ink sm:text-[64px] lg:text-[96px] xl:text-[112px]">
        {headline}
      </h1>
      <p className="mt-5 max-w-[52ch] text-[17px] leading-relaxed text-pretty text-muted lg:mt-6">{context}</p>
    </div>
  );
}
