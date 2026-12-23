import type { CSSProperties } from 'react';
import styles from './mahjongTile.module.css';

/**
 * One Chinese character on a Mahjong tile. The size comes from the CSS variable --w
 * (set it on the tile or a parent); `index` staggers the slide-in of tiles that arrive together.
 * `letters` puts Latin letters on the tile (a Pinyin initial or final); a tile with more than one letter grows wider.
 */
export default function MahjongTile({ char, last = false, small = false, index = 0, letters = false }: { char: string; last?: boolean; small?: boolean; index?: number; letters?: boolean }) {
  return (
    <div className={`${styles.tile} ${last ? styles.last : ''} ${small ? styles.small : ''} ${letters ? styles.letters : ''}`} style={{ '--i': index, '--len': [...char].length } as CSSProperties} lang={letters ? 'en' : 'zh-CN'}>
      <span className={styles.face}>{char}</span>
    </div>
  );
}
