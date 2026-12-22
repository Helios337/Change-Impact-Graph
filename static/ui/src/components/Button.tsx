import type { ButtonHTMLAttributes, Ref } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  appearance?: 'default' | 'primary' | 'subtle';
  compact?: boolean;
  ref?: Ref<HTMLButtonElement>;
};

export function Button({ appearance = 'default', compact = false, className, ...rest }: ButtonProps) {
  const classes = ['button', `button-${appearance}`, compact && 'button-compact', className];
  return <button type="button" {...rest} className={classes.filter(Boolean).join(' ')} />;
}
