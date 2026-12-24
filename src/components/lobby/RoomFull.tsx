'use client';

import { TeahouseScreen, TeahouseDialog, TeahouseButton } from '@/components/teahouse';
import { MAX_PLAYERS } from '@/lib/lobby';
import { GAME_NAME } from '@/lib/brand';

/** Shown to a player who tries to join a table that has no free seat. */
export default function RoomFull({ onBack }: { onBack: () => void }) {
  return (
    <TeahouseScreen title={GAME_NAME} subtitle="Table full" onBack={onBack} backLabel="Back to the menu" music={false}>
      <TeahouseDialog
        open
        dismissible={false}
        onClose={onBack}
        title="This table is full"
        description={`All ${MAX_PLAYERS} seats are taken. Ask your friend for another table, or create your own.`}
        actions={<TeahouseButton data-autofocus fullWidth onClick={onBack}>Back to the menu</TeahouseButton>}
      />
    </TeahouseScreen>
  );
}
