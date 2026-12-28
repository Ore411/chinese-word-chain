'use client';

import KeyboardTip from './KeyboardTip';
import { useState, useSyncExternalStore } from 'react';
import { TeahouseDialog, TeahouseButton, TeahouseCheckbox } from '@/components/teahouse';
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
export function PinyinInstructions({ showDevice = true, className }: { showDevice?: boolean; className?: string }) {
  const platform = useSyncExternalStore(noopSubscribe, detectPlatform, () => 'other' as Platform);
  const { device, steps } = STEPS[platform];
  return (
    <div className={[styles.steps, className ?? ''].filter(Boolean).join(' ')}>
      {showDevice && <b className={styles.device}>{device}</b>}
      <p>{steps}</p>
    </div>
  );
}

/**
 * Reminder shown when a game is about to begin: Chinese words are typed with a Pinyin keyboard
 * (type “zhong”, pick 中). `onCancel` adds a back button; without it the dialog only confirms.
 * Built on the shared TeahouseDialog.
 */
export default function PinyinNotice({ confirmLabel, onConfirm, onCancel, local }: {
  local?: boolean;
  confirmLabel: string; onConfirm: () => void; onCancel?: () => void;
}) {
  const [dontShow, setDontShow] = useState(false);
  const confirm = () => { hidePinyinNotice(dontShow); onConfirm(); };

  return (
    <TeahouseDialog
      open
      onClose={onCancel ?? (() => undefined)}
      dismissible={onCancel !== undefined}
      title={local ? 'How to enter a word' : 'Turn on your Pinyin keyboard'}
      actions={(
        <>
          <TeahouseButton data-autofocus fullWidth onClick={confirm}>{confirmLabel}</TeahouseButton>
          {onCancel && <TeahouseButton variant="secondary" size="sm" fullWidth onClick={onCancel}>Back</TeahouseButton>}
        </>
      )}
    >
      {local ? <div className={styles.lead}>
        <p>Use your usual keyboard. For example, to enter “country”:</p>
        <p><b>1.</b> Type <b>guojia</b> without tones and press Find.</p>
        <p><b>2.</b> Choose <b>国家</b> (guó jiā) and press Play.</p>
        <p>You can also type Chinese characters directly. The clock keeps running while you choose.</p>
      </div> : <><p className={styles.lead}>
        You type Chinese words with the <b>Pinyin keyboard</b>: type <i>zhong</i> and pick <span lang="zh">中</span>. Switch it on before you start.
      </p>
      <PinyinInstructions /></>}
      <details className={styles.steps}>
        <summary>Type v for ü · examples</summary>
        <KeyboardTip />
      </details>
      <TeahouseCheckbox checked={dontShow} onChange={e => setDontShow(e.target.checked)}>Don’t show this again</TeahouseCheckbox>
    </TeahouseDialog>
  );
}
