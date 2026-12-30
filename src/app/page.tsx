'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import MenuMusic from '@/components/MenuMusic';
import MenuTeaCup from '@/components/menu/MenuTeaCup';
import ModeTiles, { chainModeDescription } from '@/components/ModeTiles';
import { groups, groupNames, levels, levelText } from '@/lib/difficulty';
import { DEFAULT_TARGET_SCORE } from '@/lib/matchGoal';
import PinyinNotice, { isPinyinNoticeHidden } from '@/components/PinyinNotice';
import HowToPlayDialog from '@/components/menu/HowToPlayDialog';
import SettingsDialog from '@/components/menu/SettingsDialog';
import { getOrCreateClientId, PARTYKIT_HOST } from '@/hooks/useMultiplayerGame';
import { isCompleteRoomCode } from '@/lib/roomCode';
import { requestRoom } from '@/lib/roomRequest';
import { invitationPath, ROOM_MESSAGES } from '@/lib/roomProtocol';
import JoinRoomDialog from '@/components/menu/JoinRoomDialog';
import { TeahouseDialog, TeahouseButton, TeahouseIcon, TeahouseMenuSign, TeahouseTileShelf, useMenuTurn, type TileShelfItem } from '@/components/teahouse';
import type { ChainMode } from '@/lib/gameRules';
import { closeWelcome, isWelcomeOpen, replayWelcome, subscribeWelcome } from '@/lib/academy/newcomer';
import { RULESET_CHOICE } from '@/lib/features';
import { keepPictures } from '@/lib/pictures';
import { SITE_ORIGIN } from '@/lib/site';
import { playTileClick, playGameStart, prepareGameStart } from '@/lib/sound';
import plaque from '@/components/teahouse/backPlaque.module.css';
import styles from './menu.module.css';
import { GAME_NAME, GAME_NAME_ZH, GAME_TAGLINE, GAME_LOGO } from '@/lib/brand';
import { SIGN_TITLES, type SignTitlePart } from '@/lib/signTitle';

// Only new players see the welcome, so only they fetch it. If it cannot be fetched, the menu simply goes on without it.
const Onboarding = dynamic(() => import('@/components/academy/Onboarding').catch(() => ({ default: () => null })), { ssr: false });

type View = 'main' | 'online' | 'training' | 'computer' | 'pass';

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
      <p className={styles.rulesLine}>First to {DEFAULT_TARGET_SCORE} or last standing · 3 lives · 30s</p>
      <Link className={styles.start} href={href} onClick={onStart}>Start Game</Link>
    </div>
  );
}

// ── Sheets ────────────────────────────────────────────────────────────────────

// Without the ruleset choice both modes start straight away with the Standard ruleset
const VS_COMPUTER_HREF = '/game?mode=vs-computer&submode=lives&time=30&chainMode=learner';
const PASS_AND_PLAY_HREF = '/game?mode=pass-and-play&time=30&chainMode=learner';

// ── The three menus with three tiles on the shelf (UI-05) ─────────────────────────────────────

/** A menu of the shelf: the writing of the sign (title and Chinese line) and its three tiles. `depth` decides the direction of the turn. */
interface StageMenu {
  key: 'main' | 'online' | 'training';
  depth: number;
  label: string;
  title: string;
  /** The title as written pieces (ivory and gold), as SIGN_TITLES has them */
  parts: readonly SignTitlePart[];
  chinese: string;
  tiles: [TileShelfItem, TileShelfItem, TileShelfItem];
}

/** Pictures of the menus behind the main menu, loaded and decoded while it is shown so that the turn never waits for a picture; and its own, for the way back */
const BACK_PICTURES = ['/art/tile-lion-gold.webp', '/art/tile-ox.webp', '/art/tile-horse.webp', '/art/tile-tiger.webp', '/art/tile-mouse.webp', '/art/tile-monkeys.webp'];
const MAIN_PICTURES = ['/art/tile-dragon-gold.webp', '/art/tile-bamboo-panda.webp', '/art/teahouse/turtle-scroll.webp'];

