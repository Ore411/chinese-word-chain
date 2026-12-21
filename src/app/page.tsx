'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import MenuMusic, { setMusicMuted, useMusicMuted } from '@/components/MenuMusic';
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
  useEffect(() => { prepareGameStart(); }, []);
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
            <div className={styles.panel}>
              <h2 className={styles.panelTitle}>Training</h2>
              <p className={styles.panelHint}>Play offline, no connection needed.</p>
              <div className={styles.rows}>
                <button type="button" className={styles.row} onClick={() => go('computer')}>
                  <RowIcon><rect x="5" y="8" width="14" height="10" rx="3" /><path d="M12 8V4M9 13h.01M15 13h.01" /></RowIcon>
                  <span><span className={styles.rowTitle}>Play vs Computer</span><span className={styles.rowText}>Choose the vocabulary level</span></span>
                </button>
                <Link href="/game?mode=solo" className={styles.row} onClick={() => { playTileClick(); playGameStart(); }}>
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
                    onClick={() => { playTileClick(); playGameStart(); }}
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
              <Link className={styles.start} href={`/game?mode=pass-and-play&time=${time}&chainMode=${chainMode}`} onClick={() => { playTileClick(); playGameStart(); }}>Start</Link>
            </div>
          )}
        </div>
      </div>

      {sheet === 'howto' && <HowToPlaySheet onClose={() => setSheet(null)} />}
      {sheet === 'settings' && <SettingsSheet onClose={() => setSheet(null)} />}
    </main>
  );
}
