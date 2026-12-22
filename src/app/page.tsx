'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import MenuMusic, { setMusicMuted, useMusicMuted } from '@/components/MenuMusic';
import ModeTiles, { chainModeDescription } from '@/components/ModeTiles';
import PinyinNotice, { PinyinInstructions, isPinyinNoticeHidden } from '@/components/PinyinNotice';
import type { ChainMode } from '@/lib/gameRules';
import { playTileClick, playGameStart, prepareGameStart } from '@/lib/sound';
import styles from './menu.module.css';

type View = 'main' | 'online' | 'training' | 'computer' | 'pass';

function randomRoomId() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function RowIcon({ children }: { children: ReactNode }) {
  return (
    <svg className={styles.rowIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

// ── Pieces shared by the sub pages ────────────────────────────────────────────

/** The whole setup of an offline game: pick Learner or Advanced, then start. */
function SetupPanel({ title, hint, chainMode, onChainMode, href, onStart }: {
  title: string; hint: string; chainMode: ChainMode; onChainMode: (v: ChainMode) => void; href: string; onStart: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <div className={`${styles.panel} ${styles.setup}`}>
      <h2 className={styles.panelTitle}>{title}</h2>
      <p className={`${styles.panelHint} ${styles.setupHint}`}>{hint}</p>
      <ModeTiles value={chainMode} onChange={onChainMode} />
      <p className={styles.modeText} aria-live="polite">{chainModeDescription(chainMode)}</p>
      <p className={styles.rulesLine}>3 lives · 30 seconds per turn · all words</p>
      <Link className={styles.start} href={href} onClick={onStart}>Start Game</Link>
    </div>
  );
}

// ── Sheets ────────────────────────────────────────────────────────────────────

/** The Training menu: three Mahjong tiles. Solo Practice starts right away, the others open their setup. */
const TRAINING_TILES: ({ label: string; src: string; center?: boolean } & ({ view: View; href?: undefined } | { href: string; view?: undefined }))[] = [
  { label: 'Play vs Computer', src: '/art/tile-tiger.webp', view: 'computer' },
  { label: 'Solo Practice', src: '/art/tile-mouse.webp', href: '/game?mode=solo' },
  { label: 'Pass & Play', src: '/art/tile-monkeys.webp', view: 'pass', center: true },
];

const CONNECTIONS = [
  { label: 'Same character', example: '中国 → 国家', points: '+5' },
  { label: 'Same pronunciation', example: '时间 → 坚强 (jiān → jiān)', points: '+4' },
  { label: 'Different tone', example: '中国 → 过年 (guó → guò)', points: '+3' },
  { label: 'Related initial', example: '中国 → 火车 (guó → huǒ)', points: '+2' },
  { label: 'Same final', example: '中国 → 多谢 (guó → duō)', points: '+1' },
];

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.sheet} role="dialog" aria-label={title} onClick={e => e.stopPropagation()}>
        <h2 className={styles.panelTitle}>{title}</h2>
        {children}
        <button type="button" className={styles.start} onClick={() => { playTileClick(); onClose(); }}>Close</button>
      </div>
    </div>
  );
}

function HowToPlaySheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title="How to play" onClose={onClose}>
      <p className={styles.panelHint} style={{ textAlign: 'left' }}>
        Each word must start with a character that connects to the <b>last character</b> of the previous word. Only the best matching link counts, and a word can be used once per game.
      </p>
      <p className={styles.panelHint} style={{ textAlign: 'left' }}>Example: 中国 → 国家 → 家人 → 人口</p>
      <p className={styles.panelHint} style={{ textAlign: 'left' }}><b>Typing Chinese:</b> you need a Pinyin keyboard. Type <i>zhong</i> and pick 中.</p>
      <PinyinInstructions />
      {CONNECTIONS.map(c => (
        <div key={c.label} className={styles.switchRow} style={{ fontSize: 15 }}>
          <span>{c.label}<br /><small style={{ color: '#b9a588' }}>{c.example}</small></span>
          <b style={{ color: '#e0b36b' }}>{c.points}</b>
        </div>
      ))}
      <p className={styles.credit}>
        Related initials sit in the same group: b p m · f · d t n l · g k h · j q x · zh ch sh r · z c s. For “same final”, the final must match (tones ignored) but the initials are in different groups; words that start with a vowel (like yi, wu, an) count as their own group.
      </p>
      <p className={styles.credit}>
        <b>Speed:</b> your points are multiplied by the clock. 30 seconds left means 3.0×, 29 seconds 2.9×, and so on, so answer within the first two seconds for triple points.
      </p>
      <p className={styles.credit}>
        <b>Learner</b> scores only the links above. <b>Advanced</b> adds bonus points for longer words (3 characters +2, 4 characters +4, 5+ characters +6) and for chengyu idioms (+5, instead of the length bonus).
      </p>
      <p className={styles.credit}>Running out of time costs a life. You have 3 lives.</p>
    </Sheet>
  );
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={`${styles.switch} ${on ? styles.switchOn : ''}`} onClick={() => { playTileClick(); onChange(!on); }} />;
}

