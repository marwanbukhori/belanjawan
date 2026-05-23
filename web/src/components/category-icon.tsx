import {
  ShoppingCart,
  UtensilsCrossed,
  Car,
  Fuel,
  Zap,
  Home,
  Stethoscope,
  BookOpen,
  Shield,
  Ticket,
  Gift,
  HandCoins,
  Receipt,
  Briefcase,
  PiggyBank,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type Tone = 'emerald' | 'amber' | 'sky' | 'violet' | 'rose' | 'slate' | 'bronze' | 'red' | 'indigo' | 'orange' | 'pink';

type Registry = Record<string, { icon: LucideIcon; tone: Tone }>;

/**
 * Canonical category icon registry. The string is what we store in
 * `categories.icon` going forward (PascalCase lucide name). Legacy
 * emoji values are mapped to the appropriate icon by `resolveIcon`.
 */
const registry: Registry = {
  ShoppingCart:    { icon: ShoppingCart,    tone: 'emerald' },
  UtensilsCrossed: { icon: UtensilsCrossed, tone: 'orange' },
  Car:             { icon: Car,             tone: 'sky' },
  Fuel:            { icon: Fuel,            tone: 'amber' },
  Zap:             { icon: Zap,             tone: 'amber' },
  Home:            { icon: Home,            tone: 'violet' },
  Stethoscope:     { icon: Stethoscope,     tone: 'red' },
  BookOpen:        { icon: BookOpen,        tone: 'indigo' },
  Shield:          { icon: Shield,          tone: 'slate' },
  Ticket:          { icon: Ticket,          tone: 'pink' },
  Gift:            { icon: Gift,            tone: 'rose' },
  HandCoins:       { icon: HandCoins,       tone: 'emerald' },
  Receipt:         { icon: Receipt,         tone: 'slate' },
  Briefcase:       { icon: Briefcase,       tone: 'bronze' },
  PiggyBank:       { icon: PiggyBank,       tone: 'emerald' },
  Sparkles:        { icon: Sparkles,        tone: 'bronze' },
};

/** Legacy emoji → registry key mapping for any category rows still
 *  holding emoji strings (e.g. seeded before the icon system change). */
const emojiToName: Record<string, string> = {
  '🛒': 'ShoppingCart',
  '🍽️': 'UtensilsCrossed',
  '🚗': 'Car',
  '⛽': 'Fuel',
  '💡': 'Zap',
  '🏠': 'Home',
  '💊': 'Stethoscope',
  '📚': 'BookOpen',
  '🛡️': 'Shield',
  '🎟️': 'Ticket',
  '🎁': 'Gift',
  '🕌': 'HandCoins',
  '🧾': 'Receipt',
  '💼': 'Briefcase',
  '💰': 'PiggyBank',
};

function resolveIcon(name: string | null | undefined): { icon: LucideIcon; tone: Tone } {
  if (!name) return { icon: Receipt, tone: 'slate' };
  if (name in registry) return registry[name];
  if (name in emojiToName) return registry[emojiToName[name]];
  return { icon: Receipt, tone: 'slate' };
}

const toneClasses: Record<Tone, string> = {
  emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  amber:   'bg-amber-100   text-amber-700   dark:bg-amber-500/15   dark:text-amber-300',
  sky:     'bg-sky-100     text-sky-700     dark:bg-sky-500/15     dark:text-sky-300',
  violet:  'bg-violet-100  text-violet-700  dark:bg-violet-500/15  dark:text-violet-300',
  rose:    'bg-rose-100    text-rose-700    dark:bg-rose-500/15    dark:text-rose-300',
  slate:   'bg-slate-100   text-slate-700   dark:bg-slate-500/15   dark:text-slate-300',
  bronze:  'bg-[color:var(--bronze-100)] text-[color:var(--bronze-700)] dark:bg-[color:var(--bronze-500)]/15 dark:text-[color:var(--bronze-300)]',
  red:     'bg-red-100     text-red-700     dark:bg-red-500/15     dark:text-red-300',
  indigo:  'bg-indigo-100  text-indigo-700  dark:bg-indigo-500/15  dark:text-indigo-300',
  orange:  'bg-orange-100  text-orange-700  dark:bg-orange-500/15  dark:text-orange-300',
  pink:    'bg-pink-100    text-pink-700    dark:bg-pink-500/15    dark:text-pink-300',
};

type Size = 'sm' | 'md' | 'lg';

const sizeClasses: Record<Size, { wrap: string; icon: string }> = {
  sm: { wrap: 'size-7',  icon: 'size-3.5' },
  md: { wrap: 'size-9',  icon: 'size-[18px]' },
  lg: { wrap: 'size-11', icon: 'size-5' },
};

/**
 * Renders a category's icon in a colored tinted tile.
 * `name` is the lucide icon name (e.g., "ShoppingCart") OR a legacy emoji.
 */
export function CategoryIcon({
  name,
  size = 'md',
  className,
}: {
  name: string | null | undefined;
  size?: Size;
  className?: string;
}) {
  const { icon: Icon, tone } = resolveIcon(name);
  const sz = sizeClasses[size];
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-xl shrink-0',
        sz.wrap,
        toneClasses[tone],
        className,
      )}
    >
      <Icon className={sz.icon} strokeWidth={2} />
    </span>
  );
}
