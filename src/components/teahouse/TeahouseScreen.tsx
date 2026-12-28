'use client';

import type { ReactNode } from 'react';
import HangingSign from '@/components/HangingSign';
import type { SignTitlePart } from '@/lib/signTitle';
import MenuMusic from '@/components/MenuMusic';
import TeahouseButton from './TeahouseButton';
import TeahouseIcon from './icons';
import plaque from './backPlaque.module.css';
import styles from './teahouseScreen.module.css';

export interface TeahouseScreenProps {
  children: ReactNode;
  /** Shows the hanging sign with this title (usually the game name, MandoMino) */
  title?: string;
  /** Small second line on the sign: mode, round, lives… (with `titleParts`: the Chinese line under the title) */
  subtitle?: string;
  /** The title as written pieces in ivory and gold (`SIGN_TITLES`), like MANDOMINO; the sign of My Vocabulary */
  titleParts?: readonly SignTitlePart[];
  /** dusk = the painted teahouse (default); wood = plain polished wood, for dense pages */
  scene?: 'dusk' | 'wood';
  /** Round back button. Give `backHref` for a link or `onBack` for an action. */
  backHref?: string;
  onBack?: () => void;
  backLabel?: string;
  /** The way back as the wooden plaque of the menu (“‹ Main menu”) with this text, instead of the round button (My Vocabulary) */
  backText?: string;
  /** Round music button on the right (default true) */
  music?: boolean;
  /** Use a wider content column on tablets and desktops */
  wide?: boolean;
  /** The content fills the screen and does not scroll as a page: it lays itself out and scrolls inside (the vocabulary scroll) */
  fill?: boolean;
  /** Opt-in: a smaller hanging sign (and chains) when a touch screen is held sideways, to leave the height to the content. Phones and upright screens are not affected. */
  compactSign?: boolean;
  className?: string;
}

/**
 * The shell every screen sits in: the teahouse scene filling the visible area (keyboard aware through
 * --app-height from ViewportHeight, safe areas respected), an optional hanging sign, round back and
 * music buttons, and a centred, scrolling content column. Content scrolls inside the shell, never the page; the sign and the buttons are its first part,
 * so on a low screen the whole height can be scrolled and the sign leaves with the content. A `fill` screen keeps them at the top and scrolls only its own list.
 */
export default function TeahouseScreen({ children, title, subtitle, titleParts, scene = 'dusk', backHref, onBack, backLabel = 'Back', backText, music = true, wide = false, fill = false, compactSign = false, className }: TeahouseScreenProps) {
  const back = backHref ? { href: backHref } : onBack ? { onClick: onBack } : null;
  return (
    <div className={[styles.screen, styles[scene], title ? styles.withSign : '', wide ? styles.wide : '', fill ? styles.fill : '', compactSign ? styles.compactSign : '', back && backText ? styles.withPlaque : '', className ?? ''].filter(Boolean).join(' ')} data-teahouse-screen>
      <div className={styles.content}>
        {/* The sign with its chains and the round buttons are the top of the content: they scroll away with it (a screen that fills the height keeps them in place) */}
        <div className={styles.chrome}>
          {title && <HangingSign className={styles.sign} title={title} subtitle={subtitle} titleParts={titleParts} />}
          {back && (
            <span className={backText ? `${styles.back} ${plaque.fade} ${plaque.arriving}` : styles.back}>
              {backText
                ? <TeahouseButton variant="secondary" size="sm" className={plaque.backPlaque} {...back}><TeahouseIcon name="back" size={20} />{backText}</TeahouseButton>
                : <TeahouseButton variant="icon" aria-label={backLabel} {...back}><TeahouseIcon name="back" /></TeahouseButton>}
            </span>
          )}
          {music && <span className={styles.music}><MenuMusic /></span>}
        </div>
        <div className={styles.inner}>{children}</div>
      </div>
    </div>
  );
}
