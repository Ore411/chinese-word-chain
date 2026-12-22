import type { ReactNode } from 'react';
import Image from 'next/image';
import styles from './teahousePlayerRow.module.css';

export interface TeahousePlayerRowProps {
  /** Seat number, 1-based */
  index: number;
  /** Omit for an empty seat */
  name?: string;
  host?: boolean;
  /** The player looking at the screen: a quiet jade highlight */
  isYou?: boolean;
  /** The player whose turn it is */
  active?: boolean;
  /** Eliminated players are dimmed */
  out?: boolean;
  /** Result lists: the winner gets an antique-gold treatment */
  winner?: boolean;
  /** Result lists: the number disc turns gold, pewter or bronze for first, second and third place */
  place?: 1 | 2 | 3;
  avatarSrc?: string;
  /** Score, hearts or any short value on the right */
  trailing?: ReactNode;
  className?: string;
}

/** A wooden nameplate for one player in a lobby or a result list. Without a `name` it shows an empty seat. */
export default function TeahousePlayerRow({ index, name, host, isYou, active, out, winner, place, avatarSrc, trailing, className }: TeahousePlayerRowProps) {
  const empty = name === undefined;
  return (
    <div className={[styles.row, isYou ? styles.mine : '', active ? styles.active : '', out ? styles.out : '', winner ? styles.winner : '', place ? styles[`place${place}`] : '', empty ? styles.empty : '', className ?? ''].filter(Boolean).join(' ')} aria-current={active ? 'true' : undefined}>
      <span className={styles.number}>{index}</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {avatarSrc && !empty && <img className={styles.avatar} src={avatarSrc} alt="" />}
      <span className={styles.name}>{empty ? 'Empty seat' : name}</span>
      {host && <span className={styles.crown} role="img" aria-label="host"><Image src="/art/teahouse/host-crown.webp" alt="" width={128} height={128} unoptimized aria-hidden="true" /></span>}
      {isYou && <span className={styles.you} role="img" aria-label="you" />}
      {trailing !== undefined && <span className={styles.trailing}>{trailing}</span>}
    </div>
  );
}
