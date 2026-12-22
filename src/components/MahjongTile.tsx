import type { CSSProperties } from 'react';
import styles from './mahjongTile.module.css';

/**
 * One Chinese character on a Mahjong tile. The size comes from the CSS variable --w
 * (set it on the tile or a parent); `index` staggers the slide-in of tiles that arrive together.
 */
export default function MahjongTile({ char, last = false, small = false, index = 0 }: { char: string; last?: boolean; small?: boolean; index?: number }) {
  return (
    <div className={`${styles.tile} ${last ? styles.last : ''} ${small ? styles.small : ''}`} style={{ '--i': index } as CSSProperties} lang="zh-CN">
      <span className={styles.face}>{char}</span>
    </div>
  );
}
