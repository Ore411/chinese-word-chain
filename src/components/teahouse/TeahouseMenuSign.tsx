import Image from 'next/image';
import type { SignTitlePart } from '@/lib/signTitle';
import SignTitle from './SignTitle';
import titleStyles from './signTitle.module.css';
import styles from './teahouseMenuSign.module.css';

export interface TeahouseMenuSignProps {
  /** The first line, large: the name of the game, or the name of the menu (Play Online, Training) */
  title: string;
  /** The second line in Chinese, gold: 蛮多接龙, 在线对战, 练习模式 */
  chinese: string;
  /** The round logo that sits in the middle of the chains and overlaps the top edge of the board */
  logo: string;
  /** The title in coloured pieces, as `SIGN_TITLES` has them (MAN·DO·MI·NO, PLAY ONLINE, TRAIN·ING). The name for screen readers stays `title`; without pieces the title is written in ivory. */
  parts?: readonly SignTitlePart[];
  className?: string;
}

/**
 * The menu sign: the rosewood board on its gold chains, the round MandoMino logo centred above it, and two lines of
 * gold writing (the title and its Chinese name). The width is the width of the parent; everything inside scales with it.
 * The two lines are plain text props so that a menu change can swap them (step 2 of UI-05 changes them halfway
 * through the turn of the tiles) while the board, the chains and the logo stay where they are.
 */
export default function TeahouseMenuSign({ title, chinese, logo, parts, className }: TeahouseMenuSignProps) {
  return (
    <div className={[styles.sign, className ?? ''].filter(Boolean).join(' ')}>
      <Image src="/art/menu-sign.webp" alt="" width={1100} height={564} priority unoptimized className={styles.board} />
      <Image src={logo} alt="" width={720} height={720} priority unoptimized className={styles.emblem} />
      <div className={styles.text}>
        <SignTitle title={title} parts={parts ?? [{ text: title, tone: 'ivory' }]} />
        <p className={titleStyles.chinese} lang="zh-Hans">{chinese}</p>
      </div>
    </div>
  );
}
