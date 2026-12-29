'use client';

import { Fragment } from 'react';
import { MahjongTile } from '@/components/teahouse';
import { academyWord, gloss, judge, LINK_EXAMPLES, LINK_START, linkPair, pinyinTokens, syllableParts, type ExampleMove } from '@/lib/academy';
import { speak } from '@/lib/academy/speech';
import { pointsText } from '@/lib/gameRules';
import { INITIAL_GROUPS } from '@/lib/pinyin';
import { LINK_CATEGORIES, linkCategory, type LinkCategory } from '@/lib/linkCategory';
import { Split } from './SlideDeck';
import { Pinyin, Word, WordPair } from './parts';
import type { Slide } from './SlideDeck';
import styles from './academy.module.css';

/** Name and points are what the game gives this move, never typed here */
function read({ prev, next }: ExampleMove) {
  const before = academyWord(prev);
  const judged = judge(before, next);
  const category = linkCategory(judged.move.connectionType, judged.move.baseScore);
  const pair = linkPair(before, judged);
  if (!category || !pair || !judged.entry) throw new Error(`Not a link: ${prev} → ${next}`);
  return { category, pair, before, entry: judged.entry, points: category.points };
}

/** All four kinds of link in one view: the same word 今天, four answers. A tap on a word says it. */
export default function LinkCards() {
  return (
    <div className={styles.compare}>
      <Word word={LINK_START} mark="last" small />
      <ul className={styles.linkCards} aria-label="Four ways to connect">
        {LINK_CATEGORIES.map(c => <LinkCard key={c.id} move={LINK_EXAMPLES[c.id]} />)}
      </ul>
    </div>
  );
}

function LinkCard({ move }: { move: ExampleMove }) {
  const { category, entry, points } = read(move);
  const info = gloss(move.next)!;
  return (
    <li>
      <button type="button" className={styles.linkCard} onClick={() => speak(move.next)} aria-label={`${category.name}, ${pointsText(points)}. ${category.note} Hear ${move.next}, ${info.pinyin}, ${info.meaning}`}>
        <b className={styles.linkPoints}>+{points}</b>
        <span className={styles.linkText}><b className={styles.linkName}>{category.name}</b><span className={styles.linkNote}>{category.note}</span></span>
        <span className={styles.linkWord}>
          <span className={styles.linkTiles} lang="zh-CN">
            {[...move.next].map((char, i) => <span key={i} className={i === 0 ? styles.linkTile : undefined} data-side="first"><MahjongTile char={char} small last={i === 0} /></span>)}
          </span>
          <span className={styles.linkReading}><Pinyin entry={entry} mark="first" /><span className={styles.meaning}>{info.meaning}</span></span>
        </span>
      </button>
    </li>
  );
}

/** One kind of link on a page of its own: the two words, what connects, one sentence */
function LinkLesson({ category }: { category: LinkCategory }) {
  const move = LINK_EXAMPLES[category.id];
  const { before, entry, points } = read(move);
  const left = syllableParts(pinyinTokens(before).at(-1)!)!.marked;
  const right = syllableParts(pinyinTokens(entry)[0])!.marked;
  return (
    <div className={styles.lesson}>
      <Split>
        <>
          <WordPair prev={move.prev} next={move.next} />
          <p className={styles.match}>
            <span lang="zh-CN">{before.lastChar}</span> → <span lang="zh-CN">{entry.firstChar}</span>
            {category.id !== 'character' && <span className={styles.matchSound} lang="zh-Latn-pinyin">{left} → {right}</span>}
          </p>
        </>
        <>
          <p className={styles.points}><b className={styles.linkPoints}>+{points}</b></p>
          <p className={styles.idea}>{category.idea}</p>
          {category.id === 'similar' && <SameGroup left={before.pinyin} right={entry.pinyin} />}
          {category.id === 'single' && <LongAndShort />}
        </>
      </Split>
    </div>
  );
}

/** t and d side by side in their group, and the ending both syllables share */
function SameGroup({ left, right }: { left: string; right: string }) {
  const a = syllableParts(left.split(' ').at(-1)!)!;
  const b = syllableParts(right.split(' ')[0])!;
  const together = INITIAL_GROUPS.some(group => group.includes(a.initial) && group.includes(b.initial));
  if (!together) return null;
  return (
    <div className={styles.group} role="img" aria-label={`${a.initial} and ${b.initial} are in one sound group. Both end in ${a.final}.`}>
      {[a.initial, b.initial].map((initial, i) => <Fragment key={initial}>{i > 0 && <span>or</span>}<MahjongTile char={initial} small letters /></Fragment>)}
      <span>+</span><MahjongTile char={a.final} small letters last />
      <span className={styles.groupNote}>one sound group, same ending</span>
    </div>
  );
}

/** 电脑 and 电: the same sound, once in a longer word and once alone */
function LongAndShort() {
  return (
    <ul className={styles.versus} aria-label="A longer word and a one-character word">
      {[LINK_EXAMPLES.similar, LINK_EXAMPLES.single].map(move => {
        const { points } = read(move);
        const { length } = [...move.next];
        return <li key={move.next}><Word word={move.next} mark="first" small /><span>{length} {length === 1 ? 'character' : 'characters'}</span><b className={styles.linkPoints}>+{points}</b></li>;
      })}
    </ul>
  );
}

const lesson = (c: LinkCategory): Slide => ({ id: `link-${c.id}`, title: c.name, parts: [<LinkLesson key={c.id} category={c} />] });

/** The four kinds one after the other, then all of them compared */
export const linkSlides = (): Slide[] => [...LINK_CATEGORIES.map(lesson), { id: 'compare', title: 'Compare all four', parts: [<LinkCards key="cards" />] }];