// ── Page ──────────────────────────────────────────────────────────────────────

// A request belongs to one dialog. Cancelling it must not redirect the next one.
function usePrivateRoom() {
  const router = useRouter();
  const [joining, setJoining] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [roomBusy, setRoomBusy] = useState(false);
  const [roomError, setRoomError] = useState('');
  const pendingRoom = useRef<AbortController | null>(null);
  useEffect(() => () => pendingRoom.current?.abort(), []);
  const closeRoom = () => {
    pendingRoom.current?.abort();
    pendingRoom.current = null;
    setJoining(false);
    setJoinCode('');
    setRoomBusy(false);
    setRoomError('');
  };
  const openRoom = async (create: boolean) => {
    if (pendingRoom.current || (!create && !isCompleteRoomCode(joinCode))) return;
    playTileClick();
    const controller = new AbortController();
    pendingRoom.current = controller;
    setRoomBusy(true);
    setRoomError('');
    const timer = window.setTimeout(() => controller.abort(), 15000);
    try {
      const result = await requestRoom(PARTYKIT_HOST, create ? {createFor: getOrCreateClientId()} : {code: joinCode}, controller.signal);
      if (pendingRoom.current !== controller) return;
      if (typeof result === 'string') setRoomError(result);
      else {
        router.push(invitationPath(result));
        return;
      }
    } catch {
      if (pendingRoom.current !== controller) return;
      setRoomError(create ? ROOM_MESSAGES.create : ROOM_MESSAGES.offline);
    } finally {
      clearTimeout(timer);
    }
    pendingRoom.current = null;
    setRoomBusy(false);
  };
  const joinRoom = () => { if (isCompleteRoomCode(joinCode)) void openRoom(false); };

  return { joining, setJoining, joinCode, setJoinCode, roomBusy, roomError, setRoomError, openRoom, closeRoom, joinRoom };
}

