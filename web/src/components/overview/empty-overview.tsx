// The first run, before any application exists. The one gold button on the page lives here,
// so the header shows only the date.
import { ApplicationFormDrawer } from '@/components/applications/application-form-drawer';

export function EmptyOverview() {
  return (
    <section className="w-full">
      <h1 className="font-serif text-[52px] leading-[1.02] font-normal tracking-[-0.02em] text-balance text-ink md:text-[96px]">
        Nothing to chase yet.
      </h1>
      <p className="mt-6 max-w-[46ch] text-[17px] leading-relaxed text-pretty text-muted">
        Add the first application. The list will sort itself by how close each one is to a decision.
      </p>
      <div className="mt-8">
        <ApplicationFormDrawer mode="create" />
      </div>
    </section>
  );
}
