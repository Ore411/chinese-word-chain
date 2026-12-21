'use client';

import { useEffect, useState, type KeyboardEvent, type RefObject } from 'react';
import type { RoomState } from '@/hooks/useMultiplayerGame';
import { getCompatibleFinals, getInitialFamilyDisplay, toToneMarks } from '@/lib/pinyin';
import { calcSpeedMultiplier } from '@/lib/gameRules';
import { setMuted } from '@/lib/sound';
import styles from './teahouse.module.css';

interface Props {
  roomState: RoomState;
  roomId: string;
  myIndex: number | null;
  isMyTurn: boolean;
  serverError: string | null;
  input: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onInput: (value: string) => void;
  onKey: (e: KeyboardEvent<HTMLInputElement>) => void;
  onPlay: () => void;
  onLeave: () => void;
}

const MAX_TIMEOUTS = 3;
const MUTE_KEY = 'soundMuted';

const shortMeaning = (english: string) => english.split(';').slice(0, 2).join(';').trim();

function Teacup() {
  return (
    <svg className={styles.teacup} viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="62" cy="64" r="52" fill="rgba(0,0,0,0.3)" />
      <circle cx="60" cy="60" r="52" fill="#8d7f66" />
      <circle cx="60" cy="60" r="47" fill="#4a3c2c" />
      <circle cx="60" cy="60" r="38" fill="#d8c8a8" />
      <circle cx="60" cy="60" r="31" fill="#8a4b17" />
      <circle cx="60" cy="60" r="31" fill="none" stroke="#c98a3a" strokeWidth="3" opacity="0.7" />
      <path d="M42 48c7-10 20-13 30-8" fill="none" stroke="#f4dfae" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

export default function TeahouseTable({
  roomState, roomId, myIndex, isMyTurn, serverError, input, inputRef, onInput, onKey, onPlay, onLeave,
}: Props) {
  const { players, chain, currentPlayerIndex, turnSeconds, timeRemaining, targetScore, livesMode, chainMode, lastMoveError } = roomState;
  const current = chain[chain.length - 1];
  const previous = chain.length > 1 ? chain[chain.length - 2] : null;
  const turnPlayer = players.find(p => p.index === currentPlayerIndex);
  const nameOf = (index: number) => (index === myIndex ? 'You' : players.find(p => p.index === index)?.name ?? '?');

  const [soundOff, setSoundOff] = useState(() => typeof window !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1');
  useEffect(() => {
    setMuted(soundOff);
    localStorage.setItem(MUTE_KEY, soundOff ? '1' : '0');
  }, [soundOff]);

  if (!current) return null;
  const characters = [...current.word.simplified];
  const { initial, final } = current.word.lastSyllable;
  const { members } = getInitialFamilyDisplay(initial);
  const initials = members.length > 0 ? members.join(' ') : initial;
  const finals = getCompatibleFinals(final).map(f => f.final).join(' / ');
  const rule = chainMode === 'advanced' ? 'same character only' : initials ? `${initials} + ${finals}` : finals;
  const lastSyllablePinyin = toToneMarks(current.word.pinyin).split(' ').at(-1);
  const multiplier = calcSpeedMultiplier(timeRemaining, turnSeconds);
  const low = timeRemaining <= turnSeconds * 0.27;

  return (
    <div className={styles.wood} data-teahouse>
      <div className={styles.table}>
        <div className={styles.side}>
          <header className={styles.header}>
            <Teacup />
            <button type="button" className={styles.iconButton} onClick={onLeave} aria-label="Back to menu">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 4 7 12l8 8" /></svg>
            </button>
            <div className={styles.titles}>
              <h1 className={styles.title}>茶馆接龙</h1>
              <p className={styles.subtitle}>
                Table {roomId.toUpperCase()} · {turnSeconds}s per move{targetScore ? ` · first to ${targetScore}` : ''}
              </p>
            </div>
            <button type="button" className={styles.iconButton} onClick={() => setSoundOff(v => !v)} aria-label="Sound" aria-pressed={!soundOff}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                <path d="M4 9v6h4l5 4V5L8 9H4Z" />
                {soundOff ? <path d="m16 9 5 6m0-6-5 6" /> : <path d="M16 9a4 4 0 0 1 0 6m2.5-9a8 8 0 0 1 0 12" />}
              </svg>
            </button>
          </header>

          <div className={styles.scores}>
            {players.map(p => (
              <div key={p.id} className={`${styles.player} ${p.index === currentPlayerIndex ? styles.active : ''} ${p.eliminated ? styles.out : ''}`}>
                <div className={styles.playerName}>
                  {p.index === myIndex && <span className={styles.dot} />}
                  <span>{nameOf(p.index)}</span>
                </div>
                <div className={styles.score}>{p.score}</div>
                <div className={styles.status}>
                  {p.eliminated ? 'out'
                    : !p.connected ? 'offline'
                    : livesMode ? '♥'.repeat(Math.max(0, p.lives))
                    : '✕'.repeat(Math.min(p.timeouts, MAX_TIMEOUTS))}
                </div>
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
                  {toToneMarks(previous.word.pinyin)} · {previous.word.english.split(';')[0]}
                  {previous.playedBy === 'start' ? ' · starting word' : ` · ${nameOf(previous.playerIndex)} +${previous.score}`}
                </span>
              </>
            ) : <span>Starting word on the table</span>}
          </div>
        </div>

        <div className={styles.side}>
          <div className={styles.mat}>
            <div className={styles.matInner}>
              <div key={current.word.simplified} className={styles.tiles} style={{ '--n': characters.length } as React.CSSProperties} lang="zh-CN">
                {characters.map((c, i) => (
                  <div key={i} className={`${styles.tile} ${i === characters.length - 1 ? styles.lastTile : ''}`}>{c}</div>
                ))}
              </div>
              <div className={styles.gloss}>
                <p className={styles.pinyin}>{toToneMarks(current.word.pinyin)}</p>
                <p className={styles.meaning}>{shortMeaning(current.word.english)}</p>
              </div>
            </div>
          </div>

          <div className={styles.continue}>
            <span>Continue from</span>
            <span className={styles.continueChar} lang="zh-CN">{current.word.lastChar}</span>
            <span className={styles.rule}>{lastSyllablePinyin} · {rule}</span>
          </div>

          <div className={styles.entry}>
            <div className={styles.entryRow}>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => onInput(e.target.value)}
                onKeyDown={onKey}
                aria-label="Your word in Chinese"
                placeholder={isMyTurn ? 'Type a Chinese word…' : `Waiting for ${turnPlayer?.name ?? '…'}…`}
                disabled={!isMyTurn}
                className={styles.input}
              />
              <button type="button" className={styles.play} onClick={onPlay} disabled={!isMyTurn || !input.trim()} aria-label="Play word">
                落子
              </button>
            </div>
            {(lastMoveError || serverError) && <div className={styles.error} role="alert">✗ {lastMoveError ?? serverError}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
