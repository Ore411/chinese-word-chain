'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { formatDefinition } from '@/lib/definition';
import { SIGN_TITLES, VOCABULARY_SIGN_ZH } from '@/lib/signTitle';
import {
  TeahouseScreen, TeahouseScroll, TeahouseVocabularyRow, TeahouseSearchField, TeahouseButton, TeahouseDialog,
  TeahouseNotification, TeahouseToggle, TeahouseIcon,
} from '@/components/teahouse';
import { getSavedWords, deleteWord, getDueWords, ensureSrs, type SavedWord } from '@/lib/vocabulary';
import {
  filterWords, sortWords, countText, parseDisplayPrefs, meaningsOf, DISPLAY_KEY, DEFAULT_DISPLAY, HSK_FILTERS, SORT_KEYS,
  type HskFilter, type SortKey, type DisplayPrefs,
} from '@/lib/vocabularyView';
import { coreRank, withinFrequency } from '@/lib/coreVocabulary';
import ReadingNote from './ReadingNote';
import { collectionLabels, type Collection } from '@/lib/collections';
import { levelLabel, type LearningIndex } from './learning';
import { lexicalId } from '../../../scripts/lexicon/identity';
import styles from './vocabularyScreen.module.css';

/** Where the saved words come from. The page uses the real storage; the development preview passes test data instead. */
export interface VocabularyStore {
  getWords: () => SavedWord[];
  deleteWord: (hanzi: string) => void;
  getDueCount: () => number;
}

export const realVocabularyStore: VocabularyStore = {
  getWords: getSavedWords,
  deleteWord,
  getDueCount: () => getDueWords().length,
};

const dateText = (iso: string | null | undefined) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
};

type Dialog = null | { kind: 'menu' | 'delete'; word: SavedWord } | { kind: 'details'; word: SavedWord; now: number } | { kind: 'options' };

/**
 * My Vocabulary (生词本): the saved words on a hanging scroll, with search, a compact options sheet (filter, sort,
 * what to show), word details, deletion and a button to the flashcards. The words themselves are only read, and
 * deleted one at a time after a confirmation; nothing here changes how they are saved or scheduled.
 */
