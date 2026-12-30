'use client';

import JoinRoomDialog from '@/components/menu/JoinRoomDialog';
import { isCompleteRoomCode, normalizeRoomCode, roomCodeProblem } from '@/lib/roomCode';
import HowToPlayDialog from '@/components/menu/HowToPlayDialog';
import Onboarding from '@/components/academy/Onboarding';
import KeyboardTip from '@/components/KeyboardTip';
import { DEFAULT_TARGET_SCORE } from '@/lib/matchGoal';
import LinkCards from '@/components/academy/LinkCards';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  TeahouseScreen, TeahousePanel, TeahouseButton, TeahouseInput, TeahouseCodeInput, TeahouseSeats, TeahouseDialog, TeahouseConfirmDialog, TeahouseNotification, TeahousePlayerRow,
  TeahouseStat, TeahouseProgress, TeahouseEmptyState, TeahouseCheckbox, TeahouseToggle, TeahouseChoices, TeahouseSlider, TeahouseTileRow, TeahouseIcon, MahjongTile, MahjongMat, TeahouseMenuSign, TeahouseTileShelf, HangingSign,
} from '@/components/teahouse';
import KeepWordsDialog from '@/components/results/KeepWordsDialog';
import { ScorePopupView } from '@/components/ScorePopup';
import { ContinuationRule } from '@/components/TeahouseTable';
import WordHistory from '@/components/WordHistory';
import { buildHistory } from '@/lib/wordHistory';
import { continuationHint } from '@/lib/continuation';
import styles from './designSystemPreview.module.css';
import { GAME_NAME, GAME_NAME_PARTS, GAME_NAME_ZH, GAME_LOGO } from '@/lib/brand';
import { SIGN_TITLES, VOCABULARY_SIGN_ZH } from '@/lib/signTitle';

const COLOURS: { group: string; names: string[] }[] = [
  { group: 'Wood', names: ['--tea-wood-950', '--tea-wood-900', '--tea-wood-800', '--tea-wood-700', '--tea-wood-600'] },
  { group: 'Antique gold', names: ['--tea-gold-700', '--tea-gold-600', '--tea-gold-500', '--tea-gold-400', '--tea-gold-300', '--tea-gold-200'] },
  { group: 'Ivory and parchment', names: ['--tea-ivory', '--tea-ivory-bright', '--tea-parchment-top', '--tea-parchment-bottom', '--tea-ink', '--tea-ink-soft', '--tea-muted'] },
  { group: 'Jade', names: ['--tea-jade-900', '--tea-jade-800', '--tea-jade-700', '--tea-jade-600', '--tea-jade-500', '--tea-jade-400'] },
  { group: 'Cinnabar', names: ['--tea-cinnabar-800', '--tea-cinnabar-700', '--tea-cinnabar-600', '--tea-cinnabar-300'] },
];
const TYPE = [
  ['--tea-text-display', 'Display 44', '蛮多接龙'], ['--tea-text-3xl', 'Heading 32', 'Chinese Word Chain'], ['--tea-text-2xl', 'Title 26', 'Play vs Computer'],
  ['--tea-text-xl', 'Section 22', 'Similar Sound · 火车'], ['--tea-text-lg', 'Large 18', 'Type a Chinese word…'], ['--tea-text-md', 'Body 16', 'Each word must start with a character that connects.'],
  ['--tea-text-sm', 'Small 14', 'Hold the globe key to switch keyboards'], ['--tea-text-xs', 'Caption 12', 'host · you · 3 lives'],
];
const RADII = ['--tea-radius-sm', '--tea-radius-md', '--tea-radius-lg', '--tea-radius-xl'];
const SHADOWS = ['--tea-shadow-raised', '--tea-shadow-panel', '--tea-shadow-dialog', '--tea-shadow-gold-glow'];

function Swatch({ name }: { name: string }) {
  return (
    <div className={styles.swatch}>
      <span className={styles.chip} style={{ background: `var(${name})` }} />
      <span className={styles.swatchText}>
        <b>{name.replace('--tea-', '')}</b>
        {/* the resolved value is read from the live CSS variable, so this page can never disagree with tokens.css */}
        <span ref={el => { if (el) el.textContent = getComputedStyle(el).getPropertyValue(name).trim(); }} />
      </span>
    </div>
  );
}

