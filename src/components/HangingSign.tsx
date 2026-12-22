import Image from 'next/image';
import styles from './hangingSign.module.css';

/** The hanging wooden sign with the game title and a short subtitle (mode, round, lives…). */
export default function HangingSign({ title, subtitle, className }: { title: string; subtitle?: string; className?: string }) {
  return (
    <div className={`${styles.sign} ${className ?? ''}`}>
      <Image src="/art/menu-sign.webp" alt="" width={1100} height={564} priority unoptimized className={styles.image} />
      <div className={styles.text}>
        <h1 className={styles.title}>{title}</h1>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </div>
    </div>
  );
}
