'use client';

import { useEffect, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { lastSyllableOf, relatedInitials, toToneMarks } from '@/lib/pinyin';
import { calcSpeedMultiplier, type WordEntry } from '@/lib/gameRules';
import { setMuted } from '@/lib/sound';
import HangingSign from '@/components/HangingSign';
import MahjongMat from '@/components/MahjongMat';
import MahjongTile from '@/components/MahjongTile';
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
  /** Changes whenever a word is rejected; the mat and input flash a brief cinnabar glow */
  wrong?: string | number | null;
  /** Painted mat artwork; the plain jade felt is used when it is missing */
  matArt?: string;
}

const MUTE_KEY = 'soundMuted';

const shortMeaning = (english: string) => english.split(';').slice(0, 2).join(';').trim();

export default function TeahouseTable({
  subtitle, seats, timeRemaining, turnSeconds, current, previous,
  input, inputRef, placeholder, inputDisabled, onInput, onKey, onPlay, onLeave, notice, footer, wrong, matArt,
}: Props) {
  const [soundOff, setSoundOff] = useState(() => typeof window !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1');
  useEffect(() => {
    setMuted(soundOff);
    localStorage.setItem(MUTE_KEY, soundOff ? '1' : '0');
  }, [soundOff]);

  const characters = [...current.simplified];
  // What the next word may start with: the same character, or a syllable with this final
  // (the initials listed score 2 points, other initials 1 point)
  const last = lastSyllableOf(current.pinyin);
  const rule = last
    ? `${last.final}${relatedInitials(last.initial).length ? ` · ${relatedInitials(last.initial).join(' ')}` : ''}`
    : '';
  const lastSyllablePinyin = toToneMarks(current.pinyin).split(' ').at(-1);
  const multiplier = calcSpeedMultiplier(timeRemaining, turnSeconds);
  const low = timeRemaining <= turnSeconds * 0.27;

  return (
    <div className={styles.scene} data-teahouse>
      <div className={styles.table}>
        <div className={styles.side}>
          <header className={styles.header}>
            <HangingSign className={styles.sign} title="茶馆接龙" subtitle={subtitle} />
            <button type="button" className={`${styles.roundButton} ${styles.backButton}`} onClick={onLeave} aria-label="Back to menu">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 4 7 12l8 8" /></svg>
            </button>
            <button type="button" className={`${styles.roundButton} ${styles.soundButton}`} onClick={() => setSoundOff(v => !v)} aria-label="Sound" aria-pressed={!soundOff}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                <path d="M4 9v6h4l5 4V5L8 9H4Z" />
                {soundOff ? <path d="m16 9 5 6m0-6-5 6" /> : <path d="M16 9a4 4 0 0 1 0 6m2.5-9a8 8 0 0 1 0 12" />}
              </svg>
            </button>
          </header>

          <div className={styles.info}>
          <div className={styles.scores}>
            {seats.map(seat => (
              <div key={seat.key} className={`${styles.player} ${seat.active ? styles.active : ''} ${seat.out ? styles.out : ''}`}>
                <div className={styles.playerLine}>
                  {seat.isMe && <span className={styles.dot} />}
                  <span className={styles.playerName}>{seat.name}</span>
                  <span className={styles.score}>{seat.score}</span>
                </div>
                <div className={styles.status}>{seat.status}</div>
              </div>
            ))}
          </div>

          <div className={styles.timer} role="timer" aria-label={`${timeRemaining} seconds left, ${multiplier.toFixed(1)} times points`}>
            <div className={styles.inlay}>
              <div className={`${styles.fill} ${low ? styles.fillLow : ''}`} style={{ width: `${(timeRemaining / turnSeconds) * 100}%` }} />
            </div>
            <span className={styles.seconds}>{timeRemaining}s · {multiplier.toFixed(1)}×</span>
          </div>

          <div className={styles.previous}>
            {previous ? (
              <>
                <div className={styles.smallTiles}>
                  {[...previous.word.simplified].map((c, i) => <MahjongTile key={i} char={c} small />)}
                </div>
                <span className={styles.previousText}>
                  {toToneMarks(previous.word.pinyin)} · {previous.word.english.split(';')[0]} · {previous.by}
                </span>
              </>
            ) : <span>Starting word on the table</span>}
          </div>
          </div>
        </div>

        <div className={styles.side}>
          <MahjongMat art={matArt} wrong={wrong} className={styles.mat}>
            <div className={styles.matMain}>
              <div key={current.simplified} className={styles.tiles} style={{ '--n': characters.length } as React.CSSProperties}>
                {characters.map((c, i) => <MahjongTile key={i} char={c} index={i} last={i === characters.length - 1} />)}
              </div>
              <div className={styles.gloss}>
                <p className={styles.pinyin}>{toToneMarks(current.pinyin)}</p>
                <p className={styles.meaning}>{shortMeaning(current.english)}</p>
              </div>
            </div>
            <div className={styles.continue}>
              <span>Continue from</span>
              <span className={styles.continueChar} lang="zh-CN">{current.lastChar}</span>
              <span className={styles.rule}>{lastSyllablePinyin} · {rule}</span>
            </div>
          </MahjongMat>

          <div className={styles.entry}>
            {notice}
            {/* With the keyboard open the score panel is hidden: the countdown sits above the input instead */}
            <div className={`${styles.timer} ${styles.typingTimer}`} role="timer" aria-label={`${timeRemaining} seconds left, ${multiplier.toFixed(1)} times points`}>
              <div className={styles.inlay}>
                <div className={`${styles.fill} ${low ? styles.fillLow : ''}`} style={{ width: `${(timeRemaining / turnSeconds) * 100}%` }} />
              </div>
              <span className={styles.seconds}>{timeRemaining}s · {multiplier.toFixed(1)}×</span>
            </div>
            <div className={styles.entryRow}>
              <div className={styles.inputWrap}>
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
                <span key={String(wrong ?? '')} className={wrong ? styles.inputWrong : undefined} aria-hidden="true" />
              </div>
              <button type="button" className={styles.play} onClick={onPlay} disabled={inputDisabled || !input.trim()} aria-label="Play word">
                <span>落子</span>
              </button>
            </div>
            {footer}
          </div>
        </div>
      </div>
    </div>
  );
}
