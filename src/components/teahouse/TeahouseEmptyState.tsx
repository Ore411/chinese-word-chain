import Image from 'next/image';
import type { ReactNode } from 'react';
import styles from './teahouseEmptyState.module.css';

export interface TeahouseEmptyStateProps {
  /** An illustrated Mahjong tile from public/art (for example the turtle for vocabulary) */
  art?: { src: string; width: number; height: number };
  title: string;
  children?: ReactNode;
  /** Usually one TeahouseButton */
  action?: ReactNode;
  className?: string;
}

/** For lists and pages with nothing in them yet: a tile, one short sentence, one next step. */
export default function TeahouseEmptyState({ art, title, children, action, className }: TeahouseEmptyStateProps) {
  return (
    <div className={[styles.empty, className ?? ''].filter(Boolean).join(' ')}>
      {art && <Image src={art.src} alt="" width={art.width} height={art.height} unoptimized className={styles.art} />}
      <h2 className={styles.title}>{title}</h2>
      {children && <p className={styles.text}>{children}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
