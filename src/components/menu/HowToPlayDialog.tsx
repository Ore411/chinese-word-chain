'use client';

import { TeahouseDialog, TeahouseButton, TeahousePanel, MahjongTile } from '@/components/teahouse';
import { PinyinInstructions } from '@/components/PinyinNotice';
import { SINGLE_WORD_POINTS } from '@/lib/gameRules';
import { RULESET_CHOICE } from '@/lib/features';
import { HOW_TO_PLAY_CONNECTIONS, INITIAL_GROUPS_TEXT, ADVANCED_TEXT, MAX_SPEED_TEXT } from '@/lib/howToPlay';
import { playTileClick } from '@/lib/sound';
import styles from './howToPlay.module.css';

/**
 * "How to play": the shared teahouse dialog (rosewood frame) around a sheet of parchment. The long text scrolls inside the
 * dialog, Close (jade) stays in view below it. First the idea with the 中国 → 国家 example, then the links and their points,
 * then the details. Every sentence that was in the old help is still here; the points and bonuses come from the rules.
 */
export default function HowToPlayDialog({ onClose }: { onClose: () => void }) {
  const close = () => { playTileClick(); onClose(); };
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
            Each word must start with a character that connects to the <b>last character</b> of the previous word. Only the best matching link counts, and a word can be used once per game.
          </p>
          <div className={styles.example} aria-hidden="true">
            <span className={styles.pair}><MahjongTile char="中" index={0} /><MahjongTile char="国" index={1} last /></span>
            <span className={styles.arrow}>→</span>
            <span className={styles.pair}><MahjongTile char="国" index={2} last /><MahjongTile char="家" index={3} /></span>
          </div>
          <p className={styles.text}>Example: <span lang="zh-CN">中国 → 国家 → 家人 → 人口</span></p>

          <p className={styles.text}><b>Typing Chinese:</b> you need a Pinyin keyboard. Type <i>zhong</i> and pick <span lang="zh-CN">中</span>.</p>
          <PinyinInstructions className={styles.steps} />

          <p className={styles.text}>
            <b>One-character words</b> earn exactly {SINGLE_WORD_POINTS} points, with no bonuses. Match the sound without copying the last character. Try <span lang="zh-CN">文化 → 话 → 话题</span>. The first move works because <span lang="zh-CN">化</span> and <span lang="zh-CN">话</span> both sound like huà.
          </p>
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
          </ul>

          <p className={styles.note}>
            Related initials sit in the same group: {INITIAL_GROUPS_TEXT}. For “same final”, the final must match (tones ignored) but the initials are in different groups; y is taught together with j, q, x (yue, jue, que, xue) and w together with g, k, h (wai, guai, kuai, huai); words that start with a vowel (like an, er) count as their own group.
          </p>
          <p className={styles.note}>
            <b>Speed:</b> for longer words, your points are multiplied by the clock. 30 seconds left means {MAX_SPEED_TEXT}×, 29 seconds 2.9×, and so on, so answer within the first two seconds for triple points.
          </p>
          <p className={styles.note}>
            {RULESET_CHOICE
              ? <><b>Learner</b> scores only the links above. <b>Advanced</b> adds bonus points for longer words (3 characters +{ADVANCED_TEXT.three}, 4 characters +{ADVANCED_TEXT.four}, 5+ characters +{ADVANCED_TEXT.fiveUp}) and for chengyu idioms (+{ADVANCED_TEXT.chengyu}, instead of the length bonus).</>
              : <>For longer words, each link scores the points above, multiplied by the speed bonus.</>}
          </p>
          <p className={styles.note}>Running out of time costs a life. You have 3 lives.</p>
        </TeahousePanel>
      </div>
    </TeahouseDialog>
  );
}
