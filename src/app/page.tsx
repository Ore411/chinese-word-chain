'use client';

import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Teacup from '@/components/Teacup';
import MenuMusic, { setMusicMuted, useMusicMuted } from '@/components/MenuMusic';
import { playTileClick } from '@/lib/sound';
import styles from './menu.module.css';

type View = 'main' | 'online' | 'training' | 'computer' | 'pass';

function randomRoomId() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

// ── Illustrations on the tiles ────────────────────────────────────────────────

function DragonArt() {
  return (
    <svg className={styles.art} viewBox="0 0 120 130" aria-hidden="true">
      <path d="M92 18c-30-8-62 6-60 28 2 22 46 14 44 40-2 24-38 22-52 12" fill="none" stroke="#a3261f" strokeWidth="11" strokeLinecap="round" />
      <path d="M92 18c-30-8-62 6-60 28 2 22 46 14 44 40-2 24-38 22-52 12" fill="none" stroke="#d5584a" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="1 9" />
      <path d="M86 12c10-6 22-2 24 8-8 2-14 2-20 0 2 6-2 12-8 10-4-8-2-16 4-18Z" fill="#a3261f" />
      <circle cx="96" cy="16" r="2.2" fill="#fbe9d0" />
      <path d="M92 6l-6-8m16 8 4-8" stroke="#a3261f" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M36 112c-10-2-18 2-22 8 10 2 18 2 24-2" fill="#a3261f" />
      <path d="M30 48l-12-4m14 22-14 2" stroke="#a3261f" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

function BambooArt() {
  return (
    <svg className={styles.art} viewBox="0 0 120 130" aria-hidden="true">
      <g fill="#2f6e49">
        <rect x="50" y="4" width="9" height="122" rx="4" />
        <rect x="68" y="20" width="8" height="106" rx="4" fill="#3a8057" />
      </g>
      <g stroke="#1b4a30" strokeWidth="2.4" strokeLinecap="round">
        <path d="M49 38h11M49 74h11M49 108h11M67 54h10M67 92h10" />
      </g>
      <g fill="#3f8a5a" stroke="#1b4a30" strokeWidth="1">
        <path d="M59 40C80 34 100 40 112 54 94 56 74 52 59 40Z" />
        <path d="M59 76C80 70 98 78 108 92 92 92 72 88 59 76Z" />
        <path d="M50 52C32 44 14 48 6 62 22 66 40 64 50 52Z" />
        <path d="M50 92C34 86 18 92 10 104 26 106 42 104 50 92Z" />
        <path d="M60 22C74 10 92 8 104 16 90 26 74 28 60 22Z" />
      </g>
    </svg>
  );
}

function BookArt() {
  return (
    <svg className={styles.art} viewBox="0 0 64 48" fill="none" stroke="#1d4a35" strokeWidth="3" strokeLinejoin="round" aria-hidden="true">
      <path d="M32 10C24 4 12 4 4 6v34c8-2 20-2 28 4 8-6 20-6 28-4V6c-8-2-20-2-28 4Z" fill="#f7efdc" />
      <path d="M32 10v34" />
      <path d="M12 16c5-1 10 0 15 2m-15 8c5-1 10 0 15 2m25-12c-5-1-10 0-15 2m15 8c-5-1-10 0-15 2" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function RowIcon({ children }: { children: ReactNode }) {
  return (
    <svg className={styles.rowIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

// ── Pieces shared by the sub pages ────────────────────────────────────────────

const TIME_OPTIONS = [{ value: 15, label: '15 sec' }, { value: 30, label: '30 sec' }, { value: 60, label: '1 min' }] as const;

const COMPUTER_LEVELS = [
  { value: null, label: 'All words' },
  ...[1, 2, 3, 4, 5, 6].map(n => ({ value: n, label: `HSK ${n}` })),
] as { value: number | null; label: string }[];

const VS_SUBMODES = [
  { id: 'first-to-x', title: 'First to 50', titleZh: '先得50分', desc: 'Race to 50 points.' },
  { id: 'fixed-rounds', title: '10 Rounds', titleZh: '10回合', desc: 'Each player takes 10 turns.' },
  { id: 'lives', title: '3 Lives', titleZh: '三条命', desc: 'You have 3 lives.' },
];

function Chips<T extends string | number | null>({ label, options, value, onChange }: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <>
      <p className={styles.optionLabel}>{label}</p>
      <div className={styles.chips}>
        {options.map(o => (
          <button
            key={String(o.value)}
            type="button"
            className={`${styles.chip} ${o.value === value ? styles.chipOn : ''}`}
            onClick={() => { playTileClick(); onChange(o.value); }}
          >
            {o.label}
          </button>
        ))}
      </div>
    </>
  );
}

function ChainModePicker({ value, onChange }: { value: 'learner' | 'advanced'; onChange: (v: 'learner' | 'advanced') => void }) {
  return (
    <>
      <Chips label="Chain mode" options={[{ value: 'learner', label: 'Learner' }, { value: 'advanced', label: 'Advanced' }]} value={value} onChange={onChange} />
      <p className={styles.panelHint} style={{ marginTop: 8, textAlign: 'left' }}>
        {value === 'advanced' ? 'Exact character only: no sound matches.' : 'Sound matches are accepted too.'}
      </p>
    </>
  );
}

// ── Sheets ────────────────────────────────────────────────────────────────────

const CONNECTIONS = [
  { label: 'Exact character', example: '中国 → 国家', points: '+10' },
  { label: 'Same sound (tone-free)', example: '历史 → 世界', points: '+8' },
  { label: 'Same final, related initial', example: '爬山 → 三文治', points: '+6' },
  { label: 'Same initial, similar final', example: '山 → 上', points: '+5' },
  { label: 'Related sound family', example: '亡 → 环境', points: '+3' },
  { label: 'Musical rhyme (ui ↔ ei)', example: '机会 → 危险', points: '+2' },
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
        Each word must connect to the previous one: by the <b>same last character</b> or by a <b>similar sound</b>. The faster you answer, the higher your score multiplier, up to 2.0×.
      </p>
      <p className={styles.panelHint} style={{ textAlign: 'left' }}>Example: 中国 → 国家 → 家人 → 人口</p>
      {CONNECTIONS.map(c => (
        <div key={c.label} className={styles.switchRow} style={{ fontSize: 15 }}>
          <span>{c.label}<br /><small style={{ color: '#b9a588' }}>{c.example}</small></span>
          <b style={{ color: '#e0b36b' }}>{c.points}</b>
        </div>
      ))}
      <p className={styles.credit}>Length bonus: 3 characters +2 · 4 characters +4 · 5+ characters +6. Chengyu (四字成语): +5. Three missed turns eliminate you online, and each timeout costs 5 points.</p>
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
      <p className={styles.credit}>Music: “A Peaceful Morning” by kaazoom, via Pixabay. Dictionary: CC-CEDICT.</p>
    </Sheet>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function Home() {
  const router = useRouter();
  const [view, setView] = useState<View>('main');
  const [sheet, setSheet] = useState<'howto' | 'settings' | null>(null);
  const [joining, setJoining] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [level, setLevel] = useState<number | null>(null);
  const [time, setTime] = useState(30);
  const [chainMode, setChainMode] = useState<'learner' | 'advanced'>('learner');

  const go = (next: View) => { playTileClick(); setView(next); };
  const back = () => go(view === 'computer' || view === 'pass' ? 'training' : 'main');

  const joinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinCode.length === 4) { playTileClick(); router.push(`/room/${joinCode}`); }
  };

  const timeOptions = TIME_OPTIONS.map(t => ({ value: t.value as number, label: t.label }));

  return (
    <main className={styles.scene}>
      <div className={styles.table} />
      <div className={styles.lantern} aria-hidden="true" />
      <Teacup className={styles.cup} />

      <div className={styles.menu}>
        <div className={styles.topbar}>
          {view === 'main' ? <span /> : (
            <button type="button" className={styles.backButton} onClick={back} aria-label="Back">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 4 7 12l8 8" /></svg>
              {view === 'computer' || view === 'pass' ? 'Training' : 'Main menu'}
            </button>
          )}
          <MenuMusic />
        </div>

        <div className={styles.signWrap}>
          <span className={`${styles.chain} ${styles.chainLeft}`} />
          <span className={`${styles.chain} ${styles.chainRight}`} />
          <div className={styles.sign}>
            <span className={styles.seal} aria-hidden="true">词语</span>
            <h1 className={styles.signTitle}>茶馆接龙</h1>
            <p className={styles.signSub}>Chinese Word Chain</p>
          </div>
        </div>

        <div key={view} className={styles.view}>
          {view === 'main' && (
            <>
              <div className={styles.tiles}>
                <button type="button" className={`${styles.tile} ${styles.tileLeft}`} onClick={() => go('online')}>
                  <DragonArt />
                  <span className={styles.tileLabel}>Play Online</span>
                  <span className={styles.tileSub}>联机对战</span>
                </button>
                <button type="button" className={`${styles.tile} ${styles.tileRight}`} onClick={() => go('training')}>
                  <BambooArt />
                  <span className={styles.tileLabel}>Training</span>
                  <span className={styles.tileSub}>练习</span>
                </button>
              </div>
              <Link href="/vocabulary" className={`${styles.tile} ${styles.vocab}`} onClick={() => playTileClick()}>
                <BookArt />
                <span className={styles.tileLabel}>My Vocabulary</span>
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
            <div className={styles.panel}>
              <h2 className={styles.panelTitle}>Training</h2>
              <p className={styles.panelHint}>Play offline, no connection needed.</p>
              <div className={styles.rows}>
                <button type="button" className={styles.row} onClick={() => go('computer')}>
                  <RowIcon><rect x="5" y="8" width="14" height="10" rx="3" /><path d="M12 8V4M9 13h.01M15 13h.01" /></RowIcon>
                  <span><span className={styles.rowTitle}>Play vs Computer</span><span className={styles.rowText}>Choose the vocabulary level</span></span>
                </button>
                <Link href="/game?mode=solo" className={styles.row} onClick={() => playTileClick()}>
                  <RowIcon><circle cx="12" cy="8" r="3.5" /><path d="M5 20c0-4 3-6 7-6s7 2 7 6" /></RowIcon>
                  <span><span className={styles.rowTitle}>Solo Practice</span><span className={styles.rowText}>Build the longest chain, no time limit</span></span>
                </Link>
                <button type="button" className={styles.row} onClick={() => go('pass')}>
                  <RowIcon><circle cx="9" cy="9" r="3" /><circle cx="17" cy="10" r="2.4" /><path d="M3 19c0-3.5 3-5.5 6-5.5s6 2 6 5.5" /></RowIcon>
                  <span><span className={styles.rowTitle}>Pass &amp; Play</span><span className={styles.rowText}>Two players, one device</span></span>
                </button>
              </div>
            </div>
          )}

          {view === 'computer' && (
            <div className={styles.panel}>
              <h2 className={styles.panelTitle}>Play vs Computer</h2>
              <Chips label="Computer vocabulary" options={COMPUTER_LEVELS} value={level} onChange={setLevel} />
              <p className={styles.panelHint} style={{ marginTop: 8, textAlign: 'left' }}>
                {level === null ? 'The computer may use any word.' : `The computer uses words up to HSK ${level}.`}
              </p>
              <Chips label="Time per turn" options={timeOptions} value={time} onChange={setTime} />
              <ChainModePicker value={chainMode} onChange={setChainMode} />
              <p className={styles.optionLabel}>Start</p>
              <div className={styles.rows}>
                {VS_SUBMODES.map(s => (
                  <Link
                    key={s.id}
                    className={styles.row}
                    onClick={() => playTileClick()}
                    href={`/game?mode=vs-computer&submode=${s.id}${level != null ? `&level=${level}` : ''}&time=${time}&chainMode=${chainMode}`}
                  >
                    <span><span className={styles.rowTitle}>{s.title} <small style={{ color: '#6b5a3e' }}>{s.titleZh}</small></span><span className={styles.rowText}>{s.desc}</span></span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {view === 'pass' && (
            <div className={styles.panel}>
              <h2 className={styles.panelTitle}>Pass &amp; Play</h2>
              <p className={styles.panelHint}>Two players share this device and take turns.</p>
              <Chips label="Time per turn" options={timeOptions} value={time} onChange={setTime} />
              <ChainModePicker value={chainMode} onChange={setChainMode} />
              <Link className={styles.start} href={`/game?mode=pass-and-play&time=${time}&chainMode=${chainMode}`} onClick={() => playTileClick()}>Start</Link>
            </div>
          )}
        </div>
      </div>

      {sheet === 'howto' && <HowToPlaySheet onClose={() => setSheet(null)} />}
      {sheet === 'settings' && <SettingsSheet onClose={() => setSheet(null)} />}
    </main>
  );
}
