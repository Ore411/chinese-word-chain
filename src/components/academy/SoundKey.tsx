import styles from './academy.module.css';

/** What the two colours in a syllable mean */
export function SoundKey() {
  return (
    <p className={styles.key}>
      <span className={styles.initial}>initial <span lang="zh-CN">声母</span></span>
      <span className={styles.final}>final <span lang="zh-CN">韵母</span></span>
    </p>
  );
}
