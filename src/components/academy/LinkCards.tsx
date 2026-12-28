'use client';

import { useState } from 'react';
import { MahjongTile } from '@/components/teahouse';
import { academyWord, gloss, judge, LINK_EXAMPLES, linkPair, type ExampleMove } from '@/lib/academy';
import { speak } from '@/lib/academy/speech';
import { LINK_CATEGORIES, linkCategory } from '@/lib/linkCategory';
import { Pinyin } from './parts';
import styles from './academy.module.css';

/** The four kinds of link, one small card each: name, points, two words on tiles with the link in colour, pinyin and meaning. A tap on a word says it. */
export default function LinkCards() {
  return (
    <ul className={styles.linkCards} aria-label="Four ways to connect">
      {LINK_CATEGORIES.map(c => <LinkCard key={c.id} move={LINK_EXAMPLES[c.id]} />)}
    </ul>
  );
}

/** Name and points are what the game gives this move, never typed here */
function LinkCard({ move: { prev, next } }: { move: ExampleMove }) {
  const [taps, setTaps] = useState(0);
  const before = academyWord(prev);
  const judged = judge(before, next);
  const category = linkCategory(judged.move.connectionType, judged.move.baseScore);
  const pair = linkPair(before, judged);
  if (!category || !pair) return null;
  const tap = (word: string) => { setTaps(n => n + 1); speak(word); };
  return (
    <li className={styles.linkCard}>
      <div className={styles.linkHead}>
        <span><b className={styles.linkName}>{category.name}</b> <span className={styles.linkNote}>{category.note}</span></span>
        <b className={styles.linkPoints}>+{judged.move.baseScore}</b>
      </div>
      <div className={styles.linkPair}>
        <LinkWord word={prev} side="last" taps={taps} onTap={tap} />
        <span className={styles.linkSound} aria-label={`${pair.left} ${pair.same ? 'is the same as' : 'sounds like'} ${pair.right}`} role="img">
          <span className={styles.arrow}>→</span>
          <span>{pair.left} {pair.same ? '=' : '≈'} {pair.right}</span>
        </span>
        <LinkWord word={next} side="first" taps={taps} onTap={tap} />
      </div>
    </li>
  );
}

function LinkWord({ word, side, taps, onTap }: { word: string; side: 'first' | 'last'; taps: number; onTap: (word: string) => void }) {
  const chars = [...word];
  const at = side === 'first' ? 0 : chars.length - 1;
  const info = gloss(word)!;
  return (
    <button type="button" className={styles.linkWord} onClick={() => onTap(word)} aria-label={`Hear ${word}, ${info.pinyin}, ${info.meaning}`}>
      {/* a new key plays the small movement of the connecting tiles again */}
      <span className={styles.linkTiles} key={taps} lang="zh-CN">
        {chars.map((char, i) => <span key={i} className={i === at ? styles.linkTile : undefined} data-side={side}><MahjongTile char={char} small last={i === at} /></span>)}
      </span>
      <Pinyin entry={academyWord(word)} mark={side} />
      <span className={styles.meaning}>{info.meaning}</span>
    </button>
  );
}
