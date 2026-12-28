'use client';

import { useState } from 'react';
import { TeahouseChoices } from '@/components/teahouse';
import { MahjongTile } from '@/components/teahouse';
import {
  ANATOMY_WORD, academyWord, CLOSE_FINAL_MOVES, FINAL_FAMILIES, firstParts, gloss, GLIDES, NO_INITIAL_WORDS, pinyinTokens, SOUND_FAMILIES, SPECIAL_RULES, SPELLINGS, syllableParts, TONE_WORDS, type MouthPlace,
} from '@/lib/academy';
import { FINAL_PAIRS, GROUP_NAMES, INITIAL_GROUPS, parseSyllable } from '@/lib/pinyin';
import Listening from './Listening';
import { speak, stopSpeaking } from '@/lib/academy/speech';
import MouthDiagram from './MouthDiagram';
import { ColouredSyllable, Heading, MoveCard, SpeakButton, SpeechNote } from './parts';
import { SoundKey } from './SoundKey';
import styles from './academy.module.css';

type Part = 'listen' | 'syllable' | 'tones' | 'initials' | 'groups' | 'finals' | 'special';
const PARTS: readonly { value: Part; label: string }[] = [
  { value: 'syllable', label: 'Syllable' }, { value: 'listen', label: 'Listening' }, { value: 'tones', label: 'Tones' }, { value: 'initials', label: 'Initials' },
  { value: 'finals', label: 'Finals' }, { value: 'groups', label: 'Game groups' }, { value: 'special', label: 'Special rules' },
];

const TONE_NAMES = ['', 'High and level', 'Rising', 'Low, dips', 'Falling', 'Light and short'];
/** The pitch of each tone on the usual five-step scale (55, 35, 214, 51), drawn in a box of 48 × 32; the neutral tone is a dot */
const TONE_LINES = ['', 'M4 5 H44', 'M4 17 L44 5', 'M4 22 L20 28 L44 10', 'M4 5 L44 28', 'M23 17 H25'];

/** How Mandarin sounds are made, and, clearly apart from that, how the game groups them */
export default function PhoneticsLab() {
  const [part, setPart] = useState<Part>('syllable');
  return (
    <>
      <TeahouseChoices label="Parts of the lab" value={part} onChange={next => { stopSpeaking(); setPart(next); }} options={PARTS} />
      <SpeechNote />
      <section key={part}>
        {part === 'listen' && <Listening />}
        {part === 'syllable' && <SyllablePart />}
        {part === 'tones' && <TonesPart />}
        {part === 'initials' && <InitialsPart />}
        {part === 'groups' && <GroupsPart />}
        {part === 'finals' && <FinalsPart />}
        {part === 'special' && <SpecialPart />}
      </section>
    </>
  );
}

/** A row of example words: the first syllable is coloured, a tap says the word */
function Examples({ items, syllables = false }: { syllables?: boolean; items: readonly { label?: string; word: string; at?: number }[] }) {
  return (
    <ul className={styles.examples}>
      {items.map(({ label, word, at = 0 }) => (
        <li key={(label ?? '') + word}>
          {label && <b className={styles.sound}>{label}</b>}
          <span className={styles.exampleText}>
            <span><span className={styles.han} lang="zh-CN">{word}</span> <span lang="zh-Latn-pinyin">{pinyinTokens(academyWord(word)).map((t, i) => <span key={i}>{i > 0 && ' '}{i === at ? (syllables
              ? <button type="button" className={styles.listenSyllable} aria-label={`Hear syllable ${syllableParts(t)?.marked}`} onClick={()=>speak(word[at])}><ColouredSyllable token={t} /></button>
              : <ColouredSyllable token={t} />) : syllableParts(t)?.marked ?? t}</span>)}</span></span>
            <span className={styles.meaning}>{gloss(word)?.meaning}</span>
          </span>
          <SpeakButton word={word} />
        </li>
      ))}
    </ul>
  );
}

function SyllablePart() {
  const p = firstParts(academyWord(ANATOMY_WORD))!;
  return (
    <>
      <Heading>One character, one syllable</Heading>
      <p>Nearly every Chinese character is one syllable. A syllable has up to three parts. Take <span lang="zh-CN">国</span>, country:</p>
      <p className={styles.big}><ColouredSyllable token={pinyinTokens(academyWord(ANATOMY_WORD))[0]} /> <SpeakButton word={ANATOMY_WORD[0]} label="Hear 国" /></p>
      <dl className={styles.anatomy}>
        <div className={styles.initial}><dt>{p.initial}</dt><dd><b>Initial <span lang="zh-CN">声母</span></b> The consonant at the start. Some syllables have none.</dd></div>
        <div className={styles.final}><dt>{p.final}</dt><dd><b>Final <span lang="zh-CN">韵母</span></b> Everything after it: the vowels and a closing n or ng.</dd></div>
        <div className={styles.tone}><dt>´</dt><dd><b>Tone <span lang="zh-CN">声调</span></b> The melody. Here it is tone {p.tone}, which rises.</dd></div>
      </dl>
      <p>The colours mean the same everywhere in the Academy.</p>
    </>
  );
}

