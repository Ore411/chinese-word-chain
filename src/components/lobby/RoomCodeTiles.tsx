import MahjongTile from '@/components/MahjongTile';
import { roomCodeChars } from '@/lib/lobby';
import styles from './roomCodeTiles.module.css';

/** The room code shown as four individual ivory Mahjong tiles. `label` is read out for screen readers. */
export default function RoomCodeTiles({ roomId, caption }: { roomId: string; caption?: string }) {
  const chars = roomCodeChars(roomId);
  return (
    <div role="group" aria-label={`Room code ${chars.join(' ')}`}>
      {caption && <p className={styles.caption}>{caption}</p>}
      <div className={styles.tiles}>
        {chars.map((c, i) => <MahjongTile key={i} char={c} index={i} />)}
      </div>
    </div>
  );
}