export default function VocabularyScreen({ store = realVocabularyStore, hskUrl = '/hsk-levels.json' }: { store?: VocabularyStore; hskUrl?: string }) {
  const [words, setWords] = useState<SavedWord[]>([]);
  const [dueCount, setDueCount] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const [query, setQuery] = useState('');
  const [applied, setApplied] = useState('');           // the query the list uses; it waits while a Chinese candidate is being chosen
  const composing = useRef(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  const [hsk, setHsk] = useState<HskFilter>('all');
  const [sort, setSort] = useState<SortKey>('recent');
  const [display, setDisplay] = useState<DisplayPrefs>(DEFAULT_DISPLAY);
  const [revealed, setRevealed] = useState<Set<string>>(() => new Set());
  const [levels, setLevels] = useState<Record<string, number> | null>(null);
  const [learningFailed, setLearningFailed] = useState(false);
  const [learning, setLearning] = useState<LearningIndex | null>(null);
  const [usage, setUsage] = useState<'all' | 'modern' | Collection>('all');
  const [frequency, setFrequency] = useState(0);
  const [examplesOnly, setExamplesOnly] = useState(false);
  const [levelsFailed, setLevelsFailed] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(null);

  const refresh = useCallback(() => {
    setWords(store.getWords().map(w => ({ ...w, meaning: formatDefinition(w.meaning) })));
    setDueCount(store.getDueCount());
  }, [store]);

  // Read the saved words and the display preferences once, in the browser (they only exist there)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    setDisplay(parseDisplayPrefs(localStorage.getItem(DISPLAY_KEY)));
    setLoaded(true);
  }, [refresh]);

  // The HSK levels come from the project's one HSK list (a small file derived from the dictionary)
  useEffect(() => {
    let alive = true;
    fetch(hskUrl).then(r => (r.ok ? r.json() : Promise.reject())).then(data => { if (alive) setLevels(data); }).catch(() => { if (alive) setLevelsFailed(true); });
    return () => { alive = false; };
  }, [hskUrl]);

  const hasWords = words.length > 0;
  // Optional, read-only overlay. No saved terms are sent to the server.
  useEffect(() => {
    if (!hasWords) return;
    const controller = new AbortController();
    fetch('/learning-v1.json', { signal: controller.signal })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(data => { if (!controller.signal.aborted) setLearning(data); })
      .catch(() => { if (!controller.signal.aborted) setLearningFailed(true); });
    return () => controller.abort();
  }, [hasWords]);

  const hskOf = useCallback((hanzi: string) =>
    levels?.[hanzi] ?? learning?.[lexicalId(hanzi)]?.estimate?.level ?? null, [levels, learning]);

  const shown = useMemo(() => sortWords(filterWords(words, applied, hsk, hskOf)
    .filter(w => usage === 'all' || (usage === 'modern'
      ? learning?.[lexicalId(w.hanzi)]?.usage === 'modern'
      : learning?.[lexicalId(w.hanzi)]?.collection === usage))
    .filter(w => withinFrequency(w.hanzi, frequency))
    .filter(w => !examplesOnly || learning?.[lexicalId(w.hanzi)]?.example), sort, hskOf),
    [words, applied, hsk, sort, hskOf, examplesOnly, learning, frequency, usage]);

  // A new search, filter or sort starts at the top of the scroll
  useEffect(() => { viewportRef.current?.scrollTo({ top: 0 }); }, [applied, hsk, sort, examplesOnly, frequency, usage]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3600);
    return () => clearTimeout(timer);
  }, [notice]);

  const updateDisplay = (next: DisplayPrefs) => {
    setDisplay(next);
    setRevealed(new Set());
    try { localStorage.setItem(DISPLAY_KEY, JSON.stringify(next)); } catch { /* preferences are not critical */ }
  };

  const clearSearch = () => { setQuery(''); setApplied(''); searchRef.current?.focus(); };
  const filtersActive = usage !== 'all' || frequency !== 0 || examplesOnly || hsk !== 'all' || sort !== 'recent' || !display.showPinyin || !display.showTranslation;

  const confirmDelete = (word: SavedWord) => {
    store.deleteWord(word.hanzi);
    refresh();
    setDialog(null);
    setNotice({ id: Date.now(), text: word.hanzi });
    // the row that opened the dialog is gone: the focus goes to the list instead of falling to the page
    requestAnimationFrame(() => viewportRef.current?.focus({ preventScroll: true }));
  };

  const toggleReveal = (hanzi: string) => setRevealed(prev => { const next = new Set(prev); if (next.has(hanzi)) next.delete(hanzi); else next.add(hanzi); return next; });

  const empty = loaded && words.length === 0;
  const noMatches = loaded && words.length > 0 && shown.length === 0;

  return (
    <TeahouseScreen title={SIGN_TITLES.vocabulary.title} titleParts={SIGN_TITLES.vocabulary.parts} subtitle={VOCABULARY_SIGN_ZH} backHref="/" backLabel="Back to the menu" fill wide compactSign>
      <div className={styles.layout}>
        <div className={styles.side}>
      {!empty && (
        <div className={styles.tools}>
          <TeahouseSearchField
            ref={searchRef}
            label="Search words"
            placeholder="Search words"
            value={query}
            onChange={v => { setQuery(v); if (!composing.current) setApplied(v); }}
            onComposing={c => { composing.current = c; if (!c) setApplied(searchRef.current?.value ?? ''); }}
            onClear={clearSearch}
          />
          <span className={styles.optionsButton}>
            <TeahouseButton variant="icon" aria-label="Filter, sort and display options" aria-haspopup="dialog" onClick={() => setDialog({ kind: 'options' })}>
              <TeahouseIcon name="sliders" />
            </TeahouseButton>
            {filtersActive && <span className={styles.activeDot} aria-hidden="true" />}
          </span>
        </div>
      )}
      {loaded && words.length > 0 && <p className={styles.count} data-quiet={shown.length === words.length} aria-live="polite">{countText(words.length, shown.length)}</p>}

      {loaded && words.length > 0 && (
        <div className={styles.study}>
          <TeahouseButton href="/vocabulary/study" fullWidth>
            <TeahouseIcon name="cards" size={24} />
            <span>Study Flashcards</span>
            {dueCount > 0 && <span className={styles.due}>{dueCount} due</span>}
          </TeahouseButton>
        </div>
      )}

        </div>
      {notice && (
        <div className={styles.notice}>
          <TeahouseNotification key={notice.id} tone="success" title="Word removed" onClose={() => setNotice(null)}>
            <span lang="zh-Hans">{notice.text}</span> is no longer in My Vocabulary.
          </TeahouseNotification>
        </div>
      )}

      <TeahouseScroll className={styles.scrollSlot} label={empty ? 'Your scroll is empty' : 'Saved words'} viewportRef={viewportRef}>
        {!loaded && <p className={styles.quiet}>Opening your scroll…</p>}

        {empty && (
          <div className={styles.empty}>
            <Image src="/art/teahouse/turtle-scroll.webp" alt="" width={700} height={1007} unoptimized className={styles.turtle} />
            <h2 className={styles.emptyTitle}>Your scroll is empty</h2>
            <p className={styles.emptyText}>Play a game and save new words to build your vocabulary.</p>
            <TeahouseButton href="/game?mode=solo" fullWidth>Start Solo Practice</TeahouseButton>
          </div>
        )}

        {noMatches && (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>No matching words found.</p>
            <TeahouseButton variant="secondary" size="sm" onClick={() => { if (applied !== '' || query !== '') clearSearch(); setHsk('all'); setExamplesOnly(false); setFrequency(0); setUsage('all'); }}>
              {applied !== '' || query !== '' ? 'Clear Search' : 'Show all words'}
            </TeahouseButton>
          </div>
        )}

        {shown.length > 0 && (
          <ul className={styles.list}>
            {shown.map(w => (
              <TeahouseVocabularyRow
                key={w.hanzi}
                hanzi={w.hanzi}
                pinyin={w.pinyin}
                meaning={w.meaning}
                showPinyin={display.showPinyin}
                showTranslation={display.showTranslation}
                revealed={revealed.has(w.hanzi)}
                onToggleReveal={() => toggleReveal(w.hanzi)}
                onMenu={() => setDialog({ kind: 'menu', word: w })}
              >
                <ReadingNote word={w.hanzi} item={learning?.[lexicalId(w.hanzi)]} level={hskOf(w.hanzi)}
                  display={display} revealed={revealed.has(w.hanzi)} />
              </TeahouseVocabularyRow>
            ))}
          </ul>
        )}
      </TeahouseScroll>

      </div>

      {/* the three-dot menu of one word */}
      <TeahouseDialog
        open={dialog?.kind === 'menu'}
        onClose={() => setDialog(null)}
        placement="bottom"
        portal
        scrollContent
        title="Word options"
        actions={dialog?.kind === 'menu' ? (
          <>
            <TeahouseButton data-autofocus variant="secondary" onClick={() => setDialog({ kind: 'details', word: dialog.word, now: Date.now() })}>View word details</TeahouseButton>
            <TeahouseButton variant="secondary" onClick={() => setDialog({ kind: 'delete', word: dialog.word })}>Remove word</TeahouseButton>
            <TeahouseButton variant="secondary" size="sm" onClick={() => setDialog(null)}>Close</TeahouseButton>
          </>
        ) : undefined}
      >
        {dialog?.kind === 'menu' && <WordSummary word={dialog.word} />}
      </TeahouseDialog>

      {/* the word's details: only what is really stored */}
      <TeahouseDialog
        open={dialog?.kind === 'details'}
        onClose={() => setDialog(null)}
        portal
        scrollContent
        title="Word details"
        actions={<TeahouseButton data-autofocus onClick={() => setDialog(null)}>Close</TeahouseButton>}
      >
        {dialog?.kind === 'details' && <WordDetails word={dialog.word} now={dialog.now} pending={!learning && !learningFailed} unavailable={learningFailed} item={learning?.[lexicalId(dialog.word.hanzi)]} levels={levels} levelsFailed={levelsFailed} />}
      </TeahouseDialog>

      {/* deleting needs a confirmation */}
      <TeahouseDialog
        open={dialog?.kind === 'delete'}
        onClose={() => setDialog(null)}
        tone="danger"
        portal
        scrollContent
        title="Remove this word?"
        actions={dialog?.kind === 'delete' ? (
          <>
            <TeahouseButton variant="danger" onClick={() => confirmDelete(dialog.word)}>Remove</TeahouseButton>
            <TeahouseButton data-autofocus variant="secondary" onClick={() => setDialog(null)}>Cancel</TeahouseButton>
          </>
        ) : undefined}
      >
        {dialog?.kind === 'delete' && <WordSummary word={dialog.word} />}
      </TeahouseDialog>

      {/* filter, sort and what to show: one compact sheet */}
      <TeahouseDialog
        open={dialog?.kind === 'options'}
        onClose={() => setDialog(null)}
        placement="bottom"
        portal
        scrollContent
        title="Filter, sort and display"
        actions={
          <>
            <TeahouseButton data-autofocus onClick={() => setDialog(null)}>Done</TeahouseButton>
            {filtersActive && <TeahouseButton variant="secondary" size="sm" onClick={() => { setHsk('all'); setExamplesOnly(false); setFrequency(0); setUsage('all'); setSort('recent'); updateDisplay(DEFAULT_DISPLAY); }}>Reset</TeahouseButton>}
          </>
        }
      >
        <div className={styles.options}>
          <section aria-labelledby="opt-hsk">
            <h3 id="opt-hsk" className={styles.optionsTitle}>Estimated HSK level</h3>
            <div className={styles.chips} role="group" aria-label="HSK level">
              {HSK_FILTERS.map(f => (
                <button key={String(f.value)} type="button" className={styles.chip} aria-pressed={hsk === f.value} disabled={f.value !== 'all' && (!levels || (!learning && !learningFailed))} onClick={() => setHsk(f.value)}>{f.value === 'other' ? (learningFailed ? 'No available estimate' : 'Unclassified') : typeof f.value === 'number' ? '≈ ' + f.label : f.label}</button>
              ))}
            </div>
            {learning
              ? <TeahouseToggle checked={examplesOnly} onChange={setExamplesOnly}>With examples only</TeahouseToggle>
              : learningFailed && <p className={styles.optionsNote}>Examples and additional estimates unavailable. HSK filters use the available estimates only.</p>}
            {levelsFailed && <p className={styles.optionsNote}>HSK levels could not be loaded, so the HSK filter and sort are unavailable.</p>}
          </section>
          <section aria-labelledby="opt-frequency">
            <h3 id="opt-frequency" className={styles.optionsTitle}>Frequency rank</h3>
            <div className={styles.chips} role="group" aria-label="Frequency rank">
              {([0, 1000, 5000, 10000]).map(limit => (
                <button key={limit} type="button" className={styles.chip} aria-pressed={frequency === limit}
                  onClick={() => setFrequency(limit)}>{limit === 0 ? 'Any' : limit === 10000 ? 'Core 10K' : 'Rank ≤ ' + limit}</button>
              ))}
            </div>
            <p className={styles.optionsNote}>UD Chinese GSDSimp · Wikipedia usage. Ties share a rank. <a href="/core-sources.txt" target="_blank" rel="noreferrer">Sources</a></p>
          </section>
          {learning && <section aria-labelledby="opt-usage">
            <h3 id="opt-usage" className={styles.optionsTitle}>Word collection</h3>
            <div className={styles.chips} role="group" aria-label="Word collection">
              {(['all', 'modern', ...Object.keys(collectionLabels) as Collection[]] as const).map(value => (
                <button key={value} type="button" className={styles.chip} aria-pressed={usage === value}
                  onClick={() => setUsage(value)}>{value === 'all' ? 'All words' : value === 'modern' ? 'Modern everyday' : collectionLabels[value]}</button>
              ))}
            </div>
          </section>}
          <section aria-labelledby="opt-sort">
            <h3 id="opt-sort" className={styles.optionsTitle}>Sort by</h3>
            <div className={styles.chips} role="group" aria-label="Sort order">
              {SORT_KEYS.map(s => (
                <button key={s.value} type="button" className={styles.chip} aria-pressed={sort === s.value} disabled={s.value === 'hsk' && (!levels || (!learning && !learningFailed))} onClick={() => setSort(s.value)}>{s.value === 'hsk' ? 'Estimated HSK level' : s.label}</button>
              ))}
            </div>
          </section>
          <section aria-labelledby="opt-display">
            <h3 id="opt-display" className={styles.optionsTitle}>Practise reading</h3>
            <TeahouseToggle checked={display.showPinyin} onChange={v => updateDisplay({ ...display, showPinyin: v })}>Show Pinyin</TeahouseToggle>
            <TeahouseToggle checked={display.showTranslation} onChange={v => updateDisplay({ ...display, showTranslation: v })}>Show translation</TeahouseToggle>
            {(!display.showPinyin || !display.showTranslation) && <p className={styles.optionsNote}>Tap a word on the scroll to reveal it.</p>}
          </section>
        </div>
      </TeahouseDialog>
    </TeahouseScreen>
  );
}

