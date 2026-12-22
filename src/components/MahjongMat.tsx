import type { ReactNode } from 'react';
import styles from './mahjongMat.module.css';

/**
 * The playing surface. `art` is an optional painted mat image (gold border with peonies, bamboo, koi…)
 * that is laid over the felt. `wrong` is any value that changes whenever a word is rejected: the mat
 * then flashes a brief cinnabar glow. It is rendered inside a container, so children can size
 * themselves with container query units (cqw, cqh).
 */
export default function MahjongMat({ children, art, wrong, className }: { children: ReactNode; art?: string; wrong?: string | number | null; className?: string }) {
  return (
    <div className={`${styles.mat} ${className ?? ''}`}>
      {art ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.art} src={art} alt="" />
      ) : (
        <>
          <span className={`${styles.corner} ${styles.tl}`} />
          <span className={`${styles.corner} ${styles.tr}`} />
          <span className={`${styles.corner} ${styles.bl}`} />
          <span className={`${styles.corner} ${styles.br}`} />
        </>
      )}
      <div className={styles.content}>{children}</div>
      <div key={String(wrong ?? '')} className={wrong ? styles.wrong : styles.calm} aria-hidden="true" />
    </div>
  );
}