export default function Home() {
  const router = useRouter();
  const [trainingLevel, setTrainingLevel] = useState('');
  const preference = trainingLevel ? '&vocabulary=' + trainingLevel : '';
  const [view, setView] = useState<View>('main');
  useEffect(() => { prepareGameStart(); }, []);
  const [sheet, setSheet] = useState<'howto' | 'settings' | null>(null);
  const { joining, setJoining, joinCode, setJoinCode, roomBusy, roomError, setRoomError, openRoom, closeRoom, joinRoom } = usePrivateRoom();
  const [chainMode, setChainMode] = useState<ChainMode>('learner');
  // Start Game tapped while the Pinyin reminder is still on: wait for the player's answer
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  // The welcome for new players (once per device; the Academy can show it again)
  const welcome = useSyncExternalStore(subscribeWelcome, isWelcomeOpen, () => false);

  useEffect(() => { keepPictures([...BACK_PICTURES, ...MAIN_PICTURES]); }, []);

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

  const mainMenu: StageMenu = {
    key: 'main', depth: 0, label: 'Main menu', title: SIGN_TITLES.main.title, parts: SIGN_TITLES.main.parts, chinese: GAME_NAME_ZH,
    tiles: [
      { label: 'Play Online', src: '/art/tile-dragon-gold.webp', width: 700, height: 939, onSelect: () => go('online') },
      { label: 'Training', src: '/art/tile-bamboo-panda.webp', width: 700, height: 958, onSelect: () => go('training') },
      { label: 'My Vocabulary', src: '/art/teahouse/turtle-scroll.webp', width: 700, height: 1007, href: '/vocabulary', onLink: () => playTileClick() },
    ],
  };
  const onlineMenu: StageMenu = {
    key: 'online', depth: 1, label: 'Play Online', title: SIGN_TITLES.online.title, parts: SIGN_TITLES.online.parts, chinese: '在线对战',
    tiles: [
      { label: 'Create Room', src: '/art/tile-lion-gold.webp', width: 700, height: 951, onSelect: () => void openRoom(true) },
      { label: 'Join Room', src: '/art/tile-ox.webp', width: 700, height: 952, onSelect: () => { playTileClick(); setJoining(true); } },
      { label: 'Quick Match', src: '/art/tile-horse.webp', width: 700, height: 932, onSelect: () => { playTileClick(); router.push('/room/quick'); } },
    ],
  };
  const trainingMenu: StageMenu = {
    key: 'training', depth: 1, label: 'Training', title: SIGN_TITLES.training.title, parts: SIGN_TITLES.training.parts, chinese: '练习模式',
    tiles: [
      RULESET_CHOICE
        ? { label: 'Play vs Computer', src: '/art/tile-tiger.webp', width: 700, height: 840, onSelect: () => go('computer') }
        : { label: 'Play vs Computer', src: '/art/tile-tiger.webp', width: 700, height: 840, href: VS_COMPUTER_HREF + preference, onLink: e => startGame(e, VS_COMPUTER_HREF + preference) },
      { label: 'Solo Practice', src: '/art/tile-mouse.webp', width: 700, height: 840, href: '/game?mode=solo' + preference, onLink: e => startGame(e, '/game?mode=solo' + preference) },
      RULESET_CHOICE
        ? { label: 'Pass & Play', src: '/art/tile-monkeys.webp', width: 700, height: 840, onSelect: () => go('pass') }
        : { label: 'Pass & Play', src: '/art/tile-monkeys.webp', width: 700, height: 840, href: PASS_AND_PLAY_HREF + preference, onLink: e => startGame(e, PASS_AND_PLAY_HREF + preference) },
    ],
  };
  const stageTarget = view === 'main' ? mainMenu : view === 'online' ? onlineMenu : view === 'training' ? trainingMenu : null;
  const slotsRef = useRef<HTMLDivElement | null>(null);
  const turn = useMenuTurn<StageMenu>(stageTarget, slotsRef);
  // While a turn runs, the tiles on screen come from the menu that was asked for earlier; the handlers are always the current ones
  const fresh = (m: StageMenu | null) => (m && stageTarget && m.key === stageTarget.key ? stageTarget : m);
  const front = fresh(turn.shown) ?? stageTarget;
  const incoming = fresh(turn.incoming);
  const signMenu = fresh(turn.sign) ?? stageTarget;

  return (
    <main className={styles.scene} data-stage={stageTarget ? '' : undefined}>
      {SITE_ORIGIN && <link rel="canonical" href={`${SITE_ORIGIN}/`} />}{/* React puts it into the head, only while the main menu is shown */}
      {/* A decoration on the table to the right (UI-21), part of the stage that the three menus share (main menu, Play Online, Training): it stays mounted and in place across the turns; its steam goes on through the turns (UI-24) and stops only behind a dialog */}
      <MenuTeaCup shown={!!stageTarget} active={!!stageTarget && !sheet && !joining && !pendingHref && !welcome} />
      <div className={`${styles.menu} ${stageTarget ? styles.menuStage : ''}`}>
        <div className={styles.topbar}>
          {/* The back plaque stays in the page and fades in and out (nothing is added or removed, so nothing moves); it is out of reach while it is hidden */}
          <div className={styles.topbarBack} data-away={view === 'main' || undefined} inert={view === 'main' || undefined} aria-hidden={view === 'main' || undefined}>
            <TeahouseButton variant="secondary" size="sm" className={plaque.backPlaque} onClick={back}>
              <TeahouseIcon name="back" size={20} />
              {view === 'computer' || view === 'pass' ? 'Training' : 'Main menu'}
            </TeahouseButton>
          </div>
          {view==='training' && <label className={styles.trainingLevel}>
            <span>Vocabulary</span>
            <select aria-label="Training vocabulary" value={trainingLevel} onChange={e=>setTrainingLevel(e.target.value)}>
              <option value="">All Levels</option>
              {groups.map(group=><option key={group} value={group}>{groupNames[group]}</option>)}
              <optgroup label="Estimated HSK">
                {levels.map(level=><option key={level} value={level}>{levelText(level)}</option>)}
              </optgroup>
            </select>
          </label>}
          <MenuMusic />
        </div>

        {/* UI-05: the three menus (main, Play Online, Training) share the new sign and the shelf. Only the two setup pages (kept for the ruleset choice, off today) still use the earlier sign. */}
        <div className={`${styles.signWrap} ${stageTarget ? styles.signMain : view === 'computer' || view === 'pass' ? styles.signCompact : styles.signTraining}`}>
          {signMenu ? (
            <TeahouseMenuSign title={signMenu.title} chinese={signMenu.chinese} logo={GAME_LOGO} parts={signMenu.parts} />
          ) : (
            <>
              <Image src="/art/menu-sign.webp" alt="" width={1100} height={564} priority unoptimized className={styles.signImage} />
              <Image src={GAME_LOGO} alt="" width={720} height={720} priority unoptimized className={styles.signEmblem} />
              <div className={styles.signText}>
                <h1 className={styles.signTitle}>{GAME_NAME}</h1>
                <p className={styles.signSub}>{GAME_TAGLINE}</p>
              </div>
            </>
          )}
        </div>

        {front && (
          <div key="stage" className={styles.view}>
            <div className={styles.mainStage}>
              <TeahouseTileShelf label={front.label} tiles={front.tiles} back={incoming?.tiles ?? null} phase={turn.phase} side={turn.side} dir={turn.dir} bare slotsRef={slotsRef} />
            </div>
            {/* The two buttons belong to the main menu; in the other menus their place stays empty so that nothing moves */}
            <div className={styles.mainActions}>
              <TeahouseButton variant="secondary" fullWidth onClick={() => { playTileClick(); setSheet('howto'); }}>How to Play</TeahouseButton>
              <TeahouseButton variant="secondary" fullWidth onClick={() => { playTileClick(); setSheet('settings'); }}>Settings</TeahouseButton>
            </div>
          </div>
        )}

        {!stageTarget && <div key={view} className={styles.view}>
          {view === 'computer' && (
            <SetupPanel
              title="Play vs Computer"
              hint="Challenge the computer. You have 3 lives."
              chainMode={chainMode}
              onChainMode={setChainMode}
              href={`/game?mode=vs-computer&submode=lives&time=30&chainMode=${chainMode}${preference}`}
              onStart={e => startGame(e, `/game?mode=vs-computer&submode=lives&time=30&chainMode=${chainMode}${preference}`)}
            />
          )}

          {view === 'pass' && (
            <SetupPanel
              title="Pass & Play"
              hint="Two players share this device and take turns."
              chainMode={chainMode}
              onChainMode={setChainMode}
              href={`/game?mode=pass-and-play&time=30&chainMode=${chainMode}${preference}`}
              onStart={e => startGame(e, `/game?mode=pass-and-play&time=30&chainMode=${chainMode}${preference}`)}
            />
          )}
        </div>}
      </div>

      {joining && <JoinRoomDialog code={joinCode} onCode={value => { setJoinCode(value); setRoomError(''); }} onSubmit={joinRoom} onClose={closeRoom} busy={roomBusy} error={roomError} />}
      {!joining && (roomBusy || roomError) && <TeahouseDialog open corners title="Create Room" onClose={closeRoom}
        description={roomError || 'Finding a table…'}
        actions={<>
          {roomError && <TeahouseButton fullWidth onClick={() => void openRoom(true)}>Try again</TeahouseButton>}
          <TeahouseButton fullWidth variant="secondary" onClick={closeRoom}>Back</TeahouseButton>
        </>}
      />}
      {pendingHref && <PinyinNotice local confirmLabel="Start Game" onConfirm={confirmStart} onCancel={() => setPendingHref(null)} />}
      {sheet === 'howto' && <HowToPlayDialog onClose={() => setSheet(null)} onReplayWelcome={() => { playTileClick(); setSheet(null); replayWelcome(); }} />}
      {welcome && !sheet && !joining && !pendingHref && <Onboarding onClose={closeWelcome} onMenu={menu => { closeWelcome(); setView(menu); }} />}
      {sheet === 'settings' && <SettingsDialog onClose={() => setSheet(null)} />}
    </main>
  );
}
