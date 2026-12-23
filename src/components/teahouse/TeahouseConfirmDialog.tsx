'use client';

import TeahouseDialog from './TeahouseDialog';
import TeahouseButton from './TeahouseButton';

export interface TeahouseConfirmDialogProps {
  open: boolean;
  title: string;
  /** The question, one or two sentences */
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** danger = cinnabar, for leaving or deleting for good; primary = jade, for a step that is easy to take back */
  confirmTone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * A yes/no question in the teahouse frame (rosewood with a fine gold edge). The confirming button is cinnabar or jade,
 * Cancel is wood and gets the focus first, so Enter never confirms by accident. Escape and a tap outside cancel.
 * Used for "Quit game?" and "Stop practice?".
 */
export default function TeahouseConfirmDialog({ open, title, message, confirmLabel, cancelLabel = 'Cancel', confirmTone = 'danger', onConfirm, onCancel }: TeahouseConfirmDialogProps) {
  return (
    <TeahouseDialog
      open={open}
      onClose={onCancel}
      title={title}
      description={message}
      actions={(
        <>
          <TeahouseButton variant={confirmTone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm}>{confirmLabel}</TeahouseButton>
          <TeahouseButton data-autofocus variant="secondary" onClick={onCancel}>{cancelLabel}</TeahouseButton>
        </>
      )}
    />
  );
}
