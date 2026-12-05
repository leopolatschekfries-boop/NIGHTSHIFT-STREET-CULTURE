import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from './Button';

interface Props {
  open: boolean;
  onClose?: () => void;
  title?: ReactNode;
  children: ReactNode;
  wide?: boolean;
  /** Prevents closing by tapping outside. */
  modal?: boolean;
}

export function Modal({ open, onClose, title, children, wide, modal }: Props) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => !modal && onClose?.()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            className={`glass-solid pb-safe relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl sm:rounded-3xl ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'}`}
            initial={{ y: 60, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
          >
            {(title || onClose) && (
              <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
                <h2 className="font-display gold-text text-xl font-bold tracking-wide">{title}</h2>
                {onClose && (
                  <button aria-label="Schließen" className="btn-glass grid h-9 w-9 place-items-center rounded-full" onClick={onClose}>
                    <X size={18} />
                  </button>
                )}
              </div>
            )}
            <div className="scroll-y no-scrollbar px-5 pb-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel = 'Bestätigen',
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  text: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} modal>
      <div className="text-sm leading-relaxed text-white/75">{text}</div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <Button onClick={onCancel}>Abbrechen</Button>
        <Button variant={danger ? 'danger' : 'gold'} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
