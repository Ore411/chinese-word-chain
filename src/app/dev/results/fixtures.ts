// Real dictionary entries used as fixtures for the results preview (development only).
import { levelBonus, linkPoints, wordBonus } from '@/lib/gameRules';
import type { ResultChainEntry } from '@/lib/results';

type Word = ResultChainEntry['word'];
export const WORDS: Word[] = [
 {
  "simplified": "一些",
  "pinyin": "yi1 xie1",
  "english": "some; a few; a little; (following an adjective) slightly ...er",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 1
 },
 {
  "simplified": "一共",
  "pinyin": "yi1 gong4",
  "english": "altogether",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 3
 },
 {
  "simplified": "一方面",
  "pinyin": "yi1 fang1 mian4",
  "english": "on the one hand",
  "wordLength": 3,
  "isChengyu": false,
  "hskLevel": 4
 },
 {
  "simplified": "一样",
  "pinyin": "yi1 yang4",
  "english": "same; like; equal to; the same as; just like",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 3
 },
 {
  "simplified": "一致",
  "pinyin": "yi1 zhi4",
  "english": "consistent; unanimous; in agreement; together; in unison",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 6
 },
 {
  "simplified": "一般",
  "pinyin": "yi1 ban1",
  "english": "same; ordinary; so-so; common; general; generally; in general",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 4
 },
 {
  "simplified": "一起",
  "pinyin": "yi1 qi3",
  "english": "in the same place; together; with; altogether (in total)",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 3
 },
 {
  "simplified": "上来",
  "pinyin": "shang4 lai2",
  "english": "to come up; to approach; (verb complement indicating success)",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 3
 },
 {
  "simplified": "上升",
  "pinyin": "shang4 sheng1",
  "english": "to rise; to go up; to ascend",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 4
 },
 {
  "simplified": "上午",
  "pinyin": "shang4 wu3",
  "english": "morning; CL:個|个[ge4]",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 1
 },
 {
  "simplified": "上班",
  "pinyin": "shang4 ban1",
  "english": "to go to work; to be on duty; to start work; to go to the office",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 3
 },
 {
  "simplified": "下午",
  "pinyin": "xia4 wu3",
  "english": "afternoon; CL:個|个[ge4]; p.m.",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 1
 },
 {
  "simplified": "下次",
  "pinyin": "xia4 ci4",
  "english": "next time",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 3
 },
 {
  "simplified": "下载",
  "pinyin": "xia4 zai3",
  "english": "to download; also pr. [xia4zai4]",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 4
 },
 {
  "simplified": "下雨",
  "pinyin": "xia4 yu3",
  "english": "to rain",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 1
 },
 {
  "simplified": "下面",
  "pinyin": "xia4 mian4",
  "english": "below; under; next; the following; also pr. [xia4 mian5]",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 3
 },
 {
  "simplified": "不但",
  "pinyin": "bu4 dan4",
  "english": "not only (... but also ...)",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 3
 },
 {
  "simplified": "不客气",
  "pinyin": "bu4 ke4 qi5",
  "english": "you're welcome; don't mention it; impolite; rude; blunt",
  "wordLength": 3,
  "isChengyu": false,
  "hskLevel": 1
 },
 {
  "simplified": "不断",
  "pinyin": "bu4 duan4",
  "english": "unceasing; uninterrupted; continuous; constant",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 5
 },
 {
  "simplified": "不管",
  "pinyin": "bu4 guan3",
  "english": "not to be concerned; regardless of; no matter",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 4
 },
 {
  "simplified": "世界",
  "pinyin": "shi4 jie4",
  "english": "world (CL:個|个[ge4])",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 4
 },
 {
  "simplified": "并且",
  "pinyin": "bing4 qie3",
  "english": "and; besides; moreover; furthermore; in addition",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 4
 },
 {
  "simplified": "并非",
  "pinyin": "bing4 fei1",
  "english": "really isn't",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 5
 },
 {
  "simplified": "中午",
  "pinyin": "zhong1 wu3",
  "english": "noon; midday; CL:個|个[ge4]",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 1
 },
 {
  "simplified": "中国",
  "pinyin": "Zhong1 guo2",
  "english": "China",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 1
 },
 {
  "simplified": "中心",
  "pinyin": "zhong1 xin1",
  "english": "center; heart; core",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 5
 },
 {
  "simplified": "主要",
  "pinyin": "zhu3 yao4",
  "english": "main; principal; major; primary",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 3
 },
 {
  "simplified": "主观",
  "pinyin": "zhu3 guan1",
  "english": "subjective",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 6
 },
 {
  "simplified": "主题",
  "pinyin": "zhu3 ti2",
  "english": "theme; subject",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 5
 },
 {
  "simplified": "之中",
  "pinyin": "zhi1 zhong1",
  "english": "inside; among; in the midst of (doing sth); during",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 5
 },
 {
  "simplified": "之前",
  "pinyin": "zhi1 qian2",
  "english": "before; prior to; ago; previously; beforehand",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 4
 },
 {
  "simplified": "乘坐",
  "pinyin": "cheng2 zuo4",
  "english": "to ride (in a vehicle)",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 4
 },
 {
  "simplified": "干净",
  "pinyin": "gan1 jing4",
  "english": "clean; neat",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 3
 },
 {
  "simplified": "了然",
  "pinyin": "liao3 ran2",
  "english": "to understand clearly; evident",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 6
 },
 {
  "simplified": "了解",
  "pinyin": "liao3 jie3",
  "english": "to understand; to realize; to find out",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 4
 },
 {
  "simplified": "事情",
  "pinyin": "shi4 qing5",
  "english": "affair; matter; thing; business; CL:件[jian4],樁|桩[zhuang1]",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 2
 },
 {
  "simplified": "互信",
  "pinyin": "hu4 xin4",
  "english": "mutual trust",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 6
 },
 {
  "simplified": "互动",
  "pinyin": "hu4 dong4",
  "english": "to interact; interactive",
  "wordLength": 2,
  "isChengyu": false,
  "hskLevel": 4
 },
 {
  "simplified": "一之为甚",
  "pinyin": "yi1 zhi1 wei2 shen4",
  "english": "once is more than enough (idiom)",
  "wordLength": 4,
  "isChengyu": true,
  "hskLevel": null
 }
];

const CONNECTIONS = ['sameCharacter', 'samePronunciation', 'differentTone', 'relatedInitial'] as const;

/** A chain of `count` played words after a starting word. Players alternate between `players` indexes. */
export function makeChain(count: number, players: number | string[] = 2): ResultChainEntry[] {
  const start: ResultChainEntry = { word: WORDS[0], playedBy: 'start', score: 0, connectionType: '' };
  const played = Array.from({ length: count }, (_, i) => {
    const by = Array.isArray(players) ? players[i % players.length] : i % players;
    const word = WORDS[(i + 1) % WORDS.length];
    const connectionType = CONNECTIONS[i % CONNECTIONS.length];
    const bonus = wordBonus(word.simplified);
    const timeBonus = 2 - (i % 3);
    const baseScore = linkPoints(connectionType, word.wordLength);
    const level = levelBonus(word.simplified);
    const score = baseScore + bonus.points + level.points + timeBonus;
    return { word, playedBy: by, score, connectionType, baseScore, levelBonus: level.points, timeBonus, bonusScore: bonus.points, bonusType: bonus.type };
  });
  return count < 0 ? [] : [start, ...played];
}
