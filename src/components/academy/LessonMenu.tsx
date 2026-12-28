'use client';

import { useState } from 'react';
import { TeahouseButton, TeahouseDialog } from '@/components/teahouse';
import KeyboardTip from '@/components/KeyboardTip';
import type { ChoicePageProps } from '@/components/PinyinPicker';
import type { StudyMenuProps } from '@/components/TeahouseTable';
import { toToneMarks } from '@/lib/pinyin';
import { formatDefinition } from '@/lib/definition';
import { LESSONS, gloss } from '@/lib/academy';
import Frame from './Frame';
import SlideDeck, { type Slide } from './SlideDeck';
import { SpeakButton } from './parts';
import styles from './guidedMatch.module.css';

/** On a practice table the player can review any earlier word without losing the current answer. */
export default function LessonMenu({ subtitle, seat, history, onOpen }: StudyMenuProps) {
  const [open, setOpen] = useState(false);
  const show = (value: boolean) => { setOpen(value); onOpen?.(value); };
  const close = () => show(false);
  const slides: Slide[] = [
    { id: 'history', title: 'Word history', layout: 'grid', parts: history.length ? history.map(item => (
      <div key={item.key} className={styles.played}>
        <div><b lang="zh-CN">{item.hanzi}</b> · {toToneMarks(item.pinyin)}<br />
          {gloss(item.hanzi)?.meaning ?? formatDefinition(item.english, 1)} · {item.start ? 'Start' : `You +${item.score}`}
        </div>
        <SpeakButton word={item.hanzi} />
      </div>
    )) : [<p key="empty">Your earlier words will appear here as you play.</p>] },
    { id: 'keyboard', title: 'Pinyin input', parts: [
      <p key="find">Type a whole word, tap Find, pick the characters, then tap Play. With a Chinese keyboard pick the characters directly.</p>,
      <KeyboardTip key="tip" />,
    ] },
  ];
  if (onOpen) slides.unshift({ id: 'chapters', title: 'Lessons', parts: LESSONS.map((lesson, i) => (
    <div key={lesson.id}><b>{i + 1}. {lesson.title}</b> · <span lang="zh-CN">{lesson.start}</span><br />{lesson.task}</div>
  )) });
  return <>
    <TeahouseButton size="sm" className={styles.lessonMenu} aria-haspopup="dialog" onClick={() => show(true)}>
      <span>{subtitle} ▾</span>
      <span className={styles.points}>{seat.score} pts {seat.lives !== undefined && <span aria-label={seat.lives + ' lives'}>{'♥'.repeat(seat.lives)}</span>}</span>
    </TeahouseButton>
    {open && <TeahouseDialog open portal scrollContent title="Practice" onClose={close}>
      <Frame label="Practice menu" right={{text: 'Close', onClick: close}}>
        <SlideDeck name="Practice menu" slides={slides} onFinish={close} finishLabel="Resume" />
      </Frame>
    </TeahouseDialog>}
  </>;
}


/** Long lists (for example shi) are split at word boundaries. */
export function ChoicePages({ choices, seconds, close }: ChoicePageProps) {
  return <TeahouseDialog open portal scrollContent title="Choose your word" onClose={close}>
    <Frame label="Chinese words" right={{ text: 'Edit', onClick: close }}>
      <SlideDeck name="Word choices" onFinish={close} finishLabel="Edit" slides={[{
        id: 'options', title: seconds === undefined ? 'Pick a word, then tap Play' : `Pick a word · ${seconds}s left`,
        layout: 'grid', parts: choices,
      }]} />
    </Frame>
  </TeahouseDialog>;
}
