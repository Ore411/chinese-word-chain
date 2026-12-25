import Image from 'next/image';
import styles from './teahouseMenuSign.module.css';

export interface TeahouseMenuSignProps {
  /** The first line, large: the name of the game, or the name of the menu (Play Online, Training) */
  title: string;
  /** The second line in Chinese, gold: 蛮多接龙, 在线对战, 练习模式 */
  chinese: string;
  /** The round logo that sits in the middle of the chains and overlaps the top edge of the board */
  logo: string;
  /** The title in coloured pieces without spaces between them (the main menu: MAN DO MI NO in ivory and gold). The name for screen readers stays `title`. */
  parts?: readonly { text: string; tone: 'ivory' | 'gold' }[];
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
        {parts
          ? <h1 className={`${styles.title} ${styles.brand}`} aria-label={title}>{parts.map((part, i) => <span key={i} className={part.tone === 'gold' ? styles.gold : styles.ivory} aria-hidden="true">{part.text}</span>)}</h1>
          : <h1 className={styles.title}>{title}</h1>}
        <p className={styles.chinese} lang="zh-Hans">{chinese}</p>
      </div>
    </div>
  );
}
