import { Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';

type Size = 'sm' | 'md' | 'lg';

const sizes: Record<Size, { wrap: string; icon: string; text: string }> = {
  sm: { wrap: 'gap-2',   icon: 'size-5  p-1',   text: 'text-base font-semibold' },
  md: { wrap: 'gap-2.5', icon: 'size-7  p-1.5', text: 'text-lg  font-semibold' },
  lg: { wrap: 'gap-3',   icon: 'size-9  p-2',   text: 'text-xl  font-semibold' },
};

export function Logo({
  size = 'md',
  className,
  withWordmark = true,
}: {
  size?: Size;
  className?: string;
  withWordmark?: boolean;
}) {
  const s = sizes[size];
  return (
    <div className={cn('inline-flex items-center', s.wrap, className)}>
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground',
          s.icon,
        )}
        aria-hidden
      >
        <Wallet className="size-full" strokeWidth={2.25} />
      </span>
      {withWordmark && <span className={cn('tracking-tight', s.text)}>Belanjawan</span>}
    </div>
  );
}