function SettingsSheet({ onClose }: { onClose: () => void }) {
  const musicMuted = useMusicMuted();
  const [effectsOff, setEffectsOff] = useState(() => typeof window !== 'undefined' && localStorage.getItem('soundMuted') === '1');
  return (
    <Sheet title="Settings" onClose={onClose}>
      <div className={styles.switchRow}>
        <span>Background music</span>
        <Switch on={!musicMuted} onChange={on => setMusicMuted(!on)} label="Background music" />
      </div>
      <div className={styles.switchRow}>
        <span>Sound effects</span>
        <Switch on={!effectsOff} onChange={on => { setEffectsOff(!on); localStorage.setItem('soundMuted', on ? '0' : '1'); }} label="Sound effects" />
      </div>
      <p className={styles.credit}>
        Music: “A Peaceful Morning” by kaazoom, via Pixabay. Dictionary: CC-CEDICT.
      </p>
      <p className={styles.credit}>
        Gong sound “xiaoluo_65” by ajaysm (Queen Mary University of London), from{' '}
        <a href="https://freesound.org/s/222361/" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>Freesound</a>,{' '}
        licensed{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>CC BY 4.0</a>.
        Shortened and faded.
      </p>
    </Sheet>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function Home() {
  const router = useRouter();
  const [view, setView] = useState<View>('main');
  useEffect(() => { prepareGameStart(); }, []);
  const [sheet, setSheet] = useState<'howto' | 'settings' | null>(null);
  const [joining, setJoining] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [chainMode, setChainMode] = useState<ChainMode>('learner');
  // Start Game tapped while the Pinyin reminder is still on: wait for the player's answer
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  const go = (next: View) => { playTileClick(); setView(next); };
  const back = () => go(view === 'computer' || view === 'pass' ? 'training' : 'main');

  const startGame = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!isPinyinNoticeHidden()) { e.preventDefault(); playTileClick(); setPendingHref(href); return; }
    playTileClick(); playGameStart();
  };
  const confirmStart = () => {
    if (!pendingHref) return;
    playGameStart();
    router.push(pendingHref);
  };

  const joinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinCode.length === 4) { playTileClick(); router.push(`/room/${joinCode}`); }
  };

  return (
    <main className={styles.scene}>
      <div className={`${styles.menu} ${view === 'main' ? styles.menuMain : ''}`}>
        <div className={styles.topbar}>
          {view === 'main' ? <span /> : (
            <button type="button" className={styles.backButton} onClick={back} aria-label="Back">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 4 7 12l8 8" /></svg>
              {view === 'computer' || view === 'pass' ? 'Training' : 'Main menu'}
            </button>
          )}
          <MenuMusic />
        </div>

        <div className={`${styles.signWrap} ${view === 'computer' || view === 'pass' ? styles.signCompact : view === 'training' ? styles.signTraining : ''}`}>
          <Image src="/art/menu-sign.webp" alt="" width={1100} height={564} priority unoptimized className={styles.signImage} />
          <div className={styles.signText}>
            <h1 className={styles.signTitle}>茶馆接龙</h1>
            <p className={styles.signSub}>Chinese Word Chain</p>
          </div>
        </div>

        <div key={view} className={styles.view}>
          {view === 'main' && (
            <>
              <div className={styles.tiles}>
                <button type="button" className={styles.tile} onClick={() => go('online')}>
                  <Image src="/art/tile-dragon.webp" alt="" width={700} height={710} priority unoptimized className={styles.tileImage} />
                  <span className={styles.plaque}>Play Online</span>
                </button>
                <button type="button" className={styles.tile} onClick={() => go('training')}>
                  <Image src="/art/tile-panda.webp" alt="" width={700} height={710} priority unoptimized className={styles.tileImage} />
                  <span className={styles.plaque}>Training</span>
                </button>
              </div>
              <Link href="/vocabulary" className={`${styles.tile} ${styles.vocab}`} onClick={() => playTileClick()}>
                <Image src="/art/tile-book.webp" alt="" width={900} height={546} priority unoptimized className={styles.tileImage} />
                <span className={styles.plaque}>My Vocabulary</span>
              </Link>
              <div className={styles.links}>
                <button type="button" className={styles.link} onClick={() => { playTileClick(); setSheet('howto'); }}>How to Play</button>
                <Link href="/vocabulary" className={`${styles.link} ${styles.vocabLink}`}>My Vocabulary</Link>
                <button type="button" className={styles.link} onClick={() => { playTileClick(); setSheet('settings'); }}>Settings</button>
              </div>
            </>
          )}

          {view === 'online' && (
            <div className={styles.panel}>
              <h2 className={styles.panelTitle}>Play Online</h2>
              <p className={styles.panelHint}>Real-time games with friends, up to 10 players.</p>
              <div className={styles.rows}>
                <button type="button" className={styles.row} onClick={() => { playTileClick(); router.push(`/room/${randomRoomId()}`); }}>
                  <RowIcon><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></RowIcon>
                  <span><span className={styles.rowTitle}>Create Room</span><span className={styles.rowText}>Get a 4-letter code to share</span></span>
                </button>
                <button type="button" className={styles.row} onClick={() => { playTileClick(); setJoining(v => !v); }} aria-expanded={joining}>
                  <RowIcon><circle cx="9" cy="9" r="3" /><circle cx="17" cy="10" r="2.4" /><path d="M3 19c0-3.5 3-5.5 6-5.5s6 2 6 5.5M15 14.5c3 0 6 1.5 6 4.5" /></RowIcon>
                  <span><span className={styles.rowTitle}>Join Room</span><span className={styles.rowText}>Enter the code from a friend</span></span>
                </button>
                {joining && (
                  <form onSubmit={joinRoom} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <input
                      className={styles.input}
                      value={joinCode}
                      onChange={e => setJoinCode(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 4))}
                      placeholder="XXXX"
                      maxLength={4}
                      inputMode="text"
                      autoCapitalize="characters"
                      aria-label="Room code"
                    />
                    <button type="submit" className={styles.start} style={{ marginTop: 0 }} disabled={joinCode.length !== 4}>Join</button>
                  </form>
                )}
              </div>
            </div>
          )}

          {view === 'training' && (
            <div className={styles.trainGrid} role="group" aria-label="Training">
              {TRAINING_TILES.map(t => {
                const body = (
                  <>
                    <Image src={t.src} alt="" width={700} height={840} priority unoptimized className={styles.tileImage} />
                    <span className={`${styles.plaque} ${styles.trainLabel}`}>{t.label}</span>
                  </>
                );
                const cls = `${styles.tile} ${styles.trainTile} ${t.center ? styles.trainCenter : ''}`;
                if (t.href !== undefined) {
                  const href = t.href;
                  return <Link key={t.label} href={href} className={cls} onClick={e => startGame(e, href)}>{body}</Link>;
                }
                const target = t.view;
                return <button key={t.label} type="button" className={cls} onClick={() => go(target)}>{body}</button>;
              })}
            </div>
          )}

          {view === 'computer' && (
            <SetupPanel
              title="Play vs Computer"
              hint="Challenge the computer. You have 3 lives."
              chainMode={chainMode}
              onChainMode={setChainMode}
              href={`/game?mode=vs-computer&submode=lives&time=30&chainMode=${chainMode}`}
              onStart={e => startGame(e, `/game?mode=vs-computer&submode=lives&time=30&chainMode=${chainMode}`)}
            />
          )}

          {view === 'pass' && (
            <SetupPanel
              title="Pass & Play"
              hint="Two players share this device and take turns."
              chainMode={chainMode}
              onChainMode={setChainMode}
              href={`/game?mode=pass-and-play&time=30&chainMode=${chainMode}`}
              onStart={e => startGame(e, `/game?mode=pass-and-play&time=30&chainMode=${chainMode}`)}
            />
          )}
        </div>
      </div>

      {pendingHref && <PinyinNotice confirmLabel="Start Game" onConfirm={confirmStart} onCancel={() => setPendingHref(null)} />}
      {sheet === 'howto' && <HowToPlaySheet onClose={() => setSheet(null)} />}
      {sheet === 'settings' && <SettingsSheet onClose={() => setSheet(null)} />}
    </main>
  );
}
