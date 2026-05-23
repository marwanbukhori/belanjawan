import { cn } from '@/lib/utils';

export function WizardProgress({ step, total }: { step: number; total: number }) {
  const pct = (step / total) * 100;
  return (
    <div className="space-y-2 mb-6">
      <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
        Step {step} of {total}
      </p>
      <div className="h-1 w-32 rounded-full bg-foreground/[0.06] overflow-hidden">
        <div
          className="h-full bg-[color:var(--bronze-500)] transition-all duration-500 ease-[var(--ease-apple)]"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
