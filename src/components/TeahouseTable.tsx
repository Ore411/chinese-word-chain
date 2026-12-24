'use client';

import { useEffect, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { formatDefinition } from '@/lib/definition';
import { toToneMarks } from '@/lib/pinyin';
import { continuationHint } from '@/lib/continuation';
import { calcSpeedMultiplier, type WordEntry } from '@/lib/gameRules';
import { setMuted } from '@/lib/sound';
import HangingSign from '@/components/HangingSign';
import MahjongMat from '@/components/MahjongMat';
import MahjongTile from '@/components/MahjongTile';
import { TeahouseButton, TeahouseIcon, TeahouseInput, TeahouseProgress, TeahouseSeats } from '@/components/teahouse';
import styles from './teahouse.module.css';
import { GAME_NAME } from '@/lib/brand';

export interface TableSeat {
  key: string;
  name: string;
  score: number;
  isMe: boolean;
  active: boolean;
  out?: boolean;
  /** Lives left (shown as hearts) */
  lives?: number;
  /** Missed turns (shown as crosses) */
  strikes?: number;
  /** A word under the score instead: "out", "offline", "∞" */
  note?: string;
}

interface Props {
  subtitle: string;
  seats: TableSeat[];
  timeRemaining: number;
  timerPaused?: boolean;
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

/** The turn countdown: a three-stage bar and the seconds with the speed multiplier. Shown in the score panel, and above the input while the keyboard is open. */
function Countdown({ className, timeRemaining, turnSeconds, multiplier, paused }: { className: string; paused: boolean; timeRemaining: number; turnSeconds: number; multiplier: number }) {
  return (
    <div className={className} role="timer" aria-label={`${timeRemaining} seconds left, ${multiplier} times points`}>
      <div className={styles.inlay} aria-hidden="true">
        <TeahouseProgress value={timeRemaining / turnSeconds} tone="timer" durationSeconds={paused ? undefined : turnSeconds} label="Time left" />
      </div>
      <span className={styles.seconds}>
        <span>{timeRemaining}</span>s · ×<span>{multiplier}</span>
      </span>
    </div>
  );
}

export default function TeahouseTable({
  subtitle, seats, timeRemaining, turnSeconds, timerPaused = false, current, previous,
  input, inputRef, placeholder, inputDisabled, onInput, onKey, onPlay, onLeave, notice, footer, wrong, matArt,
}: Props) {
  const [soundOff, setSoundOff] = useState(() => typeof window !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1');
  useEffect(() => {
    setMuted(soundOff);
    localStorage.setItem(MUTE_KEY, soundOff ? '1' : '0');
  }, [soundOff]);

  const characters = [...current.simplified];
  // What the next word may start with: the same character, or a syllable of the same group with this final (or a directly similar one).
  // The hint comes from the same phonetic rules that score the move.
  const hint = continuationHint(current.pinyin, current.lastChar);
  const multiplier = calcSpeedMultiplier(timeRemaining, turnSeconds);

  return (
    <div className={styles.scene} data-teahouse>
      <div className={styles.table}>
        <div className={styles.side}>
          <header className={styles.header}>
            <HangingSign className={styles.sign} title={GAME_NAME} subtitle={subtitle} />
            <span className={styles.backSlot}>
              <TeahouseButton variant="icon" onClick={onLeave} aria-label="Back to menu"><TeahouseIcon name="back" /></TeahouseButton>
            </span>
            <span className={styles.soundSlot}>
              <TeahouseButton variant="icon" onClick={() => setSoundOff(v => !v)} aria-label="Sound" aria-pressed={!soundOff}><TeahouseIcon name={soundOff ? 'sound-off' : 'sound'} size={24} /></TeahouseButton>
            </span>
          </header>

          <div className={styles.info} data-score-anchor="panel">
            <TeahouseSeats
              seats={seats.map(seat => ({ key: seat.key, name: seat.name, score: seat.score, isYou: seat.isMe, active: seat.active, out: seat.out, lives: seat.lives, strikes: seat.strikes, note: seat.note }))}
            />

            <Countdown key={current.simplified} paused={timerPaused} className={styles.timer} timeRemaining={timeRemaining} turnSeconds={turnSeconds} multiplier={multiplier} />

            <div className={styles.previous}>
              {previous ? (
                <>
                  <div className={styles.smallTiles}>
                    {[...previous.word.simplified].map((c, i) => <MahjongTile key={i} char={c} small />)}
                  </div>
                  <span className={styles.previousText}>
                    {toToneMarks(previous.word.pinyin)} · {formatDefinition(previous.word.english, 1)} · {previous.by}
                  </span>
                </>
              ) : <span>Starting word on the table</span>}
            </div>
          </div>
        </div>

        <div className={styles.side}>
          <MahjongMat art={matArt} wrong={wrong} className={styles.mat}>
            <div key={current.simplified} className={styles.learning} role="region" tabIndex={0}
              aria-label={`Current word and pronunciation. Connect from ${current.lastChar}`}>
              <div className={styles.matMain}>
                <div className={styles.tiles} style={{ '--n': characters.length } as React.CSSProperties}>
                  {characters.map((c, i) => <MahjongTile key={i} char={c} index={i} last={i === characters.length - 1} />)}
                </div>
                <div className={styles.gloss}>
                  <p className={styles.pinyin} lang="zh-Latn-pinyin">{toToneMarks(current.pinyin)}</p>
                  <p className={styles.meaning}>{formatDefinition(current.english, 2)}</p>
                </div>
              </div>
              <div className={styles.continue}>
                <div className={styles.continueFrom}>
                  <span>Continue from</span>
                  {hint && <span className={styles.continueSyllable} lang="zh-Latn-pinyin">{hint.syllable}</span>}
                  <div className={styles.continueTile} aria-hidden="true">
                    <MahjongTile char={current.lastChar} small last />
                  </div>
                </div>
                {hint && (
                  <div className={styles.rule}>
                    <span className={styles.ruleLabel}>{hint.group ?? 'Matching final'}</span>
                    <div className={styles.ruleTiles} role="group" aria-label={`${hint.initials.length ? hint.initials.join(', ') + ' plus ' : 'Matching final '}${hint.final}`}>
                      {hint.initials.map(i => <MahjongTile key={i} char={i} small letters />)}
                      {hint.initials.length > 0 && <span className={styles.rulePlus} aria-hidden="true">+</span>}
                      <MahjongTile char={hint.final} small letters last />
                    </div>
                    {hint.spellings.length > 0 && <span className={styles.ruleSpellings}>{hint.spellings.join(' · ')}</span>}
                    {hint.additional && <span className={styles.otherSpellings}>Also · {hint.additional.join(' · ')}</span>}
                    {hint.alsoFinal && <span className={styles.ruleNote}>Both {hint.final} and {hint.alsoFinal} match.</span>}
                    {hint.note && <span className={styles.ruleNote}>{hint.note}</span>}
                  </div>
                )}
              </div>
            </div>
          </MahjongMat>

          <div className={styles.entry} data-score-anchor="entry">
            {notice}
            {/* With the keyboard open the score panel is hidden: the countdown sits above the input instead (the same countdown, shown in the other place) */}
            <Countdown key={current.simplified} paused={timerPaused} className={`${styles.timer} ${styles.typingTimer}`} timeRemaining={timeRemaining} turnSeconds={turnSeconds} multiplier={multiplier} />
            <div className={styles.entryRow}>
              <div className={styles.inputWrap}>
                {/* The same field as before (attributes, handlers, focus): only the look is shared. The four autofill and spelling attributes stay unset, as they were. */}
                <TeahouseInput
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={e => onInput(e.target.value)}
                  onKeyDown={onKey}
                  aria-label="Your word in Chinese"
                  placeholder={placeholder}
                  disabled={inputDisabled}
                  className={styles.input}
                  autoComplete={undefined}
                  autoCorrect={undefined}
                  autoCapitalize={undefined}
                  spellCheck={undefined}
                />
                <span key={String(wrong ?? '')} className={wrong ? styles.inputWrong : undefined} aria-hidden="true" />
              </div>
              <TeahouseButton className={styles.play} onClick={onPlay} disabled={inputDisabled || !input.trim()} aria-label="Play word">落子</TeahouseButton>
            </div>
            {footer}
          </div>
        </div>
      </div>
    </div>
  );
}
