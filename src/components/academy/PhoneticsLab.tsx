'use client';

import { useState } from 'react';
import { MahjongTile, TeahouseChoices } from '@/components/teahouse';
import {
  ANATOMY_WORD, academyWord, CLOSE_FINAL_MOVES, FINAL_FAMILIES, firstParts, gloss, GLIDES, NO_INITIAL_WORDS, pinyinTokens, SOUND_FAMILIES, SPECIAL_RULES, SPELLINGS, syllableParts, TONE_WORDS,
} from '@/lib/academy';
import { listening } from '@/lib/academy/listening';
import { FINAL_PAIRS, GROUP_NAMES, INITIAL_GROUPS, parseSyllable } from '@/lib/pinyin';
import { speak } from '@/lib/academy/speech';
import ListeningStep, { type Heard } from './Listening';
import MouthDiagram from './MouthDiagram';
import { ColouredSyllable, MoveCard, SpeakButton, SpeechNote } from './parts';
import { RememberedDeck, useRoom } from './Room';
import { Split, type Slide } from './SlideDeck';
import { SoundKey } from './SoundKey';
import styles from './academy.module.css';

type Topic = 'syllable' | 'listen' | 'tones' | 'initials' | 'finals' | 'groups' | 'special';
const TOPICS: readonly { value: Topic; label: string; detail: string }[] = [
  { value: 'syllable', label: 'Syllable', detail: 'its three parts' }, { value: 'listen', label: 'Listening', detail: 'tell sounds apart' }, { value: 'tones', label: 'Tones', detail: 'the melody' },
  { value: 'initials', label: 'Initials', detail: 'first sounds' }, { value: 'finals', label: 'Finals', detail: 'endings' }, { value: 'groups', label: 'Game groups', detail: 'what connects' },
  { value: 'special', label: 'Special rules', detail: 'me, er and -r' },
];

const TONE_NAMES = ['', 'High and level', 'Rising', 'Low, dips', 'Falling', 'Light and short'];
/** The pitch of each tone on the usual five-step scale (55, 35, 214, 51), drawn in a box of 48 × 32; the neutral tone is a dot */
const TONE_LINES = ['', 'M4 5 H44', 'M4 17 L44 5', 'M4 22 L20 28 L44 10', 'M4 5 L44 28', 'M23 17 H25'];

/** How Mandarin sounds are made, and, clearly apart from that, how the game groups them: a page of topics, and a deck of pages for each */
export default function PhoneticsLab() {
  const { onOpen } = useRoom();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [seen, setSeen] = useState<readonly Topic[]>([]);
  const [heard, setHeard] = useState<readonly Heard[]>(() => listening.map(() => ({ played: false, picked: null })));

  if (topic === null) {
    const next = TOPICS.find(t => !seen.includes(t.value));
    return (
      <RememberedDeck key="topics" id="phonetics" name="Phonetics Lab" onBack={() => onOpen('menu')} onFinish={() => (next ? setTopic(next.value) : onOpen('menu'))} finishLabel={next ? 'Next' : 'Finish'} slides={[
        { id: 'topics', title: 'Choose a topic', parts: [
          <TeahouseChoices key="topics" className={`${styles.two} ${styles.topics}`} layout="grid" label="Parts of the lab" value={null} onChange={setTopic} options={TOPICS.map(t => ({ value: t.value, label: t.label, detail: seen.includes(t.value) ? 'done ✓' : t.detail }))} />,
        ] },
      ]} />
    );
  }
  const slides: Record<Topic, () => Slide[]> = {
    syllable: syllableSlides, tones: toneSlides, initials: initialSlides, finals: finalSlides, groups: groupSlides, special: specialSlides,
    listen: () => listening.map((task, i) => ({
      id: task.target, title: 'What do you hear?', layout: 'top',
      parts: [<ListeningStep key="listen" index={i} state={heard[i]} onChange={state => setHeard(heard.map((h, k) => (k === i ? state : h)))} />, <SpeechNote key="note" />],
    })),
  };
  const { label } = TOPICS.find(t => t.value === topic)!;
  return (
    <RememberedDeck key={topic} id={`phonetics:${topic}`} name={label} slides={slides[topic]()} finishLabel="Topics" onBack={() => setTopic(null)}
      onFinish={() => { setSeen(seen.includes(topic) ? seen : [...seen, topic]); setTopic(null); }} />
  );
}

