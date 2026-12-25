import Image from 'next/image';
import type { SignTitlePart } from '@/lib/signTitle';
import SignTitle from '@/components/teahouse/SignTitle';
import titleStyles from '@/components/teahouse/signTitle.module.css';
import styles from './hangingSign.module.css';

/**
 * The hanging wooden sign with the game title and a short subtitle (mode, round, lives…).
 * With `titleParts` the title is written like MANDOMINO on the menu sign (the shared typography, ivory and gold pieces) and the subtitle is the Chinese line
 * under it, centred (the sign of My Vocabulary: MY VOCABULARY over 生词本); the size of the writing is the larger of what fits the board's frame.
 */
export default function HangingSign({ title, subtitle, titleParts, className }: { title: string; subtitle?: string; titleParts?: readonly SignTitlePart[]; className?: string }) {
  return (
    <div className={`${styles.sign} ${className ?? ''}`}>
      <Image src="/art/menu-sign.webp" alt="" width={1100} height={564} priority unoptimized className={styles.image} />
      {titleParts ? (
        <div className={`${styles.text} ${styles.partsText}`}>
          <SignTitle title={title} parts={titleParts} />
          {subtitle && <p className={titleStyles.chinese} lang="zh-Hans">{subtitle}</p>}
        </div>
      ) : (
        <div className={styles.text}>
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
      )}
    </div>
  );
}
