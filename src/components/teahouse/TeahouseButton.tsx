import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import Link from 'next/link';
import { preload } from 'react-dom';
import styles from './teahouseButton.module.css';

// The pressed and disabled jade pictures are fetched up front, so pressing a button the first time never flashes
const JADE_STATES = ['/art/teahouse/jade-pressed.webp', '/art/teahouse/jade-disabled.webp'];

export type TeahouseButtonVariant = 'primary' | 'secondary' | 'danger' | 'reward' | 'icon';

interface Common {
  /** primary = deep jade (the main action), secondary = wood, danger = cinnabar, reward = gold, icon = round icon button */
  variant?: TeahouseButtonVariant;
  size?: 'md' | 'sm';
  fullWidth?: boolean;
  children: ReactNode;
}
type AsButton = Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof Common> & { href?: undefined };
type AsLink = Common & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof Common | 'href'> & { href: string };

/**
 * The one button of the game. Pass `href` to render a link with the same look.
 * An icon button needs an `aria-label`. Disabled buttons stay in the layout and lose their gold trim.
 */
export default function TeahouseButton(props: AsButton | AsLink) {
  const { variant = 'primary', size = 'md', fullWidth = false, className, children, ...rest } = props;
  if (variant === 'primary') for (const href of JADE_STATES) preload(href, { as: 'image' });
  const cls = [styles.button, styles[variant], size === 'sm' ? styles.sm : '', fullWidth ? styles.full : '', className ?? ''].filter(Boolean).join(' ');
  if ('href' in rest && rest.href !== undefined) {
    const { href, ...anchor } = rest as AsLink;
    return <Link href={href} className={cls} {...anchor}>{children}</Link>;
  }
  const { type = 'button', ...button } = rest as AsButton;
  return <button type={type} className={cls} {...button}>{children}</button>;
}