/** An example word: one syllable is coloured, the speaker says the word */
function Example({ label, word, at = 0, syllables = false }: { label?: string; word: string; at?: number; /** The coloured syllable can be heard alone */ syllables?: boolean }) {
  return (
    <div className={styles.example}>
      {label && <b className={styles.sound}>{label}</b>}
      <span className={styles.exampleText}>
        <span><span className={styles.han} lang="zh-CN">{word}</span> <span lang="zh-Latn-pinyin">{pinyinTokens(academyWord(word)).map((t, i) => <span key={i}>{i > 0 && ' '}{i === at ? (syllables
          ? <button type="button" className={styles.listenSyllable} aria-label={`Hear syllable ${syllableParts(t)?.marked}`} onClick={() => speak(word[at])}><ColouredSyllable token={t} /></button>
          : <ColouredSyllable token={t} />) : syllableParts(t)?.marked ?? t}</span>)}</span></span>
        <span className={styles.meaning}>{gloss(word)?.meaning}</span>
      </span>
      <SpeakButton word={word} />
    </div>
  );
}

function syllableSlides(): Slide[] {
  const p = firstParts(academyWord(ANATOMY_WORD))!;
  const big = <p className={styles.big}><ColouredSyllable token={pinyinTokens(academyWord(ANATOMY_WORD))[0]} /> <SpeakButton word={ANATOMY_WORD[0]} label="Hear 国" /></p>;
  return [
    { id: 'one', title: 'One character, one syllable', parts: [
      <div key="one"><p>A syllable is one beat of speech. Most Chinese characters take one beat. Try <span lang="zh-CN">国</span> (country).</p>{big}<p>The colours mean the same everywhere in the Academy.</p><SpeechNote /></div>,
    ] },
    { id: 'parts', title: 'The three parts', parts: [
      <div key="initial" className={`${styles.anatomy} ${styles.initial}`}><span>{p.initial}</span><p><b>Initial <span lang="zh-CN">声母</span></b> The starting sound, like g in guó. Some syllables start with a vowel instead.</p></div>,
      <div key="final" className={`${styles.anatomy} ${styles.final}`}><span>{p.final}</span><p><b>Final <span lang="zh-CN">韵母</span></b> The rest of the sound, like uo in guó. Some endings include n or ng.</p></div>,
      <div key="tone" className={`${styles.anatomy} ${styles.tone}`}><span>´</span><p><b>Tone <span lang="zh-CN">声调</span></b> The melody. Here it is tone {p.tone}, which rises.</p></div>,
    ] },
  ];
}

function toneSlides(): Slide[] {
  return [
    { id: 'why', title: 'How tones change meaning', parts: [
      <div key="why"><p>Compare mā (mother) and mǎ (horse). The tone changes the meaning.</p><p>In the game, both count as <i>ma</i> when you connect words.</p><SpeechNote /></div>,
    ] },
    { id: 'tones', title: 'The tones', layout: 'grid', parts: TONE_WORDS.map(({ word, at }) => {
      const token = pinyinTokens(academyWord(word))[at];
      const tone = syllableParts(token)!.tone;
      return (
        <div key={word} className={styles.example}>
          <svg className={styles.toneLine} viewBox="0 0 48 32" aria-hidden="true"><path d={TONE_LINES[tone]} /></svg>
          <span className={styles.exampleText}>
            <span><b className={styles.tone}>{syllableParts(token)!.marked}</b> · {tone === 5 ? 'neutral tone' : `tone ${tone}`}: {TONE_NAMES[tone].toLowerCase()}</span>
            <span className={styles.meaning}><span className={styles.han} lang="zh-CN">{word}</span> {gloss(word)?.pinyin}, {gloss(word)?.meaning}</span>
          </span>
          <SpeakButton word={word} />
        </div>
      );
    }) },
  ];
}

