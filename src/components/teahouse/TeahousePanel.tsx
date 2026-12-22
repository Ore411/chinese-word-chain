import type { ElementType, HTMLAttributes, ReactNode } from 'react';
import styles from './teahousePanel.module.css';

export interface TeahousePanelProps extends HTMLAttributes<HTMLElement> {
  /** wood = polished dark wood with a thick gold border; translucent = lighter wood over the scene; parchment = ivory paper for dense reading */
  variant?: 'wood' | 'translucent' | 'parchment';
  /** Gold corner brackets, as on the Mahjong mat */
  ornaments?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  as?: ElementType;
  children?: ReactNode;
}

/** A surface of the teahouse: wood, translucent wood or parchment. Use it instead of grey cards. */
export default function TeahousePanel({ variant = 'wood', ornaments = false, padding = 'md', as: Tag = 'div', className, children, ...rest }: TeahousePanelProps) {
  return (
    <Tag className={[styles.panel, styles[variant], styles[`pad-${padding}`], className ?? ''].filter(Boolean).join(' ')} {...rest}>
      {ornaments && (
        <>
          <span className={`${styles.corner} ${styles.tl}`} aria-hidden="true" />
          <span className={`${styles.corner} ${styles.tr}`} aria-hidden="true" />
          <span className={`${styles.corner} ${styles.bl}`} aria-hidden="true" />
          <span className={`${styles.corner} ${styles.br}`} aria-hidden="true" />
        </>
      )}
      {children}
    </Tag>
  );
}
