'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import MenuMusic from '@/components/MenuMusic';
import ModeTiles, { chainModeDescription } from '@/components/ModeTiles';
import PinyinNotice, { isPinyinNoticeHidden } from '@/components/PinyinNotice';
import HowToPlayDialog from '@/components/menu/HowToPlayDialog';
import SettingsDialog from '@/components/menu/SettingsDialog';
import JoinRoomDialog from '@/components/menu/JoinRoomDialog';
import { TeahouseButton, TeahouseIcon } from '@/components/teahouse';
import type { ChainMode } from '@/lib/gameRules';
import { RULESET_CHOICE } from '@/lib/features';
import { playTileClick, playGameStart, prepareGameStart } from '@/lib/sound';
import styles from './menu.module.css';
import { GAME_NAME, GAME_TAGLINE, GAME_LOGO } from '@/lib/brand';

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

  const joinRoom = () => {
    if (joinCode.length === 4) { playTileClick(); router.push(`/room/${joinCode}`); }
  };

  return (
    <main className={styles.scene}>
      <div className={`${styles.menu} ${view === 'main' ? styles.menuMain : ''}`}>
        <div className={styles.topbar}>
          {view === 'main' ? <span /> : (
            <TeahouseButton variant="secondary" size="sm" className={styles.backPlaque} onClick={back}>
              <TeahouseIcon name="back" size={20} />
              {view === 'computer' || view === 'pass' ? 'Training' : 'Main menu'}
            </TeahouseButton>
          )}
          <MenuMusic />
        </div>

        <div className={`${styles.signWrap} ${view === 'computer' || view === 'pass' ? styles.signCompact : view === 'training' || view === 'online' ? styles.signTraining : ''}`}>
          <Image src="/art/menu-sign.webp" alt="" width={1100} height={564} priority unoptimized className={styles.signImage} />
          <Image src={GAME_LOGO} alt="" width={720} height={720} priority unoptimized className={styles.signEmblem} />
          <div className={styles.signText}>
            <h1 className={styles.signTitle}>{GAME_NAME}</h1>
            <p className={styles.signSub}>{GAME_TAGLINE}</p>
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
              <div className={styles.mainActions}>
                <TeahouseButton variant="secondary" fullWidth onClick={() => { playTileClick(); setSheet('howto'); }}>How to Play</TeahouseButton>
                <TeahouseButton variant="secondary" fullWidth onClick={() => { playTileClick(); setSheet('settings'); }}>Settings</TeahouseButton>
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

      {joining && <JoinRoomDialog code={joinCode} onCode={setJoinCode} onSubmit={joinRoom} onClose={() => setJoining(false)} />}
      {pendingHref && <PinyinNotice confirmLabel="Start Game" onConfirm={confirmStart} onCancel={() => setPendingHref(null)} />}
      {sheet === 'howto' && <HowToPlayDialog onClose={() => setSheet(null)} />}
      {sheet === 'settings' && <SettingsDialog onClose={() => setSheet(null)} />}
    </main>
  );
}
