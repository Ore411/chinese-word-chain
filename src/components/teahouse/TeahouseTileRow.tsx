import type { ButtonHTMLAttributes } from 'react';
import MahjongTile from '../MahjongTile';
import styles from './teahouseTileRow.module.css';

export interface TeahouseTileRowProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'title' | 'children'> {
  /** The Chinese character on the tile */
  tile: string;
  title: string;
  text: string;
}

/** One line of a list of places to go: a small Mahjong tile, a title and a short description on parchment. The whole row is the button. */
export default function TeahouseTileRow({ tile, title, text, className, type = 'button', ...rest }: TeahouseTileRowProps) {
  return (
    <button type={type} className={[styles.row, className ?? ''].filter(Boolean).join(' ')} {...rest}>
      <span className={styles.tile} aria-hidden="true"><MahjongTile char={tile} small /></span>
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        <span className={styles.detail}>{text}</span>
      </span>
    </button>
  );
}
