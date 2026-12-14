import type { ButtonHTMLAttributes } from 'react';

// Ledger buttons: square corners, a 44px touch target, and a small press (scale 0.97, 120ms).
// gold     the one main action per screen (gold fill, emerald text)
// outline  secondary actions (emerald hairline)
// text     quiet actions such as Cancel or Close as rejected (underlined text; a negative margin
//          lines the words up with the column edge while keeping a little hit area around them)
// inverse  secondary actions on an emerald block (parchment hairline)
export type ButtonVariant = 'gold' | 'outline' | 'text' | 'inverse';
export type ButtonSize = 'md' | 'sm';

const base =
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 font-sans font-semibold whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100';

const sizes: Record<ButtonSize, string> = {
  md: 'min-h-11 px-6 text-[15px]',
  sm: 'min-h-9 px-4 text-sm',
};

const variants: Record<ButtonVariant, string> = {
  gold: 'border border-accent bg-accent text-anchor hover:border-accent-hover hover:bg-accent-hover',
  outline: 'border border-anchor bg-transparent text-anchor hover:bg-tint',
  text: '-mx-1 px-1! text-anchor underline decoration-rule-strong underline-offset-4 hover:decoration-anchor',
  inverse: 'border border-on-anchor-muted bg-transparent text-on-anchor hover:border-on-anchor',
};

/** The classes of a button, so a <Link> can look like one too. */
export function buttonClasses(variant: ButtonVariant = 'outline', size: ButtonSize = 'md', extra = ''): string {
  return `${base} ${sizes[size]} ${variants[variant]} ${extra}`.trim();
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize };

export function Button({ variant = 'outline', size = 'md', className = '', type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}