function TonesPart() {
  return (
    <>
      <Heading>Same syllable, other tone, other word</Heading>
      <p>Tones change the meaning, so they matter when you speak. For a link in the game they do not: any <i>ma</i> connects with any other <i>ma</i>.</p>
      <ul className={styles.examples}>
        {TONE_WORDS.map(({ word, at }) => {
          const token = pinyinTokens(academyWord(word))[at];
          const tone = syllableParts(token)!.tone;
          return (
            <li key={word}>
              <svg className={styles.toneLine} viewBox="0 0 48 32" aria-hidden="true"><path d={TONE_LINES[tone]} /></svg>
              <span className={styles.exampleText}>
                <span><b className={styles.tone}>{syllableParts(token)!.marked}</b> · {tone === 5 ? 'neutral tone' : `tone ${tone}`}: {TONE_NAMES[tone].toLowerCase()}</span>
                <span className={styles.meaning}><span className={styles.han} lang="zh-CN">{word}</span> {gloss(word)?.pinyin}, {gloss(word)?.meaning}</span>
              </span>
              <SpeakButton word={word} />
            </li>
          );
        })}
      </ul>
    </>
  );
}

function InitialsPart() {
  const [place, setPlace] = useState<MouthPlace>('lips');
  const family = SOUND_FAMILIES.find(f => f.place === place)!;
  return (
    <>
      <Heading>Where the sound is made</Heading>
      <p>Here are six ways to group sounds by where you make them. The dot marks the spot. Tap the underlined syllable to hear it alone, or the speaker to hear the word.</p>
      <TeahouseChoices label="Families of initials" value={place} onChange={setPlace} options={SOUND_FAMILIES.map(f => ({ value: f.place, label: f.name, detail: Object.keys(f.words).join(' ') }))} />
      <div key={place} aria-live="polite">
        <Heading>{family.name} · <span lang="zh-CN">{family.zh}</span></Heading>
        <MouthDiagram place={place} label={family.where} />
        <p><b>{family.where}.</b> {family.how}</p>
        <Examples syllables items={Object.entries(family.words).map(([label, word]) => ({ label, word }))} />
      </div>
      <Heading>What about y and w?</Heading>
      {GLIDES.map(g => <div key={g.letter}><p>{g.text}</p><Examples items={g.words.map(word => ({ label: g.letter, word }))} /></div>)}
      <Heading>No initial at all</Heading>
      <p>Some syllables start straight with the vowel. In the game they only link to each other.</p>
      <Examples items={NO_INITIAL_WORDS.map(word => ({ word }))} />
    </>
  );
}

function GroupsPart() {
  return (
    <>
      <Heading>The four groups of the game</Heading>
      <p className={styles.gameRule}><b>This is a rule of MandoMino, not phonetics.</b> The six families are gathered into four larger groups so that more words can connect.</p>
      <ul className={styles.groups}>
        {GROUP_NAMES.map((name, i) => {
          const [en, zh] = name.split(' / ');
          return (
            <li key={name}>
              <b>{en}{zh && <> · <span lang="zh-CN">{zh}</span></>}</b>
              <span className={styles.stones} role="img" aria-label={INITIAL_GROUPS[i].join(', ')}>{INITIAL_GROUPS[i].map(initial => <MahjongTile key={initial} char={initial} small letters />)}</span>
            </li>
          );
        })}
      </ul>
      <p>Two different first sounds of one group make a <b>Similar Sound</b> when the endings also fit. y and w are placed by their letter.</p>
      <MoveCard prev="飞机" next="汽车" />
      <MoveCard prev="老师" next="四季" />
    </>
  );
}

const sayFinal = (final: string) => (final === '-i' ? 'i (buzz)' : final);

function FinalsPart() {
  const [name, setName] = useState(FINAL_FAMILIES[0].name);
  const family = FINAL_FAMILIES.find(f => f.name === name)!;
  return (
    <>
      <Heading>The endings</Heading>
      <SoundKey />
      <TeahouseChoices label="Families of finals" value={name} onChange={setName} options={FINAL_FAMILIES.map(f => ({ value: f.name, label: f.name }))} />
      <div key={name} aria-live="polite">
        <p><b><span lang="zh-CN">{family.zh}</span></b> {family.text}</p>
        <Examples items={Object.entries(family.words).map(([final, word]) => ({ label: sayFinal(final), word }))} />
      </div>
      <Heading>Spellings that hide a sound</Heading>
      <p>Pinyin shortens some endings. The game compares the full sound, not the letters.</p>
      <dl className={styles.spellings}>
        {SPELLINGS.map(s => {
          const parsed = parseSyllable(s.written)!;
          return <div key={s.written}><dt>{s.written} <span aria-hidden="true">→</span> <span className={styles.final}>{sayFinal(parsed.final)}</span></dt><dd>{s.note}</dd></div>;
        })}
      </dl>
      <Heading>Close finals</Heading>
      <p className={styles.gameRule}><b>A rule of MandoMino:</b> these pairs count as close, in both directions: {FINAL_PAIRS.map(([a, b]) => `${a}–${b}`).join(', ')}. They are not chained, so an–ang does not lead to en or eng.</p>
      {Object.entries(CLOSE_FINAL_MOVES).map(([pair, m]) => <MoveCard key={pair} prev={m.prev} next={m.next} />)}
    </>
  );
}

function SpecialPart() {
  return (
    <>
      {SPECIAL_RULES.map(rule => (
        <div key={rule.id}>
          <Heading>{rule.title}</Heading>
          <p>{rule.text}</p>
          <p className={styles.gameRule}><b>Why?</b> {rule.why}</p>
          {rule.moves.map(m => <MoveCard key={m.prev + m.next} prev={m.prev} next={m.next} />)}
        </div>
      ))}
    </>
  );
}
