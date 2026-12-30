import { isVerifiedChengyu } from '@/lib/chengyu';
import type { DisplayPrefs } from '@/lib/vocabularyView';
import { collectionLabels } from '@/lib/collections';
import { difficultyLabel } from '@/lib/difficulty';
import { usageLabels, type Learning, type Example } from './learning';
import styles from './vocabularyScreen.module.css';

export function category(word:string, item?: Learning) {
  if (item?.category) return item.category;
  if (item?.collection) return collectionLabels[item.collection];
  if (item?.usage) return usageLabels[item.usage];
  if (isVerifiedChengyu(word)) return 'Chengyu';
  return [...word].length===1 ? 'Single character' : undefined;
}

export function ExampleText({ word, item, display, revealed }: {
  word:string; item: Learning; display: DisplayPrefs; revealed: boolean;
}) {
  const {example,reading,alternative}=item;
  const translate = display.showTranslation || revealed;
  const pinyin = display.showPinyin || revealed;
  if (!example) return null;
  const render = (entry: Example, pronunciation?: string, label = 'In this example') => <>
    {pronunciation ? (pinyin || translate) && <p>{label}{pinyin && ' · '+pronunciation}{translate && ' · '+entry.sense}</p>
      : translate && <p>In context · {entry.sense}</p>}
    <p lang="zh-Hans">{entry.sentence.split(word).map((part,i)=>
      <span key={i}>{i>0 && <strong>{word}</strong>}{part}</span>)}</p>
    {pinyin && <p lang="zh-Latn">{entry.pinyin}</p>}
    {translate && <p>{entry.english}</p>}
  </>;
  return <>
    {render(example, reading)}
    {alternative && render(alternative.example, alternative.reading, 'Another reading')}
  </>;
}

export default function ReadingNote({ word, item, code, display, revealed }: {
  word: string; item?: Learning; code?: number; display: DisplayPrefs; revealed: boolean;
}) {
  const label = [difficultyLabel(code), category(word,item)].filter(Boolean).join(' · ');
  if (!item?.example && !item?.estimate?.task) return label ? <span className={styles.level}>{label}</span> : null;
  const { example, estimate } = item;
  const translate = display.showTranslation || revealed;
  return (
    <details className={styles.reading} onToggle={event => {
      const note = event.currentTarget;
      if (note.open) note.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }}>
      <summary>
        {example ? 'Example' : 'Learning goal'}
        <span className="sr-only"> for {word}</span>
        {label && <span className={styles.level}> · {label}</span>}
      </summary>
      <ExampleText word={word} item={item} display={display} revealed={revealed} />
      {estimate?.task && translate && <p className={styles.goal}>Goal · {estimate.task}</p>}
      {!translate && !example && <p>Tap the word above to reveal the goal.</p>}
    </details>
  );
}
