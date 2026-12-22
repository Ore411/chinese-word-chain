'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import styles from './pinyinNotice.module.css';

const KEY = 'pinyinNoticeHidden';

export function isPinyinNoticeHidden(): boolean {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}
function hidePinyinNotice(hide: boolean) {
  try { localStorage.setItem(KEY, hide ? '1' : '0'); } catch { /* storage unavailable */ }
}

type Platform = 'ios' | 'android' | 'mac' | 'windows' | 'other';

const noopSubscribe = () => () => {};

/** True when the player chose “Don’t show this again” (and, on the server, to render nothing). */
export function usePinyinNoticeHidden(): boolean {
  return useSyncExternalStore(noopSubscribe, isPinyinNoticeHidden, () => true);
}

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  if (/Macintosh|Mac OS X/.test(ua)) return 'mac';
  if (/Windows/.test(ua)) return 'windows';
  return 'other';
}

const STEPS: Record<Platform, { device: string; steps: string }> = {
  ios: {
    device: 'iPhone / iPad',
    steps: 'Settings → General → Keyboard → Keyboards → Add New Keyboard → Chinese, Simplified → Pinyin – QWERTY. In the game, tap the globe key to switch to it.',
  },
  android: {
    device: 'Android',
    steps: 'Settings → System → Languages & input → On-screen keyboard → Gboard → Languages → Add keyboard → Chinese (Pinyin). In the game, tap the globe key to switch to it.',
  },
  mac: {
    device: 'Mac',
    steps: 'System Settings → Keyboard → Text Input → Input Sources → Edit → + → Chinese, Simplified → Pinyin – Simplified. Switch with Ctrl+Space (or the Caps Lock key).',
  },
  windows: {
    device: 'Windows',
    steps: 'Settings → Time & language → Language & region → Add a language → Chinese (Simplified) → Microsoft Pinyin. Switch with Windows key + Space.',
  },
  other: {
    device: 'Your device',
    steps: 'Add a Chinese (Simplified) Pinyin keyboard or input method in your system settings, then switch to it before you type.',
  },
};

/** Short how-to for turning on a Pinyin keyboard, tailored to the device it is shown on. */
export function PinyinInstructions({ showDevice = true }: { showDevice?: boolean }) {
  const platform = useSyncExternalStore(noopSubscribe, detectPlatform, () => 'other' as Platform);
  const { device, steps } = STEPS[platform];
  return (
    <div className={styles.steps}>
      {showDevice && <b className={styles.device}>{device}</b>}
      <p>{steps}</p>
    </div>
  );
}

/**
 * Reminder shown when a game is about to begin: Chinese words are typed with a Pinyin keyboard
 * (type “zhong”, pick 中). `onCancel` adds a back button; without it the dialog only confirms.
 */
export default function PinyinNotice({ confirmLabel, onConfirm, onCancel }: {
  confirmLabel: string; onConfirm: () => void; onCancel?: () => void;
}) {
  const [dontShow, setDontShow] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => { confirmRef.current?.focus(); }, []);
  useEffect(() => {
    if (!onCancel) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const confirm = () => { hidePinyinNotice(dontShow); onConfirm(); };

  return (
    <div className={styles.overlay} onClick={onCancel}>
      <div className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="pinyin-title" onClick={e => e.stopPropagation()}>
        <h2 id="pinyin-title" className={styles.title}>Turn on your Pinyin keyboard</h2>
        <p className={styles.lead}>
          You type Chinese words with the <b>Pinyin keyboard</b>: type <i>zhong</i> and pick <span lang="zh">中</span>. Switch it on before you start.
        </p>
        <PinyinInstructions />
        <label className={styles.check}>
          <input type="checkbox" checked={dontShow} onChange={e => setDontShow(e.target.checked)} />
          <span>Don’t show this again</span>
        </label>
        <button ref={confirmRef} type="button" className={styles.confirm} onClick={confirm}>{confirmLabel}</button>
        {onCancel && <button type="button" className={styles.cancel} onClick={onCancel}>Back</button>}
      </div>
    </div>
  );
}
