import { motion, type HTMLMotionProps } from 'framer-motion';
import type { ReactNode } from 'react';
import { sound } from '../audio/sound';

type Variant = 'gold' | 'glass' | 'danger';
interface Props extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: Variant;
  children: ReactNode;
  silent?: boolean;
}

export function Button({ variant = 'glass', className = '', children, onClick, silent, ...rest }: Props) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      whileHover={{ scale: rest.disabled ? 1 : 1.02 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      className={`btn-${variant} rounded-2xl px-5 py-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${className}`}
      onClick={(e) => {
        if (!silent) sound.click();
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

export function IconButton({ label, children, className = '', onClick, ...rest }: Omit<HTMLMotionProps<'button'>, 'children'> & { label: string; children: ReactNode }) {
  return (
    <motion.button
      aria-label={label}
      title={label}
      whileTap={{ scale: 0.9 }}
      className={`btn-glass grid h-10 w-10 shrink-0 place-items-center rounded-full ${className}`}
      onClick={(e) => {
        sound.click();
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