/** The controls the Academy added: plates to choose from, a slider, a row with a tile, and the wide dialog */
function AcademyPieces() {
  const [mode, setMode] = useState('solo');
  const [answer, setAnswer] = useState<string | null>('国家');
  const [seconds, setSeconds] = useState(25);
  const [wide, setWide] = useState(false);
  const [preview, setPreview] = useState<'welcome' | 'academy' | null>(null);
  const close = () => setPreview(null);
  return (
    <Section title="Academy slides, keyboard, choices and controls" note="Made for the Academy. An answer says right or wrong with an icon and hidden text, not only with its colour.">
      <div className={styles.row}>
        <TeahouseButton size="sm" onClick={() => setPreview('welcome')}>Welcome slides</TeahouseButton>
        <TeahouseButton size="sm" onClick={() => setPreview('academy')}>Academy chapters</TeahouseButton>
      </div>
      {preview === 'academy' && <HowToPlayDialog onClose={close} onReplayWelcome={() => setPreview('welcome')} />}
      {preview === 'welcome' && <Onboarding onClose={close} onMenu={close} />}
      <TeahousePanel variant="parchment" padding="md"><KeyboardTip /></TeahousePanel>
      <br />
      <TeahouseChoices label="Mode" value={mode} onChange={setMode} options={[{ value: 'solo', label: 'Solo' }, { value: 'pass', label: 'Pass & Play' }, { value: 'online', label: 'Online' }]} />
      <br />
      <TeahouseChoices label="Answer" layout="grid" lang="zh-CN" value={answer} onChange={setAnswer} options={[{ value: '国家', label: '国家', detail: 'guó jiā · country', mark: 'right' }, { value: '朋友', label: '朋友', detail: 'péng you · friend', mark: 'wrong' }, { value: '你好', label: '你好', detail: 'nǐ hǎo · hello' }]} />
      <br />
      <TeahouseSlider label="Time left" min={1} max={30} value={seconds} onChange={setSeconds} valueText={`${seconds} seconds`} />
      <TeahouseTileRow tile="接" title="Matching Rules" text="Every way two words connect" onClick={() => setWide(true)} />
      <TeahouseDialog open={wide} onClose={() => setWide(false)} size="wide" scrollContent title="A wide dialog" description="Up to 820 px, for a room of its own." actions={<TeahouseButton onClick={() => setWide(false)}>Close</TeahouseButton>} />
    </Section>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <TeahousePanel variant="translucent" padding="lg">
      <h2 className={styles.heading}>{title}</h2>
      {note && <p className={styles.note}>{note}</p>}
      {children}
    </TeahousePanel>
  );
}

const KEEP_SAMPLE = [
  { hanzi: '网球', pinyin: 'wǎng qiú', meaning: 'tennis; tennis ball', hskLevel: null, isStart: false, connection: null },
  { hanzi: '球场', pinyin: 'qiú chǎng', meaning: 'court; field; pitch', hskLevel: null, isStart: false, connection: null },
  { hanzi: '场合', pinyin: 'chǎng hé', meaning: 'occasion; situation', hskLevel: null, isStart: false, connection: null },
  { hanzi: '合理', pinyin: 'hé lǐ', meaning: 'rational; reasonable', hskLevel: null, isStart: false, connection: null },
  { hanzi: '理解', pinyin: 'lǐ jiě', meaning: 'to comprehend; to understand', hskLevel: null, isStart: false, connection: null },
  { hanzi: '解决', pinyin: 'jiě jué', meaning: 'to solve; to resolve', hskLevel: null, isStart: false, connection: null },
];

