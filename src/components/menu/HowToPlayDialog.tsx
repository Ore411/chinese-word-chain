'use client';

import { MAX_WORD_LENGTH } from '@/lib/wordLength';
import { TeahouseDialog, TeahouseButton, TeahousePanel, MahjongTile } from '@/components/teahouse';
import { PinyinInstructions } from '@/components/PinyinNotice';
import { SINGLE_WORD_POINTS, wordBonus, CONNECTION_POINTS, MAX_SPEED_MULTIPLIER } from '@/lib/gameRules';
import { FINAL_PAIRS_TEXT, GROUPS_TEXT, HOW_TO_PLAY_CONNECTIONS, MAX_SPEED_TEXT, MOST_POINTS, SINGLE_SPEED_POINTS, WORD_BONUS_TEXT } from '@/lib/howToPlay';
import { MAX_TIMEOUTS, STARTING_LIVES, TIMEOUT_PENALTY } from '@/lib/timeoutRules';
import { playTileClick } from '@/lib/sound';
import styles from './howToPlay.module.css';

/**
 * "How to play": the shared teahouse dialog (rosewood frame) around a sheet of parchment. The long text scrolls inside the
 * dialog, Close (jade) stays in view below it. First the idea with the 中国 → 国家 example, then the links and their points,
 * then the details. The points and bonuses come from the rules.
 */
export default function HowToPlayDialog({ onClose }: { onClose: () => void }) {
  const close = () => { playTileClick(); onClose(); };
  const example = wordBonus('一举两得');
  const base = CONNECTION_POINTS.sameCharacter;
  return (
    <TeahouseDialog
      open
      onClose={onClose}
      title="How to play"
      actions={<TeahouseButton data-autofocus className={styles.close} onClick={close}>Close</TeahouseButton>}
    >
      <div className={styles.scroll} role="region" aria-label="Rules of the game" tabIndex={0}>
        <TeahousePanel variant="parchment" padding="md" className={styles.paper}>
          <p className={styles.lead}>
            Use dictionary words of up to {MAX_WORD_LENGTH} Chinese characters. Each word must start with a character that connects to the <b>last character</b> of the previous word. Only the best matching link counts, and a word can be used once per game.
          </p>
          <div className={styles.example} aria-hidden="true">
            <span className={styles.pair}><MahjongTile char="中" index={0} /><MahjongTile char="国" index={1} last /></span>
            <span className={styles.arrow}>→</span>
            <span className={styles.pair}><MahjongTile char="国" index={2} last /><MahjongTile char="家" index={3} /></span>
          </div>
          <p className={styles.text}>Example: <span lang="zh-CN">中国 → 国家 → 家人 → 人口</span></p>

          <p className={styles.text}><b>Typing Chinese:</b> you need a Pinyin keyboard. Type <i>zhong</i> and pick <span lang="zh-CN">中</span>.</p>
          <PinyinInstructions className={styles.steps} />

          <ul className={styles.links} aria-label="Links and points">
            {HOW_TO_PLAY_CONNECTIONS.map(c => (
              <li key={c.type} className={styles.link}>
                <span className={styles.linkText}>
                  <span className={styles.linkName}>{c.label}</span>
                  <span className={styles.linkExample} lang="zh-CN">{c.example}</span>
                </span>
                <b className={styles.points} aria-label={`${c.points} points`}>{c.points}</b>
              </li>
            ))}
            <li className={styles.link}>
              <span className={styles.linkText}>
                <span className={styles.linkName}>One-character word</span>
                <span className={styles.linkExample} lang="zh-CN">森林 → 您 → 您好 (lín → nín)</span>
              </span>
              <b className={styles.points} aria-label={`+${SINGLE_WORD_POINTS} point`}>+{SINGLE_WORD_POINTS}</b>
            </li>
          </ul>

          <p className={styles.note}>
            Only the highest link counts. <b>Same character</b> works for any word with two or more syllables, whatever the reading or tone of the character. <b>Same pronunciation</b> means the same syllable, with or without the same tone.
          </p>
          <p className={styles.note}>
            <b>Same group + final:</b> the first sound of the new word must be in the same group as the last sound of the previous word, and the final must be the same or a close one. The groups are {GROUPS_TEXT.join(' · ')}. Close finals, both ways: {FINAL_PAIRS_TEXT}. They are not chained: an–ang does not make an–eng. Syllables without an initial (a, an, e, er …) only link to each other, and y and w count with their group (yue ↔ jue, wo ↔ bo).
          </p>
          <p className={styles.note}>
            <b>The stones at the table</b> show every sound that connects: the first sounds, a plus and the ending, and a slash between choices (<i>b p m f + en / eng</i>). The stone with the last character is the <b>same character</b> option: any word of two or more syllables that starts with it, in any reading.
          </p>
          <p className={styles.note}>
            The neutral <span lang="zh-CN">么</span> (me) is the one special case: it also links to bo, po, mo, fo and wo for 2 points, as in <span lang="zh-CN">什么 → 模型</span>.
          </p>
          <p className={styles.note}>
            <b>Word bonus</b> · Only the highest bonus counts. {WORD_BONUS_TEXT.length}, {WORD_BONUS_TEXT.chengyu} (an idiom from our checked list), {WORD_BONUS_TEXT.long}. One or two characters earn no bonus. 公共汽车 earns +{wordBonus('公共汽车').points}. 一举两得 earns +{example.points}.
          </p>
          <p className={styles.note}>
            <b>One-character words</b> must be on the list of everyday words and connect by sound; they are worth {SINGLE_WORD_POINTS} point, times the speed bonus ({SINGLE_SPEED_POINTS.join(' / ')} points). Copying the last character is never allowed.
          </p>
          <p className={styles.note}>
            <b>Speed</b> multiplies the link and the word bonus together. The first third of your turn earns ×{MAX_SPEED_TEXT} (green), the middle third ×2 (gold) and the last third ×1 (red). On a 30-second clock the multiplier changes at 20 and 10 seconds left. The most a move can earn is {MOST_POINTS} points. For example, 第一 → 一举两得 earns ({base} + {example.points}) × {MAX_SPEED_MULTIPLIER} = {(base + example.points) * MAX_SPEED_MULTIPLIER} in the first third.
          </p>
          <p className={styles.note}>
            <b>New Chain – 新的接龙:</b> when no unused word can follow the last one, or when every player runs out of time on the same word, the table starts a fresh chain. Nobody loses a life for a dead end, and points, lives and the words already played stay.
          </p>
          <p className={styles.note}>
            <b>A word that is not accepted</b> (not in the dictionary, already used, no connection, a copy of the last character) never ends your turn. The message says why, nothing is lost, and the clock keeps running: you can type another word in the same turn until time is up.
          </p>
          <p className={styles.note}>
            <b>Running out of time</b> depends on the game. Practice: no life is lost, and a New Chain starts. Play vs Computer: in First to 50 and 10 Rounds the game ends; in the 3 Lives game you lose a life and the computer answers the word. Pass &amp; Play: you lose a life of your {STARTING_LIVES} and the other player gets the same word; the game ends when someone has none left. Online: you lose {TIMEOUT_PENALTY} points, plus a life in a lives game, or a strike in the other games ({MAX_TIMEOUTS} strikes put you out), and the word goes to the next player.
          </p>
        </TeahousePanel>
      </div>
    </TeahouseDialog>
  );
}
