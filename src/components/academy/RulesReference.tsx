import { MahjongTile } from '@/components/teahouse';
import { PinyinInstructions } from '@/components/PinyinNotice';
import { MAX_WORD_LENGTH } from '@/lib/wordLength';
import { SINGLE_WORD_POINTS, wordBonus, CONNECTION_POINTS, MAX_SPEED_MULTIPLIER } from '@/lib/gameRules';
import { FINAL_PAIRS_TEXT, GROUPS_TEXT, MAX_SPEED_TEXT, MOST_POINTS, SINGLE_SPEED_POINTS, WORD_BONUS_TEXT } from '@/lib/howToPlay';
import { MAX_TIMEOUTS, STARTING_LIVES, TIMEOUT_PENALTY } from '@/lib/timeoutRules';
import LinkCards from './LinkCards';
import { SpeechNote } from './parts';
import styles from './rulesReference.module.css';

/**
 * All rules on one page, for looking something up. First the idea with the 中国 → 国家 example, the four kinds of link and how a turn goes; the exact sound rules,
 * the word bonus and the special cases are in the Detailed Explanation below. The points and bonuses come from the rules.
 */
export default function RulesReference() {
  const example = wordBonus('一举两得');
  const base = CONNECTION_POINTS.sameCharacter;
  return (
    <div className={styles.paper}>
      <p className={styles.lead}>
        Use dictionary words of up to {MAX_WORD_LENGTH} Chinese characters. Each word must start with a character that connects to the <b>last character</b> of the previous word. Only the best matching link counts, and a word can be used once per game.
      </p>
      <div className={styles.example} aria-hidden="true">
        <span className={styles.pair}><MahjongTile char="中" index={0} /><MahjongTile char="国" index={1} last /></span>
        <span className={styles.arrow}>→</span>
        <span className={styles.pair}><MahjongTile char="国" index={2} last /><MahjongTile char="家" index={3} /></span>
      </div>
      <p className={styles.text}>Example: <span lang="zh-CN">中国 → 国家 → 家人 → 人口</span></p>

      <LinkCards />
      <SpeechNote />

      <p className={styles.text}><b>Typing Chinese:</b> In local games type <i>guojia</i>, press Find, choose <span lang="zh-CN">国家</span> and press Play. Online, use a Chinese keyboard.</p>
      <PinyinInstructions className={styles.steps} />

      <p className={styles.note}>
        <b>Speed</b> multiplies your points. The first third of your turn earns ×{MAX_SPEED_TEXT} (green), the middle third ×2 (gold) and the last third ×1 (red). On a 30-second clock the multiplier changes at 20 and 10 seconds left.
      </p>
      <p className={styles.note}>
        <b>A word that is not accepted</b> (not in the dictionary, already used, no connection, a copy of the last character) never ends your turn. The message says why, nothing is lost, and the clock keeps running: you can type another word in the same turn until time is up.
      </p>
      <p className={styles.note}>
        <b>Running out of time</b> depends on the game. Practice: no life is lost, and a New Chain starts. Play vs Computer: in First to 50 and 10 Rounds the game ends; in the 3 Lives game you lose a life and the computer answers the word. Pass &amp; Play: you lose a life of your {STARTING_LIVES} and the other player gets the same word; the game ends when someone has none left. Online: you lose {TIMEOUT_PENALTY} points, plus a life in a lives game, or a strike in the other games ({MAX_TIMEOUTS} strikes put you out), and the word goes to the next player.
      </p>
      <p className={styles.note}>
        <b>New Chain – 新的接龙:</b> when no unused word can follow the last one, or when every player runs out of time on the same word, the table starts a fresh chain. Nobody loses a life for a dead end, and points, lives and the words already played stay.
      </p>

      <details className={styles.details}>
        <summary>Detailed Explanation</summary>
        <p className={styles.note}>
          Only the highest link counts. <b>Same Character</b> works for any word with two or more syllables, whatever the reading or tone of the character. <b>Same Pinyin</b> means another character with the same syllable, with or without the same tone.
        </p>
        <p className={styles.note}>
          <b>Similar Sound:</b> the first sound of the new word must be in the same group as the last sound of the previous word, and the final must be the same or a close one. The groups are {GROUPS_TEXT.join(' · ')}. Close finals, both ways: {FINAL_PAIRS_TEXT}. They are not chained: an–ang does not make an–eng. Syllables without an initial (a, an, e, er …) only link to each other, and y and w count with their group (yue ↔ jue, wo ↔ bo).
        </p>
        <p className={styles.note}>
          <b>The stones at the table</b> show every sound that connects: the first sounds, a plus and the ending, and a slash between choices (<i>b p m f + en / eng</i>). The stone with the last character is the <b>Same Character</b> option: any word of two or more syllables that starts with it, in any reading.
        </p>
        <p className={styles.note}>
          The neutral <span lang="zh-CN">么</span> (me) is the one special case: it also links to bo, po, mo, fo and wo for 2 points, as in <span lang="zh-CN">什么 → 模型</span>.
        </p>
        <p className={styles.note}>
          A <b>One-character Word</b> must be on the list of everyday words and connect by sound. It is worth {SINGLE_WORD_POINTS} point, times the speed bonus ({SINGLE_SPEED_POINTS.join(' / ')} points). Copying the last character is never allowed. For example <span lang="zh-CN">森林 → 您 → 您好</span> (lín → nín) earns +{SINGLE_WORD_POINTS}, then +{base}.
        </p>
        <p className={styles.note}>
          <b>Word bonus</b> · Only the highest bonus counts. {WORD_BONUS_TEXT.length}, {WORD_BONUS_TEXT.chengyu} (an idiom from our checked list), {WORD_BONUS_TEXT.long}. One or two characters earn no bonus. 公共汽车 earns +{wordBonus('公共汽车').points}. 一举两得 earns +{example.points}. The speed multiplies the link and the word bonus together. For example, 第一 → 一举两得 earns ({base} + {example.points}) × {MAX_SPEED_MULTIPLIER} = {(base + example.points) * MAX_SPEED_MULTIPLIER} in the first third. The most a move can earn is {MOST_POINTS} points.
        </p>
      </details>
    </div>
  );
}