function initialSlides(): Slide[] {
  return [
    { id: 'where', title: 'Where the sound is made', parts: [
      <div key="where"><p>Here are six ways to group sounds by where you make them. The dot in each picture marks the spot.</p><p>Tap the underlined syllable to hear it alone, or the speaker to hear the word.</p><SpeechNote /></div>,
    ] },
    ...SOUND_FAMILIES.map((family): Slide => ({
      id: family.place, title: `${family.name} · ${family.zh}`, layout: 'grid',
      parts: [
        <div key="how" data-wide><Split><MouthDiagram place={family.place} label={family.where} /><p><b>{family.where}.</b> {family.how}</p></Split></div>,
        ...Object.entries(family.words).map(([label, word]) => <Example key={label} syllables label={label} word={word} />),
      ],
    })),
    { id: 'glides', title: 'What about y and w?', layout: 'grid', parts: GLIDES.flatMap(g => [<p key={g.letter} data-wide>{g.text}</p>, ...g.words.map(word => <Example key={word} label={g.letter} word={word} />)]) },
    { id: 'none', title: 'No initial at all', layout: 'grid', parts: [
      <p key="text" data-wide>Some sounds start with a vowel. To match by sound, look for another vowel start with a matching ending.</p>,
      ...NO_INITIAL_WORDS.map(word => <Example key={word} word={word} />),
    ] },
  ];
}

const sayFinal = (final: string) => (final === '-i' ? 'i (buzz)' : final);

function finalSlides(): Slide[] {
  return [
    ...FINAL_FAMILIES.map((family, i): Slide => ({
      id: family.name, title: family.name, layout: 'grid',
      parts: [
        <div key="text" data-wide>{i === 0 && <SoundKey />}<p><b><span lang="zh-CN">{family.zh}</span></b> {family.text}</p></div>,
        ...Object.entries(family.words).map(([final, word]) => <Example key={final} label={sayFinal(final)} word={word} />),
      ],
    })),
    { id: 'spellings', title: 'Spellings that hide a sound', parts: [
      <p key="text">Pinyin shortens some endings. The game compares the full sound, not the letters.</p>,
      ...SPELLINGS.map(s => <div key={s.written} className={styles.spelling}><b>{s.written} <span aria-hidden="true">→</span> <span className={styles.final}>{sayFinal(parseSyllable(s.written)!.final)}</span></b><span>{s.note}</span></div>),
    ] },
    { id: 'close', title: 'Close finals', parts: [
      <p key="rule" className={styles.gameRule}><b>A rule of MandoMino:</b> these pairs count as close, in both directions: {FINAL_PAIRS.map(([a, b]) => `${a}–${b}`).join(', ')}. They are not chained, so an–ang does not lead to en or eng.</p>,
      ...Object.entries(CLOSE_FINAL_MOVES).map(([pair, m]) => <MoveCard key={pair} prev={m.prev} next={m.next} />),
    ] },
  ];
}

function groupSlides(): Slide[] {
  return [
    { id: 'groups', title: 'The four groups of the game', parts: [
      <p key="rule" className={styles.gameRule}><b>This is a rule of MandoMino, not phonetics.</b> The six families are gathered into four larger groups so that more words can connect.</p>,
      ...GROUP_NAMES.map((name, i) => {
        const [en, zh] = name.split(' / ');
        return (
          <div key={name} className={styles.groupRow}>
            <b>{en}{zh && <> · <span lang="zh-CN">{zh}</span></>}</b>
            <span className={styles.stones} role="img" aria-label={INITIAL_GROUPS[i].join(', ')}>{INITIAL_GROUPS[i].map(initial => <MahjongTile key={initial} char={initial} small letters />)}</span>
          </div>
        );
      }),
    ] },
    { id: 'similar', title: 'Similar Sound', parts: [
      <p key="text">Try <b>tiān → diàn</b>. The t and d belong to the same group and both end in ian. That gives you a <b>Similar Sound</b>.</p>,
      <MoveCard key="yes" prev="飞机" next="汽车" />,
      <MoveCard key="no" prev="老师" next="四季" />,
    ] },
  ];
}

const specialSlides = (): Slide[] => SPECIAL_RULES.map(rule => ({
  id: rule.id, title: rule.title,
  parts: [
    <p key="text">{rule.text}</p>,
    <p key="why" className={styles.gameRule}><b>Why?</b> {rule.why}</p>,
    ...rule.moves.map(m => <MoveCard key={m.prev + m.next} prev={m.prev} next={m.next} />),
  ],
}));
