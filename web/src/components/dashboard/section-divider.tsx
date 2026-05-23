/**
 * Luxurious horizontal divider between dashboard sections.
 *
 * Two hairlines on either side of a small bronze diamond ornament —
 * an "emblem" feel inspired by automotive interior trims (BMW Individual,
 * Mercedes Maybach). Visible but quiet — works across light, dark, bronze.
 */
export function SectionDivider() {
  return (
    <div className="flex items-center gap-4 select-none" aria-hidden>
      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[color:var(--bronze-300)]/40 to-[color:var(--bronze-400)]/60 dark:via-[color:var(--bronze-500)]/30 dark:to-[color:var(--bronze-500)]/50" />

      {/* Diamond emblem — rotated square with thin border + tiny inner dot */}
      <span className="relative flex size-3 items-center justify-center">
        <span className="absolute inset-0 rotate-45 border border-[color:var(--bronze-500)]/70 dark:border-[color:var(--bronze-400)]/70" />
        <span className="size-1 rounded-full bg-[color:var(--bronze-500)] dark:bg-[color:var(--bronze-400)]" />
      </span>

      <div className="flex-1 h-px bg-gradient-to-r from-[color:var(--bronze-400)]/60 via-[color:var(--bronze-300)]/40 to-transparent dark:from-[color:var(--bronze-500)]/50 dark:via-[color:var(--bronze-500)]/30" />
    </div>
  );
}
