'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import MenuMusic, { setMusicMuted, useMusicMuted } from '@/components/MenuMusic';
import ModeTiles, { chainModeDescription } from '@/components/ModeTiles';
import PinyinNotice, { PinyinInstructions, isPinyinNoticeHidden } from '@/components/PinyinNotice';
import type { ChainMode } from '@/lib/gameRules';
import { RULESET_CHOICE } from '@/lib/features';
import { playTileClick, playGameStart, prepareGameStart } from '@/lib/sound';
import styles from './menu.module.css';

type View = 'main' | 'online' | 'training' | 'computer' | 'pass';

function randomRoomId() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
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

/** Asks for the 4-character room code of a friend's table. */
function JoinDialog({ code, onCode, onSubmit, onClose }: {
  code: string; onCode: (v: string) => void; onSubmit: (e: React.FormEvent) => void; onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className={styles.overlay} onClick={onClose}>
      <form className={`${styles.sheet} ${styles.joinSheet}`} role="dialog" aria-modal="true" aria-label="Join Room" onClick={e => e.stopPropagation()} onSubmit={onSubmit}>
        <h2 className={styles.panelTitle}>Join Room</h2>
        <p className={styles.panelHint}>Enter the code from a friend.</p>
        <input
          className={styles.input}
          value={code}
          onChange={e => onCode(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 4))}
          placeholder="XXXX"
          maxLength={4}
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          autoFocus
          aria-label="Room code"
        />
        <button type="submit" className={styles.start} style={{ marginTop: 0 }} disabled={code.length !== 4}>Join</button>
        <button type="button" className={styles.cancel} onClick={() => { playTileClick(); onClose(); }}>Back</button>
      </form>
    </div>
  );
}

// ── Sheets ────────────────────────────────────────────────────────────────────

// Without the ruleset choice both modes start straight away with the Standard ruleset
const VS_COMPUTER_HREF = '/game?mode=vs-computer&submode=lives&time=30&chainMode=learner';
const PASS_AND_PLAY_HREF = '/game?mode=pass-and-play&time=30&chainMode=learner';

/** One Mahjong tile in a menu: an illustration with its label. It either runs an action or links to a page. */
interface MenuTile { label: string; src: string; width: number; height: number; center?: boolean; soon?: boolean; onSelect?: () => void; href?: string; onLink?: (e: React.MouseEvent<HTMLAnchorElement>) => void }

/** Three Mahjong tiles resting on the table: two on top, one centred below. Every menu uses this. */
function TileMenu({ label, tiles, main = false }: { label: string; tiles: MenuTile[]; main?: boolean }) {
  return (
    <div className={`${styles.trainGrid} ${main ? styles.mainGrid : ''}`} role="group" aria-label={label}>
      {tiles.map(t => {
        const cls = `${styles.tile} ${styles.trainTile} ${t.center ? styles.trainCenter : ''} ${t.soon ? styles.trainDisabled : ''}`;
        const body = (
          <>
            <Image src={t.src} alt="" width={t.width} height={t.height} priority unoptimized className={styles.tileImage} />
            <span className={`${styles.plaque} ${styles.trainLabel}`}>
              {t.label}
              {t.soon && <span className={styles.soon}>Coming soon</span>}
            </span>
          </>
        );
        if (t.soon) return <button key={t.label} type="button" className={cls} aria-disabled="true">{body}</button>;
        return t.href !== undefined
          ? <Link key={t.label} href={t.href} className={cls} onClick={t.onLink}>{body}</Link>
          : <button key={t.label} type="button" className={cls} onClick={t.onSelect}>{body}</button>;
      })}
    </div>
  );
}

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
        {RULESET_CHOICE
          ? <><b>Learner</b> scores only the links above. <b>Advanced</b> adds bonus points for longer words (3 characters +2, 4 characters +4, 5+ characters +6) and for chengyu idioms (+5, instead of the length bonus).</>
          : <>Each link scores the points above, multiplied by the speed bonus.</>}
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

        <div className={`${styles.signWrap} ${view === 'computer' || view === 'pass' ? styles.signCompact : view === 'training' || view === 'online' ? styles.signTraining : ''}`}>
          <Image src="/art/menu-sign.webp" alt="" width={1100} height={564} priority unoptimized className={styles.signImage} />
          <div className={styles.signText}>
            <h1 className={styles.signTitle}>茶馆接龙</h1>
            <p className={styles.signSub}>Chinese Word Chain</p>
          </div>
        </div>

        <div key={view} className={styles.view}>
          {view === 'main' && (
            <>
              <TileMenu label="Main menu" main tiles={[
                { label: 'Play Online', src: '/art/tile-dragon-gold.webp', width: 700, height: 939, onSelect: () => go('online') },
                { label: 'Training', src: '/art/tile-bamboo-panda.webp', width: 700, height: 957, onSelect: () => go('training') },
                { label: 'My Vocabulary', src: '/art/teahouse/turtle-scroll.webp', width: 700, height: 1007, center: true, href: '/vocabulary', onLink: () => playTileClick() },
              ]} />
              <div className={styles.links}>
                <button type="button" className={styles.link} onClick={() => { playTileClick(); setSheet('howto'); }}>How to Play</button>
                <button type="button" className={styles.link} onClick={() => { playTileClick(); setSheet('settings'); }}>Settings</button>
              </div>
            </>
          )}

          {view === 'online' && (
            <TileMenu label="Play Online" main tiles={[
              { label: 'Create Room', src: '/art/tile-lion-gold.webp', width: 700, height: 951, onSelect: () => { playTileClick(); router.push(`/room/${randomRoomId()}`); } },
              { label: 'Join Room', src: '/art/tile-ox.webp', width: 700, height: 952, onSelect: () => { playTileClick(); setJoining(true); } },
              { label: 'Quick Match', src: '/art/tile-horse.webp', width: 700, height: 932, center: true, soon: true },
            ]} />
          )}

          {view === 'training' && (
            <TileMenu label="Training" tiles={[
              RULESET_CHOICE
                ? { label: 'Play vs Computer', src: '/art/tile-tiger.webp', width: 700, height: 840, onSelect: () => go('computer') }
                : { label: 'Play vs Computer', src: '/art/tile-tiger.webp', width: 700, height: 840, href: VS_COMPUTER_HREF, onLink: e => startGame(e, VS_COMPUTER_HREF) },
              { label: 'Solo Practice', src: '/art/tile-mouse.webp', width: 700, height: 840, href: '/game?mode=solo', onLink: e => startGame(e, '/game?mode=solo') },
              RULESET_CHOICE
                ? { label: 'Pass & Play', src: '/art/tile-monkeys.webp', width: 700, height: 840, center: true, onSelect: () => go('pass') }
                : { label: 'Pass & Play', src: '/art/tile-monkeys.webp', width: 700, height: 840, center: true, href: PASS_AND_PLAY_HREF, onLink: e => startGame(e, PASS_AND_PLAY_HREF) },
            ]} />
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

      {joining && <JoinDialog code={joinCode} onCode={setJoinCode} onSubmit={joinRoom} onClose={() => setJoining(false)} />}
      {pendingHref && <PinyinNotice confirmLabel="Start Game" onConfirm={confirmStart} onCancel={() => setPendingHref(null)} />}
      {sheet === 'howto' && <HowToPlaySheet onClose={() => setSheet(null)} />}
      {sheet === 'settings' && <SettingsSheet onClose={() => setSheet(null)} />}
    </main>
  );
}