/** The characters, pinyin and translation of one word, as shown in the menu and the deletion question */
function WordSummary({ word }: { word: SavedWord }) {
  return (
    <div className={styles.summary}>
      <span className={styles.summaryHanzi} lang="zh-Hans">{word.hanzi}</span>
      <span className={styles.summaryPinyin}>{word.pinyin}</span>
      <span className={styles.summaryMeaning}>{word.meaning}</span>
    </div>
  );
}

function WordDetails({ word, now, levels, levelsFailed, item, pending, unavailable }: { pending: boolean; unavailable: boolean; item?: LearningIndex[string]; word: SavedWord; now: number; levels: Record<string, number> | null; levelsFailed: boolean }) {
  const rank = coreRank(word.hanzi);
  const meanings = meaningsOf(word.meaning);
  const saved = dateText(word.savedAt);
  const srs = ensureSrs(word);
  const reviewed = dateText(srs.lastReviewed);
  const due = new Date(srs.due);
  const dueNow = Number.isNaN(due.getTime()) || due.getTime() <= now;
  const level = levels?.[word.hanzi] ?? item?.estimate?.level;
  const hskText = level ? levelLabel(level, item?.estimate)
    : levelsFailed || unavailable ? 'Unavailable' : levels && !pending ? 'Unclassified' : 'Looking up…';
  return (
    <div className={styles.details}>
      <span className={styles.summaryHanzi} lang="zh-Hans">{word.hanzi}</span>
      <dl className={styles.facts}>
        <dt>Pinyin</dt><dd>{word.pinyin}</dd>
        <dt>{meanings.length > 1 ? 'Meanings' : 'Meaning'}</dt>
        <dd>{meanings.length > 1 ? <ol className={styles.meanings}>{meanings.map(m => <li key={m}>{m}</li>)}</ol> : word.meaning}</dd>
        {item?.collection && <><dt>Collection</dt><dd>{collectionLabels[item.collection]}</dd></>}
        {hskText && <><dt>HSK level</dt><dd>{hskText}</dd></>}
        {rank && <><dt>Core 10K</dt><dd>Frequency rank #{rank}</dd></>}
        {saved && <><dt>Saved</dt><dd>{saved}</dd></>}
        <dt>Flashcards</dt>
        <dd>
          {reviewed ? `Last reviewed ${reviewed}` : 'Not studied yet'}
          {srs.reps > 0 && <> · {srs.reps} in a row</>}
          {srs.lapses > 0 && <> · missed {srs.lapses}×</>}
          <br />{dueNow ? 'Due now' : `Next review ${dateText(srs.due)}`}
        </dd>
      </dl>
    </div>
  );
}
