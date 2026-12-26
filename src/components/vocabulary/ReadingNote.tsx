import { coreRank } from '@/lib/coreVocabulary';
import type { DisplayPrefs } from '@/lib/vocabularyView';
import { collectionLabels } from '@/lib/collections';
import { usageLabels, levelLabel, type Learning } from './learning';
import styles from './vocabularyScreen.module.css';

export default function ReadingNote({ word, item, level, display, revealed }: {
  word: string; item?: Learning; level: number | null; display: DisplayPrefs; revealed: boolean;
}) {
  const rank = coreRank(word);
  if (!level && !item && !rank) return null;
  const label = [item?.collection ? collectionLabels[item.collection] : item?.usage && usageLabels[item.usage], level && levelLabel(level, item?.estimate), rank && 'Rank #' + rank].filter(Boolean).join(' · ');
  if (!item?.example && !item?.estimate?.task) return <span className={styles.level}>{label}</span>;
  const { example, estimate } = item;
  const translate = display.showTranslation || revealed;
  const [before, ...after] = example?.sentence.split(word) ?? [];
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
      {item.reading && (display.showPinyin || revealed) && <p>In this example · {item.reading}</p>}
      {example && <>
        {translate && <p>{item.collection ? 'Meaning' : example.topic[0].toUpperCase() + example.topic.slice(1)} · {example.sense}</p>}
        <p lang="zh-Hans">{before}<strong>{word}</strong>{after.join(word)}</p>
        {(display.showPinyin || revealed) && <p lang="zh-Latn">{example.pinyin}</p>}
        {translate && <p>{example.english}</p>}
      </>}
      {estimate?.task && translate && <p className={styles.goal}>Goal · {estimate.task}</p>}
      {!translate && !example && <p>Tap the word above to reveal the goal.</p>}
    </details>
  );
}
