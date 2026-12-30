'use client';

import { TeahouseScreen, TeahouseDialog, TeahouseButton } from '@/components/teahouse';
import { MAX_PLAYERS } from '@/lib/lobby';
import { GAME_NAME } from '@/lib/brand';

/** A room is full or unavailable. Only a temporary problem offers a retry. */
export default function RoomFull({ onBack, message, onRetry }: { onBack: () => void; message?: string; onRetry?: () => void }) {
  return (
    <TeahouseScreen title={GAME_NAME} subtitle={message ? "Join Room" : "Table full"} onBack={onBack} backLabel="Back to the menu" music={false}>
      <TeahouseDialog
        open
        dismissible={false}
        onClose={onBack}
        title={message ? "Join Room" : "This room is full."}
        description={message ?? `All ${MAX_PLAYERS} seats are taken. Ask your friend for another table, or create your own.`}
        actions={onRetry ? (
          <>
            <TeahouseButton data-autofocus fullWidth onClick={onRetry}>Try again</TeahouseButton>
            <TeahouseButton fullWidth variant="secondary" onClick={onBack}>Back to the menu</TeahouseButton>
          </>
        ) : <TeahouseButton data-autofocus fullWidth onClick={onBack}>Back to the menu</TeahouseButton>}
      />
    </TeahouseScreen>
  );
}