export default function DesignSystemPreview() {
  const [dialog, setDialog] = useState<null | 'confirm' | 'danger' | 'info' | 'sheet' | 'keep' | 'code' | 'code-busy' | 'code-error'>(null);
  const [noticeKey, setNoticeKey] = useState(0);
  const [popup, setPopup] = useState<{ points: number; n: number; chengyuMs?: number | null } | null>(null);
  const [seconds, setSeconds] = useState(30);
  const [checked, setChecked] = useState({ a: true, b: false });
  const [toggles, setToggles] = useState({ music: true, sound: false });
  const [submitted, setSubmitted] = useState('');
  const [typed, setTyped] = useState('');
  const [code, setCode] = useState('00');
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    timer.current = setInterval(() => setSeconds(s => (s <= 0 ? 30 : s - 1)), 700);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, []);

  return (
    <TeahouseScreen title={GAME_NAME} subtitle="Design system · dev preview" backHref="/" backLabel="Back to the main menu" wide>
      <div className={styles.stack}>
        <Section title="Colour palette" note="Every swatch is a live CSS variable from src/design/tokens.css.">
          {COLOURS.map(g => (
            <div key={g.group}>
              <h3 className={styles.sub}>{g.group}</h3>
              <div className={styles.swatches}>{g.names.map(n => <Swatch key={n} name={n} />)}</div>
            </div>
          ))}
        </Section>

        <Section title="Typography" note="One serif stack: Songti SC, Noto Serif SC, STSong, Georgia. Chinese characters are never smaller than 16 px in gameplay.">
          <div className={styles.type}>
            {TYPE.map(([v, label, text]) => (
              <div key={v} className={styles.sample}>
                <span style={{ fontSize: `var(${v})`, lineHeight: 1.15 }} lang="zh-CN">{text}</span>
                <small>{label}</small>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Radii, shadows, sizes">
          <h3 className={styles.sub}>Radii</h3>
          <div className={styles.row}>{RADII.map(r => <div key={r} className={styles.tokenBox}><div className={styles.radiusBox} style={{ borderRadius: `var(${r})` }} />{r.replace('--tea-radius-', '')}</div>)}</div>
          <h3 className={styles.sub}>Shadows</h3>
          <div className={styles.row}>{SHADOWS.map(s => <div key={s} className={styles.tokenBox}><div className={styles.shadowBox} style={{ boxShadow: `var(${s})` }} />{s.replace('--tea-shadow-', '')}</div>)}</div>
          <h3 className={styles.sub}>Control sizes</h3>
          <p className={styles.note}>Primary button 56 px · compact 46 px · icon button 44 px · minimum touch target 44 px · motion 150 / 200 / 300 / 500 ms.</p>
        </Section>

        <Section title="Buttons" note="Jade is the main action, wood is secondary, cinnabar only destroys, gold rewards.">
          <h3 className={styles.sub}>Variants</h3>
          <div className={styles.col}>
            <TeahouseButton fullWidth>Start Game</TeahouseButton>
            <TeahouseButton variant="secondary" fullWidth>Maybe later</TeahouseButton>
            <TeahouseButton variant="danger" fullWidth>Quit game</TeahouseButton>
            <TeahouseButton variant="reward" fullWidth>Claim reward</TeahouseButton>
          </div>
          <h3 className={styles.sub}>Compact and icon</h3>
          <div className={styles.row}>
            <TeahouseButton size="sm">Play Again</TeahouseButton>
            <TeahouseButton size="sm" variant="secondary">Leave</TeahouseButton>
            <TeahouseButton size="sm" variant="danger">Delete</TeahouseButton>
            <TeahouseButton variant="icon" aria-label="Back"><TeahouseIcon name="back" /></TeahouseButton>
            <TeahouseButton variant="icon" aria-label="Sound"><TeahouseIcon name="sound" /></TeahouseButton>
            <TeahouseButton variant="icon" aria-label="Close"><TeahouseIcon name="close" /></TeahouseButton>
          </div>
          <h3 className={styles.sub}>Jade artwork: normal, pressed, disabled (same size in every state)</h3>
          <div className={styles.col}>
            <TeahouseButton fullWidth>Start Game</TeahouseButton>
            <TeahouseButton fullWidth className={styles.forcePressed}>Start Game (pressed)</TeahouseButton>
            <TeahouseButton fullWidth disabled>Start Game (disabled)</TeahouseButton>
          </div>
          <h3 className={styles.sub}>Disabled</h3>
          <div className={styles.row}>
            <TeahouseButton disabled>Waiting for a second player…</TeahouseButton>
            <TeahouseButton variant="secondary" disabled size="sm">Disabled</TeahouseButton>
            <TeahouseButton variant="icon" disabled aria-label="Disabled"><TeahouseIcon name="plus" /></TeahouseButton>
          </div>
          <p className={styles.note} style={{ marginTop: 12 }}>Hover (desktop), pressed and the gold focus ring are live: try the keyboard (Tab).</p>
        </Section>

        <Section title="Panels" note="Wood for main surfaces, translucent wood over the scene (this very panel), parchment for dense reading.">
          <div className={styles.col}>
            <TeahousePanel variant="wood" ornaments padding="lg"><b>Wood panel</b> with ornamental corners. Thick antique gold border and a soft inner edge.</TeahousePanel>
            <TeahousePanel variant="translucent" padding="md">Translucent wood: the score plank above the mat.</TeahousePanel>
            <TeahousePanel variant="parchment" ornaments padding="lg">
              <b>Parchment panel.</b> <span style={{ color: 'var(--tea-ink-soft)' }}>Warm ivory paper for rules, vocabulary lists and anything people read for longer. Text is dark ink.</span>
            </TeahousePanel>
          </div>
        </Section>

        <Section title="Text inputs" note="Chinese input is safe: Enter inside an IME composition does not submit.">
          <div className={styles.col}>
            <TeahouseInput label="Your name" placeholder="Your name" />
            <TeahouseInput label="Filled" defaultValue="小林" />
            <TeahouseInput label="With hint" placeholder="Type a Chinese word…" hint="Switch to the Pinyin keyboard first." />
            <TeahouseInput label="Error" defaultValue="干杯干杯" error="Not found in the dictionary" />
            <TeahouseInput label="Disabled" placeholder="Waiting for Mei Lin…" disabled />
            <TeahouseInput label="Room code" variant="code" inputMode="numeric" placeholder="0042" />
            <TeahouseInput
              label="IME test: type with a Pinyin keyboard and press Enter"
              placeholder="Type a Chinese word…"
              value={typed}
              onChange={e => setTyped(e.target.value)}
              onEnter={() => setSubmitted(typed)}
              hint={submitted ? `Submitted: ${submitted}` : 'Nothing submitted yet'}
              lang="zh-CN"
            />
          </div>
        </Section>

        <AcademyPieces />
        <Section title="The four kinds of link" note="Names, points and colours for every screen (lib/linkCategory, components/academy/LinkCards). On parchment. A tap says the word; the connecting tiles lean towards each other once, not with reduced motion.">
          <TeahousePanel variant="parchment" padding="md"><LinkCards /></TeahousePanel>
        </Section>

        <Section title="Room code tiles" note="Four Mahjong tiles, one real field underneath. Type, paste, delete: the golden tile is where the next digit goes. Letters and extra digits are never cut off, the tiles turn red. Join is only on with exactly four digits.">
          <div className={styles.col}>
            <TeahouseCodeInput label="Room code, 4 digits" invalid={roomCodeProblem(code) !== null} value={code} onChange={raw => setCode(normalizeRoomCode(raw))} />
            <TeahouseButton fullWidth disabled={!isCompleteRoomCode(code)}>Join</TeahouseButton>
          </div>
        </Section>

        <Section title="Vocabulary Review">
          <TeahouseButton href="/dev/results?s=online-long" variant="secondary">Online results with vocabulary scroll</TeahouseButton>
        </Section>

        <Section title="Points popup" note="After your own accepted word: golden number with a dark outline pops up in 0.2 s, sparks at 0.4 s (more from 9 points), drifts up, gone at 1.1 s. A verified Chengyu adds a smaller golden “成语 Chengyu” beside the number: it pops with its own sparks at the last rising pipa tone and fades out with the number. Reduced motion: a plain fade, no sparks. In the game it sits on the score panel, or above the input while the keyboard is open.">
          <div style={{ position: 'relative', height: 120 }}>{popup && <ScorePopupView key={popup.n} points={popup.points} chengyuMs={popup.chengyuMs ?? null} />}</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[1, 5, 8, 9, 10].map(points => (
              <TeahouseButton key={points} size="sm" variant="secondary" onClick={() => setPopup(p => ({ points, n: (p?.n ?? 0) + 1 }))}>+{points}</TeahouseButton>
            ))}
            <TeahouseButton size="sm" variant="secondary" onClick={() => setPopup(p => ({ points: 10, n: (p?.n ?? 0) + 1, chengyuMs: 320 }))}>+10 成语 Chengyu</TeahouseButton>
          </div>
        </Section>

        <Section title="Notifications" note="Place directly above the control they concern. Errors are announced immediately.">
          <div className={styles.col} key={noticeKey}>
            <TeahouseNotification tone="success" title="Same Character +4">4 link + 1 Intermediate + 1 time = +6 pts</TeahouseNotification>
            <TeahouseNotification tone="error" title="Doesn’t connect to the previous word">The word must start with rén, en or a related sound.</TeahouseNotification>
            <TeahouseNotification tone="reward" title="New best word">丁丁炒面 +9</TeahouseNotification>
            <TeahouseNotification tone="info" title="Mei Lin ran out of time">She loses 5 points and a life.</TeahouseNotification>
            <TeahouseNotification tone="success" title="Saved 4 words to My Vocabulary" onClose={() => undefined} />
          </div>
          <div style={{ marginTop: 12 }}><TeahouseButton size="sm" variant="secondary" onClick={() => setNoticeKey(k => k + 1)}>Replay animation</TeahouseButton></div>
        </Section>

        <Section title="Game table: seats and compact messages" note="The seats of every mode (up to ten online) and the one-line messages above the input. The gold edge and pennant mark whose turn it is; you are jade.">
          <div className={styles.col}>
            <TeahouseSeats seats={[{ key: 'a', name: 'You', score: 94, targetScore: DEFAULT_TARGET_SCORE, isYou: true, active: true, lives: 3 }, { key: 'b', name: 'Computer', score: 80, targetScore: DEFAULT_TARGET_SCORE, note: '∞' }]} />
            <TeahouseSeats seats={[
              { key: 'a', name: 'Mei Lin', score: 6, lives: 2 }, { key: 'b', name: 'Tao', score: -5, out: true, note: 'out' },
              { key: 'c', name: 'Wolfgang Amadeus Mozart', score: 0, active: true, note: 'offline' }, { key: 'd', name: 'You', score: 0, isYou: true, lives: 1 },
            ]} />
            <TeahouseSeats seats={Array.from({ length: 10 }, (_, i) => ({ key: String(i), targetScore: DEFAULT_TARGET_SCORE, name: ['Mei Lin', 'Tao', 'Wolfgang Amadeus Mozart', 'Anna', 'Ben', 'Chen Xiaoming', 'Dora', 'Emil', 'Fay', 'You'][i], score: [6, -5, 0, 9, 15, 15, 15, 15, 12, -5][i], isYou: i === 9, active: i === 1, out: i === 2, lives: i === 2 ? undefined : i % 2 ? 1 : 2, note: i === 2 ? 'out' : undefined }))} />
            <TeahouseNotification compact tone="success" title="Same Character +4" trailing="+10">4 link + 2 Chengyu + 2 Advanced + 2 time = +10 pts</TeahouseNotification>
            <TeahouseNotification compact tone="error" title="Doesn’t connect to the previous word" />
          </div>
        </Section>

        <Section title="Game table: connection hint as stones (UI-12, UI-13)" note="Every syllable that connects, as small stones: the initials, a gold plus, then the final(s) as gold-framed stones with a gold slash (en / eng); a group with other initials has its own plus and is told apart by a slash; no plus without initials. Finals are written as after the initial (w + ei, y + an). The group of the current syllable comes first. Below the stones, the same character is an option of its own (two or more syllables, any reading) and names no word. There are no text lists. The same hint moves above the input while the keyboard is open on a narrow phone.">
          <div className={styles.col}>
            {([['因为 wei', 'yin1 wei4', '为'], ['你们 men', 'ni3 men5', '们'], ['基本上 shang', 'ji1 ben3 shang4', '上'], ['森林 lin', 'sen1 lin2', '林'], ['一点 dian', 'yi1 dian3', '点'], ['柔软 ruan', 'rou2 ruan3', '软'], ['鲜嫩 nen', 'xian1 nen4', '嫩'], ['作文 wen', 'zuo4 wen2', '文'], ['蔓延 yan', 'man4 yan2', '延'], ['平安 an', 'ping2 an1', '安'], ['广播 bo (o / uo)', 'guang3 bo1', '播'], ['公共 gong (ong / iong)', 'gong1 gong4', '共'], ['什么 me', 'shen2 me5', '么'], ['时间 jian', 'shi2 jian1', '间'], ['快乐 le', 'kuai4 le4', '乐'], ['女儿 er', 'nu:3 er2', '儿']] as const).map(([label, pinyin, last]) => {
              const hint = continuationHint(pinyin, last);
              return (
                <div key={label} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 9rem) minmax(0, 360px)', gap: 12, alignItems: 'center' }}>
                  <span>{label}</span>
                  <div style={{ display: 'grid', height: 190 }}>
                    <MahjongMat>{hint && <div style={{ margin: 'auto', padding: '0 12px' }}><ContinuationRule hint={hint} /></div>}</MahjongMat>
                  </div>
                </div>
              );
            })}
          </div>
        </Section>

        <Section title="Game table: word history (UI-14)" note="A jade mat next to the word: every earlier word, newest first, without the current one: characters, pinyin, translation (wrapping, never cut), who played it and the points; chain starts carry a tag. In the three-column layout it is always open; on a phone it is a bar that opens.">
          <div style={{ display: 'grid', height: 360, maxWidth: 420 }}>
            <WordHistory items={buildHistory([
              { word: { simplified: '采取', pinyin: 'cai3 qu3', english: 'to adopt; to take (measures)' }, playedBy: 'start', score: 0 },
              { word: { simplified: '取消', pinyin: 'qu3 xiao1', english: 'to cancel; to call off' }, playedBy: 0, score: 7 },
              { word: { simplified: '消息', pinyin: 'xiao1 xi5', english: 'news; information' }, playedBy: 1, score: 6 },
              { word: { simplified: '息怒', pinyin: 'xi1 nu4', english: 'to calm down' }, playedBy: 'start', score: 0, newChain: 'dead-end' },
              { word: { simplified: '国内生产总值', pinyin: 'guo2 nei4 sheng1 chan3 zong3 zhi2', english: 'gross domestic product (GDP); the total value of all goods and services produced within a country in a given year' }, playedBy: 0, score: 4 },
              { word: { simplified: '怒气', pinyin: 'nu4 qi4', english: 'anger' }, playedBy: 1, score: 3 },
            ], e => (e.playedBy === 0 ? 'You' : 'Computer'))} />
          </div>
        </Section>

        <Section title="Dialogs" note="One structure for confirmations and information. Focus is trapped, Escape closes, focus returns.">
          <div className={styles.row}>
            <TeahouseButton size="sm" onClick={() => setDialog('confirm')}>Confirmation (jade)</TeahouseButton>
            <TeahouseButton size="sm" variant="danger" onClick={() => setDialog('danger')}>Destructive (cinnabar)</TeahouseButton>
            <TeahouseButton size="sm" variant="secondary" onClick={() => setDialog('info')}>Information</TeahouseButton>
            <TeahouseButton size="sm" variant="secondary" onClick={() => setDialog('sheet')}>Bottom sheet</TeahouseButton>
            <TeahouseButton size="sm" variant="secondary" onClick={() => setDialog('keep')}>Keep your words?</TeahouseButton>
            <TeahouseButton size="sm" variant="secondary" onClick={() => setDialog('code')}>Join Room (code tiles)</TeahouseButton>
            <TeahouseButton size="sm" variant="secondary" onClick={() => { setCode('0042'); setDialog('code-busy'); }}>Join Room (looking)</TeahouseButton>
            <TeahouseButton size="sm" variant="secondary" onClick={() => { setCode('0042'); setDialog('code-error'); }}>Join Room (not found)</TeahouseButton>
          </div>
        </Section>

        <Section title="Player rows" note="One nameplate per seat. The gold edge marks whose turn it is.">
          <div className={styles.col}>
            <TeahousePlayerRow index={1} name="Xiaolin" host isYou trailing="43" />
            <TeahousePlayerRow index={2} name="Mei Lin" active trailing="28" />
            <TeahousePlayerRow index={3} name="Bao" avatarSrc="/art/tile-bamboo-panda.webp" trailing="13" />
            <TeahousePlayerRow index={4} name="Eliminated player" out trailing="-15" />
            <TeahousePlayerRow index={5} name="Wolfgang Amadeus Mozart the Third, host of the table" trailing="7" />
            <TeahousePlayerRow index={6} />
          </div>
        </Section>

        <Section title="Artwork: nameplates and host crown" note="Standard, jade (you), gold (winner), gold when you are the winner (the You dot stays). The crown is a 24 px picture with a live Host label for screen readers.">
          <div className={styles.col}>
            <TeahousePlayerRow index={1} name="Standard player" trailing="24" />
            <TeahousePlayerRow index={2} name="Xiaolin (you)" isYou host trailing="41" />
            <TeahousePlayerRow index={1} name="Winner" winner place={1} trailing="60" />
            <TeahousePlayerRow index={1} name="小林 (you, winner)" winner isYou place={1} host trailing="80" />
            <TeahousePlayerRow index={3} name="王小明欧阳娜娜欧阳娜娜欧阳娜娜欧阳娜娜" host trailing="1234" />
            <TeahousePlayerRow index={4} />
          </div>
        </Section>

        <Section title="Statistics">
          <div className={styles.row}>
            <TeahouseStat label="Score" value={53} />
            <TeahouseStat label="Words played" value={5} tone="ivory" />
            <TeahouseStat label="Lives" lives={{ current: 2, max: 3 }} />
            <TeahouseStat label="Longest word" value="丁丁炒面" tone="ivory" />
            <TeahouseStat label="Penalty" value="−5" tone="cinnabar" />
          </div>
        </Section>

        <Section title="Progress" note="Game timer (tone=&quot;timer&quot;): the stages of the time bonus, jade +2 (half of the turn), gold +1 (a third), cinnabar +0 (a sixth). Gold inlay for other progress and loading.">
          <div className={styles.col}>
            <TeahouseProgress label="Time left (counting down)" value={seconds / 30} tone="timer" />
            <TeahouseProgress label="25 s left: +2" value={25 / 30} tone="timer" />
            <TeahouseProgress label="15 s left: +1" value={15 / 30} tone="timer" />
            <TeahouseProgress label="5 s left: +0" value={5 / 30} tone="timer" />
            <TeahouseProgress label="Dictionary loading" />
            <TeahouseProgress label="Quieter progress" value={0.6} tone="jade" />
            <TeahouseProgress label="Almost out of time" value={0.2} low />
          </div>
        </Section>

        <Section title="Checkbox and toggle">
          <div className={styles.col}>
            <TeahouseCheckbox checked={checked.a} onChange={e => setChecked(c => ({ ...c, a: e.target.checked }))}>Don’t show this again</TeahouseCheckbox>
            <TeahouseCheckbox checked={checked.b} onChange={e => setChecked(c => ({ ...c, b: e.target.checked }))}>常人 · ordinary person</TeahouseCheckbox>
            <TeahouseCheckbox disabled>Disabled</TeahouseCheckbox>
            <TeahouseToggle checked={toggles.music} onChange={v => setToggles(t => ({ ...t, music: v }))}>Background music</TeahouseToggle>
            <TeahouseToggle checked={toggles.sound} onChange={v => setToggles(t => ({ ...t, sound: v }))}>Sound effects</TeahouseToggle>
          </div>
        </Section>

        <Section title="Empty state">
          <TeahouseEmptyState art={{ src: '/art/teahouse/turtle-scroll.webp', width: 700, height: 1007 }} title="No saved words yet" action={<TeahouseButton fullWidth>Start Solo Practice</TeahouseButton>}>
            Play Solo Practice and save words from the review screen.
          </TeahouseEmptyState>
        </Section>

        <Section title="Menu: sign and tile shelf" note="The MandoMino menu (UI-05). The round logo overlaps the top of the sign; three tiles stand on one shelf, each tile with its jade label as one control. The three places stay put when the content changes.">
          <div style={{ maxWidth: 520, margin: '0 auto' }}>
            <TeahouseMenuSign title={GAME_NAME} chinese={GAME_NAME_ZH} logo={GAME_LOGO} parts={GAME_NAME_PARTS} />
          </div>
          {/* UI-23: the other signs write their titles in the same typography: PLAY ONLINE, TRAIN·ING (menu signs) and MY VOCABULARY (the hanging sign, here at its compact size of 186 px) */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'flex-start', gap: 16, marginTop: 12 }}>
            <div style={{ width: 260 }}><TeahouseMenuSign title={SIGN_TITLES.online.title} parts={SIGN_TITLES.online.parts} chinese="在线对战" logo={GAME_LOGO} /></div>
            <div style={{ width: 260 }}><TeahouseMenuSign title={SIGN_TITLES.training.title} parts={SIGN_TITLES.training.parts} chinese="练习模式" logo={GAME_LOGO} /></div>
            <div style={{ width: 186 }}><HangingSign title={SIGN_TITLES.vocabulary.title} titleParts={SIGN_TITLES.vocabulary.parts} subtitle={VOCABULARY_SIGN_ZH} /></div>
          </div>
          <div style={{ marginTop: 8 }}>
            <TeahouseTileShelf label="Menu example" tiles={[
              { label: 'Play Online', src: '/art/tile-dragon-gold.webp', width: 700, height: 939, onSelect: () => {} },
              { label: 'Training', src: '/art/tile-bamboo-panda.webp', width: 700, height: 958, onSelect: () => {} },
              { label: 'My Vocabulary', src: '/art/teahouse/turtle-scroll.webp', width: 700, height: 1007, onSelect: () => {} },
            ]} />
          </div>
          <div style={{ marginTop: 20 }}>
            <TeahouseTileShelf label="Main menu example (bare)" bare tiles={[
              { label: 'Play Online', src: '/art/tile-dragon-gold.webp', width: 700, height: 939, onSelect: () => {} },
              { label: 'Training', src: '/art/tile-bamboo-panda.webp', width: 700, height: 958, onSelect: () => {} },
              { label: 'My Vocabulary', src: '/art/teahouse/turtle-scroll.webp', width: 700, height: 1007, onSelect: () => {} },
            ]} />
          </div>
        </Section>

        <Section title="Existing game components" note="Reused unchanged: HangingSign (the sign above), MahjongTile, MahjongMat, TeahouseTable, TileMenu.">
          <div className={styles.row} style={{ marginBottom: 14 }}>
            <div className={styles.tiles}><MahjongTile char="茶" /><MahjongTile char="馆" last /></div>
            <div className={styles.tiles}><MahjongTile char="接" small /><MahjongTile char="龙" small /></div>
          </div>
          <MahjongMat className={styles.matBox}>
            <div className={styles.demoTiles}><MahjongTile char="接" /><MahjongTile char="龙" last /></div>
          </MahjongMat>
        </Section>

        <Section title="Icons" note="Line icons replace emoji everywhere in the interface.">
          <div className={styles.row} style={{ color: 'var(--tea-gold-300)' }}>
            {(['back', 'close', 'check', 'cross', 'info', 'star', 'heart', 'heart-empty', 'plus', 'sound', 'sound-off'] as const).map(n => <TeahouseIcon key={n} name={n} size={28} />)}
          </div>
        </Section>
      </div>

      <KeepWordsDialog
        open={dialog === 'keep'}
        leavingMidGame
        words={KEEP_SAMPLE}
        onSave={w => w.length}
        onLeave={() => setDialog(null)}
        onStay={() => setDialog(null)}
      />
      <TeahouseConfirmDialog open={dialog === 'confirm'} title="Stop practice?" message="Are you sure you want to stop and review the vocabulary?" confirmLabel="Review vocabulary" confirmTone="primary"
        onConfirm={() => setDialog(null)} onCancel={() => setDialog(null)} />
      <TeahouseConfirmDialog open={dialog === 'danger'} title="Quit game?" message="Are you sure you want to quit the game? Your current progress will be lost." confirmLabel="Quit game"
        onConfirm={() => setDialog(null)} onCancel={() => setDialog(null)} />
      <TeahouseDialog open={dialog === 'info'} onClose={() => setDialog(null)} title="Turn on your Pinyin keyboard"
        actions={<TeahouseButton onClick={() => setDialog(null)} fullWidth>Got it</TeahouseButton>}>
        <p className={styles.note} style={{ color: 'var(--tea-ivory)' }}>You type Chinese words with the Pinyin keyboard: type <i>zhong</i> and pick 中.</p>
        <TeahouseCheckbox>Don’t show this again</TeahouseCheckbox>
      </TeahouseDialog>
      <TeahouseDialog open={dialog === 'sheet'} onClose={() => setDialog(null)} placement="bottom" title="Join Room" description="Enter the 4-digit code from a friend."
        actions={<><TeahouseButton disabled fullWidth>Join</TeahouseButton><TeahouseButton variant="secondary" onClick={() => setDialog(null)} fullWidth>Back</TeahouseButton></>}>
        <TeahouseInput label="Room code" variant="code" inputMode="numeric" placeholder="0042" />
      </TeahouseDialog>
      {(dialog === 'code' || dialog === 'code-busy' || dialog === 'code-error') && (
        <JoinRoomDialog code={code} busy={dialog === 'code-busy'} error={dialog === 'code-error' ? 'Room not found. Please check the code.' : undefined}
          onCode={next => { setCode(next); setDialog('code'); }} onSubmit={() => setDialog(null)} onClose={() => setDialog(null)} />
      )}
    </TeahouseScreen>
  );
}
