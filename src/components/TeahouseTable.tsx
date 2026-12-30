'use client';

import { Fragment, useEffect, useRef, useState, type ComponentType, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { formatDefinition } from '@/lib/definition';
import WordLevel from './vocabulary/WordLevel';
import { toToneMarks } from '@/lib/pinyin';
import { continuationHint, describeUnits, sameCharacterLabel, type ContinuationHint } from '@/lib/continuation';
import { calcTimeBonus, type WordEntry } from '@/lib/gameRules';
import type { HistoryItem } from '@/lib/wordHistory';
import { hasUmlaut, isSubmitEnter, needsCharacters } from '@/lib/ime';
import { setMuted, useEffectsMuted } from '@/lib/sound';
import PinyinPicker, { type ChoicePageProps } from './PinyinPicker';
import HangingSign from '@/components/HangingSign';
import MahjongMat from '@/components/MahjongMat';
import MahjongTile from '@/components/MahjongTile';
import WordHistory from '@/components/WordHistory';
import { TeahouseButton, TeahouseIcon, TeahouseInput, TeahouseProgress, TeahouseSeats } from '@/components/teahouse';
import styles from './teahouse.module.css';
import { GAME_NAME } from '@/lib/brand';

export interface TableSeat {
  key: string;
  name: string;
  score: number;
  targetScore?: number | null;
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

export interface StudyMenuProps {
  subtitle: string;
  seat: TableSeat;
  history: HistoryItem[];
  onOpen?: (value: boolean) => void;
}

type HintMode = 'game' | 'study' | 'sounds';

interface Props {
  /** Some Academy tasks practise only sound links. A normal match always uses the full hint. */
  hintMode?: HintMode;
  ChoicePages?: ComponentType<ChoicePageProps>;
  StudyMenu?: ComponentType<StudyMenuProps>;
  onStudyMenu?: (value: boolean) => void;
  subtitle: string;
  seats: TableSeat[];
  timeRemaining: number;
  timerPaused?: boolean;
  turnSeconds: number;
  current: WordEntry;
  /** Short teaching gloss in the Academy. Regular games show the dictionary senses. */
  teachingMeaning?: string;
  /** Every earlier word, newest first, without the current one (buildHistory) */
  history: HistoryItem[];
  localPinyin?: boolean;
  untimed?: boolean;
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
  /** Extra hints below the input (the IME hint) */
  footer?: ReactNode;
  /** The Stop & Review button of Solo Practice. In the history footer on roomy layouts, under the input on compact screens. */
  finish?: ReactNode;
  /** Changes whenever a word is rejected; the mat and input flash a brief cinnabar glow */
  wrong?: string | number | null;
  /** Painted mat artwork; the plain jade felt is used when it is missing */
  matArt?: string;
}

/** The turn countdown: a three-stage bar and the seconds with the time bonus. Shown in the score panel, and above the input while the keyboard is open. */
function Countdown({ className, timeRemaining, turnSeconds, timeBonus, paused }: { className: string; paused: boolean; timeRemaining: number; turnSeconds: number; timeBonus: number }) {
  return (
    <div className={className} role="timer" aria-label={`${timeRemaining} seconds left, time bonus ${timeBonus}`}>
      <div className={styles.inlay} aria-hidden="true">
        <TeahouseProgress value={timeRemaining / turnSeconds} tone="timer" durationSeconds={paused ? undefined : turnSeconds} label="Time left" />
      </div>
      <span className={styles.seconds}>
        <span>{timeRemaining}</span>s · +<span>{timeBonus}</span>
      </span>
    </div>
  );
}

/**
 * The hint under the word on the mat (UI-13): every syllable that connects, as small stones. The initials, one gold plus, then the final(s) as gold-framed
 * stones with a gold slash between them (en / eng); a group of initials that does not share its finals has its own plus, and groups are told apart by a slash.
 * A syllable without an initial has no plus. Finals are written the way the syllable is written after the initial (w + ei, y + an, b p m f w + o).
 * Next to them stands the same character as a small option of its own: any word of two or more syllables that starts with it, in any reading (no word is named).
 * Exported for the design-system preview.
 */
export function ContinuationRule({ hint, mode = 'game' }: { hint: ContinuationHint; mode?: HintMode }) {
  return (
    <div className={styles.rule}>
      {mode === 'game' && <span className={styles.ruleLabel}>{hint.group ?? 'Matching final'}</span>}
      {mode === 'study' && hint.units.length > 0 && <span className={styles.ruleLabel}>Try these sounds</span>}
      {hint.units.length > 0 && (
        <div className={`${styles.ruleTiles} ${styles.ruleTilesPair}`} role="group" aria-label={describeUnits(hint.units)}>
          {hint.units.map((unit, u) => (
            <Fragment key={u}>
              {u > 0 && <span className={styles.ruleSlash} aria-hidden="true">/</span>}
              <span className={styles.ruleUnit}>
                {unit.initials.length > 0 && (
                  <span className={styles.ruleInitials}>
                    {unit.initials.map(i => <MahjongTile key={i} char={i} small letters />)}
                  </span>
                )}
                <span className={styles.ruleFinals}>
                  {unit.initials.length > 0 && <span className={styles.rulePlus} aria-hidden="true">+</span>}
                  {unit.finals.map((f, k) => (
                    <Fragment key={f}>
                      {k > 0 && <span className={styles.ruleSlash} aria-hidden="true">/</span>}
                      <MahjongTile char={f} small letters last />
                    </Fragment>
                  ))}
                </span>
              </span>
            </Fragment>
          ))}
        </div>
      )}
      {mode === 'study' && hint.sameCharacter && (
        <div className={styles.ruleSame}>
          <MahjongTile char={hint.sameCharacter} small />
          <span className={styles.ruleSameText}>Or start a word with <b lang="zh-CN">{hint.sameCharacter}</b></span>
        </div>
      )}
      {mode === 'game' && hint.sameCharacter && (
        <div className={styles.ruleSame} role="group" aria-label={sameCharacterLabel(hint.sameCharacter)}>
          <MahjongTile char={hint.sameCharacter} small />
          <span className={styles.ruleSameText} aria-hidden="true">Same Character<span className={styles.ruleSameMore}> · 2+ syllables · any reading</span></span>
        </div>
      )}
      {hint.note && <span className={styles.ruleNote}>{hint.note}</span>}
    </div>
  );
}

/**
 * “Continue from”: the pinyin of the last syllable and the last character on a gold stone, then the hint (group, every connecting syllable as stones, the
 * same-character option). On the word mat everywhere; on a desktop (UI-15) the same block stands under the input, centred, and the copy on the mat is hidden.
 */
function ContinueBlock({ className, hint, lastChar, mode }: { className: string; hint: ContinuationHint | null; lastChar: string; mode: HintMode }) {
  return (
    <div className={className}>
      <div className={styles.continueFrom}>
        <span>Continue from</span>
        {hint && hint.syllable && <span className={styles.continueSyllable} lang="zh-Latn-pinyin">{hint.syllable}</span>}
        <div className={styles.continueTile} aria-hidden="true">
          <MahjongTile char={lastChar} small last />
        </div>
      </div>
      {hint && <ContinuationRule hint={hint} mode={mode} />}
    </div>
  );
}

export default function TeahouseTable({
  ChoicePages, StudyMenu, onStudyMenu, hintMode: mode = 'game', subtitle, seats, timeRemaining, turnSeconds, timerPaused = false, current, teachingMeaning, history,
  localPinyin, untimed, input, inputRef, placeholder, inputDisabled, onInput, onKey, onPlay, onLeave, notice, footer, finish, wrong, matArt,
}: Props) {
  // The one setting of the sound effects, shared with the settings sheet; switching it off silences what is playing at once
  const soundOff = useEffectsMuted();

  // IME: an Enter that confirms a composition (compositionstart … compositionend, and Safari's keyCode 229 after it) never reaches the submit handler
  const [picker, setPicker] = useState<{word: WordEntry; text: string} | null>(null);
  const latin = localPinyin && /^[a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i.test(input.trim());
  const composing = useRef(false);
  const [remind, setRemind] = useState(false);
  const reminderTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(reminderTimer.current), []);
  const reading = toToneMarks(current.pinyin);
  const needsTip = hasUmlaut(reading);
  const rejectUnconverted = () => {
    if (!needsCharacters(input)) return false;
    onInput('');
    setRemind(true);
    clearTimeout(reminderTimer.current);
    reminderTimer.current = setTimeout(() => setRemind(false), 3000);
    inputRef.current?.focus({ preventScroll: true });
    return true;
  };
  const find = () => { if (!composing.current) setPicker({ word: current, text: input }); };
  const compositionEnded = useRef(-1);
  if (picker && (inputDisabled || picker.word !== current || picker.text !== input)) setPicker(null);
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isSubmitEnter(e, composing.current, compositionEnded.current < 0 ? -1 : performance.now() - compositionEnded.current)) return;
    if (e.key === 'Enter') {
      if (e.nativeEvent.isComposing || e.repeat) return;
      if (rejectUnconverted()) { e.preventDefault(); return; }
    }
    onKey(e);
  };

  const play = () => {
    const elapsed = compositionEnded.current < 0 ? -1 : performance.now() - compositionEnded.current;
    if (inputDisabled || !isSubmitEnter({ key: 'Enter' }, composing.current, elapsed)) return;
    if (!rejectUnconverted()) onPlay();
  };

  const characters = [...current.simplified];
  // What the next word may start with: the same character, or a syllable of the same group with this final (or a directly similar one).
  // The hint comes from the same phonetic rules that score the move.
  const hint = continuationHint(current.pinyin, current.lastChar);
  const timeBonus = calcTimeBonus(timeRemaining, turnSeconds);

  return (
    <div className={styles.scene} data-teahouse>
      <div className={styles.table} data-study={StudyMenu ? 'true' : undefined}>
        <header className={styles.header}>
          {StudyMenu
            ? <div className={styles.tools} data-score-anchor="panel"><StudyMenu subtitle={subtitle} seat={seats[0]} history={history} onOpen={onStudyMenu} /></div>
            : <HangingSign className={styles.sign} title={GAME_NAME} subtitle={subtitle} />}
          <span className={styles.backSlot}>
            <TeahouseButton variant="icon" onClick={onLeave} aria-label="Back to menu"><TeahouseIcon name="back" /></TeahouseButton>
          </span>
          <span className={styles.soundSlot}>
            <TeahouseButton variant="icon" onClick={() => setMuted(!soundOff)} aria-label="Sound" aria-pressed={!soundOff}><TeahouseIcon name={soundOff ? 'sound-off' : 'sound'} size={24} /></TeahouseButton>
          </span>
        </header>

        <MahjongMat art={matArt} wrong={wrong} className={styles.mat}>
          <div key={current.simplified} className={styles.learning} role="region" tabIndex={0}
            aria-label={`Current word and pronunciation. Connect from ${current.lastChar}`}>
            <div className={styles.matMain}>
              <div className={styles.tiles} style={{ '--n': characters.length } as React.CSSProperties}>
                {characters.map((c, i) => <MahjongTile key={i} char={c} index={i} last={i === characters.length - 1} />)}
              </div>
              <div className={styles.gloss}>
                <p className={styles.pinyin} lang="zh-Latn-pinyin">{reading}<WordLevel className={styles.band} word={current.simplified} fallback={current.hskLevel} /></p>
                <p className={styles.meaning}>{teachingMeaning ?? formatDefinition(current.english, 2)}</p>
                {needsTip && <p className={styles.keyboardTip}>Tip: Type v for ü.</p>}
              </div>
            </div>
            <ContinueBlock className={styles.continue} hint={hint} lastChar={current.lastChar} mode={mode} />
          </div>
        </MahjongMat>

        {/* With the on-screen keyboard open on a narrow phone the mat is only a strip: the same hint is shown here, above the input, and the copy on the mat is hidden */}
        {hint && <div className={styles.typingHint}><ContinuationRule hint={hint} mode={mode} /></div>}

        {/* The middle column of the wide layouts: the seats, then the countdown and the input. In the single column it only passes its children on. */}
        <div className={styles.center}>
          {!StudyMenu && <div className={styles.info} data-score-anchor="panel">
            <TeahouseSeats
              seats={seats.map(seat => ({ key: seat.key, name: seat.name, score: seat.score, targetScore: seat.targetScore, isYou: seat.isMe, active: seat.active, out: seat.out, lives: seat.lives, strikes: seat.strikes, note: seat.note }))}
            />
          </div>}

          <div className={styles.entry} data-score-anchor="entry">
            <div className={styles.messageSlot}>{remind && !input ? <span role="status" className={styles.keyboardHint}>Please enter Chinese characters.</span> : notice}</div>
            {/* One countdown, always above the input: the bar, the seconds and the time bonus */}
            {!untimed && <Countdown key={current.simplified} paused={timerPaused} className={styles.timer} timeRemaining={timeRemaining} turnSeconds={turnSeconds} timeBonus={timeBonus} />}
            <div className={styles.entryRow} data-find={latin || undefined}>
              <div className={styles.inputWrap}>
                {/* The same field as before (attributes, handlers, focus): only the look is shared. The four autofill and spelling attributes stay unset, as they were. */}
                <TeahouseInput
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={e => { setRemind(false); onInput(e.target.value); }}
                  onKeyDown={handleKeyDown}
                  onCompositionStart={() => { composing.current = true; }}
                  onCompositionEnd={() => { composing.current = false; compositionEnded.current = performance.now(); }}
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
              {latin && <TeahouseButton className={styles.play} variant="secondary" onPointerDown={e => e.preventDefault()} onClick={find} disabled={inputDisabled} aria-label="Find Chinese words">Find</TeahouseButton>}
              <TeahouseButton className={styles.play} onPointerDown={e => e.preventDefault()} onClick={play} disabled={inputDisabled || !input.trim()} aria-label="Play word">Play</TeahouseButton>
            </div>
            {picker && latin &&
              <PinyinPicker ChoicePages={ChoicePages} query={input} seconds={timerPaused ? undefined : timeRemaining}
                close={() => setPicker(null)} onPick={word => { setPicker(null); onInput(word); }} />}
            {/* A desktop (UI-15): the whole “Continue from” block, centred directly under the input. Elsewhere it is on the word mat, and this copy is hidden. */}
            <ContinueBlock className={styles.deskContinue} hint={hint} lastChar={current.lastChar} mode={mode} />
            {footer}
            {finish && <div className={`${styles.finishInline} typing:hidden mt-2 short:mt-1 short:[--tea-button-h-sm:44px]`}>{finish}</div>}
          </div>
        </div>

        {!StudyMenu && <WordHistory items={history} className={styles.history} finish={finish} />}
      </div>
    </div>
  );
}
