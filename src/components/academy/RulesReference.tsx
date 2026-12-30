'use client';

import KeyboardTip from '@/components/KeyboardTip';
import { PinyinInstructions } from '@/components/PinyinNotice';
import { DEFAULT_TARGET_SCORE } from '@/lib/matchGoal';
import { MAX_WORD_LENGTH } from '@/lib/wordLength';
import { wordBonus, levelBonus, LEVEL_BONUS_POINTS, MAX_TIME_BONUS } from '@/lib/gameRules';
import { linkCategoryById } from '@/lib/linkCategory';
import { FINAL_PAIRS_TEXT, GROUPS_TEXT, MOST_POINTS, WORD_BONUS_TEXT } from '@/lib/howToPlay';
import { GOAL_TEXT } from '@/lib/academy/matchDemo';
import { STARTING_LIVES, TIMEOUT_PENALTY } from '@/lib/timeoutRules';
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
      <p key="idea">Look at the <b>last character</b> of the word on the table. Start your next word with the same character, or with one that sounds the same or similar. Play a word from the game dictionary with up to {MAX_WORD_LENGTH} characters.</p>,
      <div key="example"><WordPair prev="中国" next="国家" /><p><span lang="zh-CN">中国 → 国家 → 家人 → 人口</span></p></div>,
      <p key="once">Only the best matching link counts. Each word can be played only once per game.</p>,
      <SpeechNote key="note" />,
    ] },
    { id: 'links', title: 'Four ways to connect', parts: [<LinkCards key="cards" />] },
    { id: 'win', title: 'How to win', parts: [
      <p key="goal" className={styles.formula}><b>{GOAL_TEXT}</b></p>,
      <p key="modes">Computer, Pass &amp; Play and Online all use this goal. You can go over {DEFAULT_TARGET_SCORE} points. Every player starts with {STARTING_LIVES} lives. Lose them all and you are out, even with the highest score. The computer never runs out of lives.</p>,
      <p key="solo">Solo Practice and the Academy have no goal. Practise as long as you like.</p>,
    ] },
    { id: 'level', title: 'Word level', parts: [
      <p key="formula"><b>Points = link + word bonus + level bonus + time bonus</b></p>,
      <p key="level">Harder words earn more points: Beginner +{LEVEL_BONUS_POINTS.beginner}, Intermediate +{LEVEL_BONUS_POINTS.intermediate}, Advanced +{LEVEL_BONUS_POINTS.advanced}. One-character words can earn this bonus too.</p>,
      <p key="example">After <span lang="zh-CN">今天</span>, try <span lang="zh-CN">天气</span> (tiānqì, weather) or <span lang="zh-CN">天才</span> (tiāncái, genius). <span lang="zh-CN">天才</span> is Intermediate, so it earns one more point.</p>,
    ] },
    { id: 'speed', title: 'Time bonus', parts: [
      <p key="speed">Answer quickly for extra points. In a 30-second turn, you get +{MAX_TIME_BONUS} in the first 15 seconds (green), +1 in the next 10 (gold) and +0 in the last 5 (red).</p>,
      <p key="clock">Shorter and longer turns are split the same way. Without a clock there is no time bonus.</p>,
    ] },
    { id: 'refused', title: 'A word that is not accepted', parts: [
      <p key="why">Maybe it is not in the dictionary, was already played, does not connect, or only repeats the last character. The message tells you why.</p>,
      <p key="cost">You lose nothing. Try another word before time runs out.</p>,
    ] },
    { id: 'timeout', title: 'Running out of time', parts: [
      <p key="solo"><b>Practice:</b> you lose nothing. A New Chain starts.</p>,
      <p key="computer"><b>Play vs Computer:</b> you lose a life. The computer answers instead.</p>,
      <p key="pass"><b>Pass &amp; Play:</b> you lose a life. The other player gets the same word.</p>,
      <p key="online"><b>Online:</b> you lose {TIMEOUT_PENALTY} points and a life. The next player gets the same word.</p>,
    ] },
    { id: 'chain', title: 'New Chain · 新的接龙', parts: [
      <p key="when">Sometimes no unused word fits (a dead end), or every player runs out of time on the same word. Then you get a new starting word.</p>,
      <p key="cost">Nobody loses a life for a dead end. Everyone keeps their points and lives. You still cannot repeat words already played.</p>,
    ] },
    { id: 'typing', title: 'Typing Chinese', parts: [
      <p key="keyboard"><b>Use a Chinese Pinyin keyboard.</b> Type <i>guojia</i>, choose <span lang="zh-CN">国家</span> (guójiā, country), then tap Play. Online, choose the characters on your keyboard.</p>,
      <p key="local"><b>Solo, Computer, Pass &amp; Play</b> also let you type <i>guojia</i> on a regular keyboard. Tap Find, choose <span lang="zh-CN">国家</span>, then tap Play. Enter clears unconverted letters.</p>,
      <PinyinInstructions key="steps" className={styles.slip} />,
      <div key="tip" className={styles.tip}><KeyboardTip /></div>,
    ] },
    { id: 'exact', title: 'Exact: which link counts', parts: [
      <p key="best">Only the highest link counts. If your word connects in two ways, you get the higher points.</p>,
      <p key="character"><b>Same Character:</b> use the last character to start a word of two or more characters. It may sound different in the new word. After <span lang="zh-CN">银行</span> (yínháng, bank), try <span lang="zh-CN">行李</span> (xíngli, luggage). <span lang="zh-CN">行</span> alone is not allowed.</p>,
      <p key="pinyin"><b>Same Pinyin:</b> start with a different character that has the same pinyin. Tones don’t matter. After <span lang="zh-CN">老师</span> (lǎoshī, teacher), try <span lang="zh-CN">时间</span> (shíjiān, time).</p>,
    ] },
    { id: 'similar', title: 'Exact: Similar Sound', parts: [
      <p key="rule">Compare the last syllable with your first one. Their first consonants must be in the same group, and their endings must be the same or a close pair. After <span lang="zh-CN">飞机</span> (fēijī, airplane), try <span lang="zh-CN">汽车</span> (qìchē, car): j and q are in one group, and both end in i.</p>,
      <div key="groups"><p>The groups:</p><ul className={styles.list}>{GROUPS_TEXT.map(g => <li key={g}>{g}</li>)}</ul></div>,
      <p key="close">Close endings: {FINAL_PAIRS_TEXT}. Each pair works both ways. Don’t mix pairs: an fits ang, but not eng.</p>,
      <p key="none">Syllables without a first consonant (a, an, e, er …) can only link to each other, with the same or a close ending. Here y and w count as consonants (yue ↔ jue, wo ↔ bo).</p>,
      <p key="me">One special case: after <span lang="zh-CN">么</span> (me, without a tone), bo, po, mo, fo and wo fit too. Try <span lang="zh-CN">什么 → 模型</span> (shénme → móxíng) for {linkCategoryById('similar').points} base points.</p>,
    ] },
    { id: 'stones', title: 'Exact: the stones at the table', parts: [
      <p key="stones">The small stones show every sound that connects. Pick a first sound, then an ending. A slash means “or”: with <i>b p m f + en / eng</i>, you can start with <i>men</i> or <i>feng</i>.</p>,
      <p key="same">The stone with the last character means <b>Same Character</b>. Start a new word with it, even if it sounds different there. Add at least one more character.</p>,
    ] },
    { id: 'single', title: 'Can I play just one character?', parts: [
      <p key="rule">Yes. The game accepts some common one-character words. Listen to the last character. Pick a word that sounds the same or similar.</p>,
      <p key="works"><b><span lang="zh-CN">今天 → 电</span> · Allowed · {single} base point</b><br /><span lang="zh-CN">今天</span> (jīntiān, today) ends in <span lang="zh-CN">天</span> (tiān). <span lang="zh-CN">电</span> (diàn, electricity) sounds similar.</p>,
      <p key="copy"><b><span lang="zh-CN">今天 → 天</span> · Not allowed</b><br />You can’t repeat the last character on its own.</p>,
    ] },
    { id: 'bonus', title: 'Exact: word bonus', parts: [
      <p key="rule">Only the highest word bonus counts. {WORD_BONUS_TEXT.length}, {WORD_BONUS_TEXT.chengyu} (a Chinese idiom on our checked list), {WORD_BONUS_TEXT.long}. One or two characters earn no word bonus.</p>,
      <p key="words"><span lang="zh-CN">公共汽车</span> (bus) earns +{wordBonus('公共汽车').points}. <span lang="zh-CN">一举两得</span> (two birds with one stone) earns +{wordBonus('一举两得').points}. <span lang="zh-CN">国家图书馆</span> (national library) earns +{wordBonus('国家图书馆').points}.</p>,
      <p key="sum"><span lang="zh-CN">今天 → 天衣无缝</span> earns {base} for the link, {example.points} for the Chengyu, {advanced.points} for Advanced and {MAX_TIME_BONUS} for a quick answer. That is {MOST_POINTS} points, the most one move can earn.</p>,
    ] },
  ];
  return <RememberedDeck id="rules" name="All rules" slides={slides} onBack={() => onOpen('menu')} onFinish={() => onOpen('menu')} />;
}
