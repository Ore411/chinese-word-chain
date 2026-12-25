import type { CSSProperties } from 'react';
import { signTitleEm, type SignTitlePart } from '@/lib/signTitle';
import styles from './signTitle.module.css';

/**
 * The title of a wooden sign: serif capitals in two colours, ivory and gold, as pieces next to each other (a piece may carry a word space before it).
 * One typography for every sign (the one of MANDOMINO); the sign that uses it says how large it may be and how much room the writing has (see signTitle.module.css),
 * and the size is the larger of what fits: MY VOCABULARY on a compact sign is smaller than MANDOMINO on a menu sign, never wider than the board's frame.
 * The name for screen readers is `title`; the pieces are hidden from them.
 */
export default function SignTitle({ title, parts, className }: { title: string; parts: readonly SignTitlePart[]; className?: string }) {
  return (
    <h1 className={[styles.title, className ?? ''].filter(Boolean).join(' ')} aria-label={title} style={{ '--sign-title-em': signTitleEm(parts) } as CSSProperties}>
      {parts.map((part, i) => (
        <span key={i} className={[part.tone === 'gold' ? styles.gold : styles.ivory, part.spaceBefore ? styles.space : ''].filter(Boolean).join(' ')} aria-hidden="true">{part.text}</span>
      ))}
    </h1>
  );
}
