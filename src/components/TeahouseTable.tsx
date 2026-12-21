'use client';

import { useEffect, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { getCompatibleFinals, getInitialFamilyDisplay, toToneMarks } from '@/lib/pinyin';
import { calcSpeedMultiplier, type ChainMode, type WordEntry } from '@/lib/gameRules';
import { setMuted } from '@/lib/sound';
import Teacup from '@/components/Teacup';
import styles from './teahouse.module.css';

export interface TableSeat {
  key: string;
  name: string;
  score: number;
  isMe: boolean;
  active: boolean;
  out?: boolean;
  /** Short line under the score: missed turns, lives, "offline" */
  status?: string;
}

interface Props {
  subtitle: string;
  seats: TableSeat[];
  timeRemaining: number;
  turnSeconds: number;
  current: WordEntry;
  previous: { word: WordEntry; by: string } | null;
  chainMode: ChainMode;
  input: string;
  inputRef: RefObject<HTMLInputElement | null>;
  placeholder: string;
  inputDisabled: boolean;
  onInput: (value: string) => void;
  onKey: (e: KeyboardEvent<HTMLInputElement>) => void;
  onPlay: () => void;
  onLeave: () => void;
  /** Feedback on the last move, shown above the input */
  notice?: ReactNode;
  /** Extra hints or actions below the input */
  footer?: ReactNode;
}

const MUTE_KEY = 'soundMuted';

const shortMeaning = (english: string) => english.split(';').slice(0, 2).join(';').trim();

export default function TeahouseTable({
  subtitle, seats, timeRemaining, turnSeconds, current, previous, chainMode,
  input, inputRef, placeholder, inputDisabled, onInput, onKey, onPlay, onLeave, notice, footer,
}: Props) {
  const [soundOff, setSoundOff] = useState(() => typeof window !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1');
  useEffect(() => {
    setMuted(soundOff);
    localStorage.setItem(MUTE_KEY, soundOff ? '1' : '0');
  }, [soundOff]);

  const characters = [...current.simplified];
  const { initial, final } = current.lastSyllable;
  const { members } = getInitialFamilyDisplay(initial);
  const initials = members.length > 0 ? members.join(' ') : initial;
  const finals = getCompatibleFinals(final).map(f => f.final).join(' / ');
  const rule = chainMode === 'advanced' ? 'same character only' : initials ? `${initials} + ${finals}` : finals;
  const lastSyllablePinyin = toToneMarks(current.pinyin).split(' ').at(-1);
  const multiplier = calcSpeedMultiplier(timeRemaining, turnSeconds);
  const low = timeRemaining <= turnSeconds * 0.27;

  return (
    <div className={styles.wood} data-teahouse>
      <div className={styles.table}>
        <div className={styles.side}>
          <header className={styles.header}>
            <Teacup className={styles.teacup} />
            <button type="button" className={styles.iconButton} onClick={onLeave} aria-label="Back to menu">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 4 7 12l8 8" /></svg>
            </button>
            <div className={styles.titles}>
              <h1 className={styles.title}>茶馆接龙</h1>
              <p className={styles.subtitle}>{subtitle}</p>
            </div>
            <button type="button" className={styles.iconButton} onClick={() => setSoundOff(v => !v)} aria-label="Sound" aria-pressed={!soundOff}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                <path d="M4 9v6h4l5 4V5L8 9H4Z" />
                {soundOff ? <path d="m16 9 5 6m0-6-5 6" /> : <path d="M16 9a4 4 0 0 1 0 6m2.5-9a8 8 0 0 1 0 12" />}
              </svg>
            </button>
          </header>

          <div className={styles.scores}>
            {seats.map(seat => (
              <div key={seat.key} className={`${styles.player} ${seat.active ? styles.active : ''} ${seat.out ? styles.out : ''}`}>
                <div className={styles.playerName}>
                  {seat.isMe && <span className={styles.dot} />}
                  <span>{seat.name}</span>
                </div>
                <div className={styles.score}>{seat.score}</div>
                <div className={styles.status}>{seat.status}</div>
                <div className={styles.underline} />
              </div>
            ))}
          </div>

          <div className={styles.timer}>
            <div className={styles.track}>
              <div className={`${styles.fill} ${low ? styles.fillLow : ''}`} style={{ width: `${(timeRemaining / turnSeconds) * 100}%` }} />
            </div>
            <span className={styles.seconds}>{timeRemaining}s · {multiplier.toFixed(1)}×</span>
          </div>

          <div className={styles.previous}>
            {previous ? (
              <>
                <div className={styles.smallTiles}>
                  {[...previous.word.simplified].map((c, i) => <span key={i} className={styles.smallTile}>{c}</span>)}
                </div>
                <span className={styles.previousText}>
                  {toToneMarks(previous.word.pinyin)} · {previous.word.english.split(';')[0]} · {previous.by}
                </span>
              </>
            ) : <span>Starting word on the table</span>}
          </div>
        </div>

        <div className={styles.side}>
          <div className={styles.mat}>
            <div className={styles.matInner}>
              <div key={current.simplified} className={styles.tiles} style={{ '--n': characters.length } as React.CSSProperties} lang="zh-CN">
                {characters.map((c, i) => (
                  <div key={i} className={`${styles.tile} ${i === characters.length - 1 ? styles.lastTile : ''}`}>{c}</div>
                ))}
              </div>
              <div className={styles.gloss}>
                <p className={styles.pinyin}>{toToneMarks(current.pinyin)}</p>
                <p className={styles.meaning}>{shortMeaning(current.english)}</p>
              </div>
            </div>
          </div>

          <div className={styles.continue}>
            <span>Continue from</span>
            <span className={styles.continueChar} lang="zh-CN">{current.lastChar}</span>
            <span className={styles.rule}>{lastSyllablePinyin} · {rule}</span>
          </div>

          <div className={styles.entry}>
            {notice}
            <div className={styles.entryRow}>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => onInput(e.target.value)}
                onKeyDown={onKey}
                aria-label="Your word in Chinese"
                placeholder={placeholder}
                disabled={inputDisabled}
                className={styles.input}
              />
              <button type="button" className={styles.play} onClick={onPlay} disabled={inputDisabled || !input.trim()} aria-label="Play word">
                落子
              </button>
            </div>
            {footer}
          </div>
        </div>
      </div>
    </div>
  );
}
