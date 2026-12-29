'use client';

import KeyboardTip from '@/components/KeyboardTip';
import { PinyinInstructions } from '@/components/PinyinNotice';
import { DEFAULT_TARGET_SCORE } from '@/lib/matchGoal';
import { MAX_WORD_LENGTH } from '@/lib/wordLength';
import { pointsText, wordBonus, levelBonus, LEVEL_BONUS_POINTS, MAX_TIME_BONUS } from '@/lib/gameRules';
import { linkCategoryById } from '@/lib/linkCategory';
import { FINAL_PAIRS_TEXT, GROUPS_TEXT, MOST_POINTS, SINGLE_TIME_POINTS, WORD_BONUS_TEXT } from '@/lib/howToPlay';
import { GOAL_TEXT } from '@/lib/academy/matchDemo';
import { MAX_TIMEOUTS, STARTING_LIVES, TIMEOUT_PENALTY } from '@/lib/timeoutRules';
import LinkCards from './LinkCards';
import { SpeechNote, WordPair } from './parts';
import { RememberedDeck, useRoom } from './Room';
import type { Slide } from './SlideDeck';
import styles from './academy.module.css';

/** All rules, for looking something up: the short version first, then the exact rules page by page. The points and bonuses come from the rules. */
export default function RulesReference() {
  const { onOpen } = useRoom();
  const example = wordBonus('天衣无缝');
  const advanced = levelBonus('天衣无缝');
  const base = linkCategoryById('character').points;
  const single = linkCategoryById('single').points;
  const slides: Slide[] = [
    { id: 'idea', title: 'The idea', parts: [
      <p key="idea">Use dictionary words of up to {MAX_WORD_LENGTH} Chinese characters. Each word must start with a character that connects to the <b>last character</b> of the previous word.</p>,
      <div key="example"><WordPair prev="中国" next="国家" /><p><span lang="zh-CN">中国 → 国家 → 家人 → 人口</span></p></div>,
      <p key="once">Only the best matching link counts, and a word can be used once per game.</p>,
      <SpeechNote key="note" />,
    ] },
    { id: 'links', title: 'Four ways to connect', parts: [<LinkCards key="cards" />] },
    { id: 'win', title: 'How to win', parts: [
      <p key="goal" className={styles.formula}><b>{GOAL_TEXT}</b></p>,
      <p key="modes">Computer, Pass &amp; Play and Online all use this goal. Every player has {STARTING_LIVES} lives; the computer has unlimited lives. More than {DEFAULT_TARGET_SCORE} points win too. Whoever is out of lives cannot win any more, even with the highest score.</p>,
      <p key="solo">Solo Practice and the Academy have no goal.</p>,
    ] },
    { id: 'level', title: 'Word level', parts: [
      <p key="formula"><b>Points = link + word bonus + level bonus + time bonus</b></p>,
      <p key="level">Each word has a level. Beginner adds {LEVEL_BONUS_POINTS.beginner}, Intermediate adds {LEVEL_BONUS_POINTS.intermediate} and Advanced adds {LEVEL_BONUS_POINTS.advanced}. This applies even to a single character.</p>,
      <p key="example">Both <span lang="zh-CN">天气</span> (weather) and <span lang="zh-CN">天才</span> (genius) start with <span lang="zh-CN">天</span>. The second word earns one more point because it is Intermediate.</p>,
    ] },
    { id: 'speed', title: 'Time bonus', parts: [
      <p key="speed">A quick answer adds points. The first half of your turn adds +{MAX_TIME_BONUS} (green), the next third +1 (gold) and the last sixth +0 (red).</p>,
      <p key="clock">On a 30-second clock the bonus changes at 15 and 5 seconds left. Without a clock there is no time bonus.</p>,
    ] },
    { id: 'refused', title: 'A word that is not accepted', parts: [
      <p key="why">It is not in the dictionary, was already used, does not connect, or only copies the last character. The message says why.</p>,
      <p key="cost">Nothing is lost and your turn goes on. The clock keeps running: you can type another word until time is up.</p>,
    ] },
    { id: 'timeout', title: 'Running out of time', parts: [
      <p key="solo"><b>Practice:</b> no life is lost, and a New Chain starts.</p>,
      <p key="computer"><b>Play vs Computer:</b> you lose a life and the computer answers the word.</p>,
      <p key="pass"><b>Pass &amp; Play:</b> you lose a life, and the other player gets the same word.</p>,
      <p key="online"><b>Online:</b> you lose {TIMEOUT_PENALTY} points and a life, and the word goes to the next player.</p>,
      <p key="old" className={styles.meaning}>An online room opened before this goal existed keeps its own rules. Without lives, {MAX_TIMEOUTS} missed turns put you out.</p>,
    ] },
    { id: 'chain', title: 'New Chain · 新的接龙', parts: [
      <p key="when">When no unused word can follow the last one, or when every player runs out of time on the same word, the table starts a fresh chain.</p>,
      <p key="cost">Nobody loses a life for a dead end, and points, lives and the words already played stay.</p>,
    ] },
    { id: 'typing', title: 'Typing Chinese', parts: [
      <p key="local"><b>In local games</b> type <i>guojia</i>, tap Find, choose <span lang="zh-CN">国家</span> and tap Play. Enter plays Chinese characters only; it clears Latin letters.</p>,
      <p key="online"><b>Online</b>, use a Chinese keyboard.</p>,
      <PinyinInstructions key="steps" className={styles.slip} />,
      <div key="tip" className={styles.tip}><KeyboardTip /></div>,
    ] },
    { id: 'exact', title: 'Exact: which link counts', parts: [
      <p key="best">Only the highest link counts.</p>,
      <p key="character"><b>Same Character</b> works for any word with two or more syllables, whatever the reading or tone of the character.</p>,
      <p key="pinyin"><b>Same Pinyin</b> means another character with the same syllable, with or without the same tone.</p>,
    ] },
    { id: 'similar', title: 'Exact: Similar Sound', parts: [
      <p key="rule">The first sound of the new word must be in the same group as the last sound of the previous word, and the final must be the same or a close one.</p>,
      <div key="groups"><p>The groups:</p><ul className={styles.list}>{GROUPS_TEXT.map(g => <li key={g}>{g}</li>)}</ul></div>,
      <p key="close">Close finals, both ways: {FINAL_PAIRS_TEXT}. They are not chained: an–ang does not make an–eng.</p>,
      <p key="none">Syllables without an initial (a, an, e, er …) only link to each other, and y and w count with their group (yue ↔ jue, wo ↔ bo).</p>,
      <p key="me">The neutral <span lang="zh-CN">么</span> (me) is the one special case: it also links to bo, po, mo, fo and wo for {linkCategoryById('similar').points} points, as in <span lang="zh-CN">什么 → 模型</span>.</p>,
    ] },
    { id: 'stones', title: 'Exact: the stones at the table', parts: [
      <p key="stones">They show every sound that connects: the first sounds, a plus and the ending, and a slash between choices (<i>b p m f + en / eng</i>).</p>,
      <p key="same">The stone with the last character is the <b>Same Character</b> option: any word of two or more syllables that starts with it, in any reading.</p>,
    ] },
    { id: 'single', title: 'Exact: One-character Word', parts: [
      <p key="rule">It must be on the list of everyday words and connect by sound. Its link earns {pointsText(single)}. A Beginner word like <span lang="zh-CN">电</span> scores {SINGLE_TIME_POINTS.join(' / ')} points on green, gold or red.</p>,
      <p key="copy">Copying the last character is never allowed. For example <span lang="zh-CN">森林 → 您 → 您好</span> (lín → nín) earns +{single}, then +{base}, before level and time bonuses.</p>,
    ] },
    { id: 'bonus', title: 'Exact: word bonus', parts: [
      <p key="rule">Only the highest word bonus counts. {WORD_BONUS_TEXT.length}, {WORD_BONUS_TEXT.chengyu} (an idiom from our checked list), {WORD_BONUS_TEXT.long}. One or two characters earn no length bonus.</p>,
      <p key="words"><span lang="zh-CN">公共汽车</span> earns +{wordBonus('公共汽车').points}. <span lang="zh-CN">一举两得</span> earns +{wordBonus('一举两得').points}. <span lang="zh-CN">国家图书馆</span> earns +{wordBonus('国家图书馆').points}.</p>,
      <p key="sum"><span lang="zh-CN">今天 → 天衣无缝</span> in the first half of the turn earns {base} for the link, {example.points} for the Chengyu, {advanced.points} for Advanced and {MAX_TIME_BONUS} for speed. That’s the maximum of {MOST_POINTS} points.</p>,
    ] },
  ];
  return <RememberedDeck id="rules" name="All rules" slides={slides} onBack={() => onOpen('menu')} onFinish={() => onOpen('menu')} />;
}
