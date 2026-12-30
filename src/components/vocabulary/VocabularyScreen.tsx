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
import { difficulty, difficultyLabel, groups, groupNames, levelGroup, loadDifficulty, type DifficultyGroup, type DifficultyIndex } from '@/lib/difficulty';
import ReadingNote, { category, ExampleText } from './ReadingNote';
import { collectionLabels, type Collection } from '@/lib/collections';
import type { LearningIndex } from './learning';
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
export default function VocabularyScreen({ store = realVocabularyStore }: { store?: VocabularyStore }) {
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
  const [levels, setLevels] = useState<DifficultyIndex | null>(null);
  const [learningFailed, setLearningFailed] = useState(false);
  const [learning, setLearning] = useState<LearningIndex | null>(null);
  const [usage, setUsage] = useState<'all' | 'modern' | Collection>('all');
  const [group, setGroup] = useState<DifficultyGroup | 'all'>('all');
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

  useEffect(() => {
    if (!words.length) return;
    let alive = true;
    loadDifficulty(words.map(w=>w.hanzi)).then(data=>{
      if (alive) { setLevels(data); setLevelsFailed(false); }
    }).catch(()=>{ if (alive) setLevelsFailed(true); });
    return () => { alive = false; };
  }, [words]);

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
    difficulty(levels?.[hanzi])?.level ?? null, [levels]);

  const shown = useMemo(() => sortWords(filterWords(words, applied, hsk, hskOf)
    .filter(w => usage === 'all' || (usage === 'modern'
      ? learning?.[lexicalId(w.hanzi)]?.usage === 'modern'
      : learning?.[lexicalId(w.hanzi)]?.collection === usage))
    .filter(w => group === 'all' || difficulty(levels?.[w.hanzi])?.group === group)
    .filter(w => hsk !== 'other' || !!levels?.[w.hanzi])
    .filter(w => !examplesOnly || learning?.[lexicalId(w.hanzi)]?.example), sort, hskOf)
    .map(word => {
      const pinyin = learning?.[lexicalId(word.hanzi)]?.displayPinyin;
      return pinyin ? { ...word, pinyin } : word;
    }),
    [words, applied, hsk, sort, hskOf, examplesOnly, learning, group, levels, usage]);

  // A new search, filter or sort starts at the top of the scroll
  useEffect(() => { viewportRef.current?.scrollTo({ top: 0 }); }, [applied, hsk, sort, examplesOnly, group, usage]);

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
  const filtersActive = usage !== 'all' || group !== 'all' || examplesOnly || hsk !== 'all' || sort !== 'recent' || !display.showPinyin || !display.showTranslation;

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
    <TeahouseScreen title={SIGN_TITLES.vocabulary.title} titleParts={SIGN_TITLES.vocabulary.parts} subtitle={VOCABULARY_SIGN_ZH} backHref="/" backText="Main menu" fill wide compactSign>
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
            <TeahouseButton variant="secondary" size="sm" onClick={() => { if (applied !== '' || query !== '') clearSearch(); setHsk('all'); setExamplesOnly(false); setGroup('all'); setUsage('all'); }}>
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
                <ReadingNote word={w.hanzi} item={learning?.[lexicalId(w.hanzi)]} code={levels?.[w.hanzi]}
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
        {dialog?.kind === 'menu' && <WordSummary word={dialog.word} display={display} revealed={revealed.has(dialog.word.hanzi)} />}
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
        {dialog?.kind === 'details' && <WordDetails word={dialog.word} now={dialog.now} display={display} revealed={revealed.has(dialog.word.hanzi)} item={learning?.[lexicalId(dialog.word.hanzi)]} levels={levels} levelsFailed={levelsFailed} />}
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
        {dialog?.kind === 'delete' && <WordSummary word={dialog.word} display={display} revealed={revealed.has(dialog.word.hanzi)} />}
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
            {filtersActive && <TeahouseButton variant="secondary" size="sm" onClick={() => { setHsk('all'); setExamplesOnly(false); setGroup('all'); setUsage('all'); setSort('recent'); updateDisplay(DEFAULT_DISPLAY); }}>Reset</TeahouseButton>}
          </>
        }
      >
        <div className={styles.options}>
          <section aria-labelledby="opt-difficulty">
            <h3 id="opt-difficulty" className={styles.optionsTitle}>Difficulty</h3>
            <div className={styles.chips} role="group" aria-label="Difficulty">
              {(['all', ...groups] as const).map(value=>(
                <button key={value} type="button" className={styles.chip} aria-pressed={group===value}
                  disabled={value!=='all' && !levels} onClick={()=>{setGroup(value); setHsk('all');}}>
                  {value==='all' ? 'All Levels' : groupNames[value]}
                </button>
              ))}
            </div>
          </section>
          <section aria-labelledby="opt-hsk">
            <h3 id="opt-hsk" className={styles.optionsTitle}>Estimated HSK level</h3>
            <div className={styles.chips} role="group" aria-label="HSK level">
              {HSK_FILTERS.filter(({value})=>group==='all' || value==='all' || value==='other' || levelGroup(value)===group).map(f => (
                <button key={f.value} type="button" className={styles.chip} aria-pressed={hsk===f.value}
                  disabled={f.value!=='all' && !levels} onClick={()=>setHsk(f.value)}>{f.label}</button>
              ))}
            </div>
            <p className={styles.optionsNote}>Learning estimates, including the combined 7–9 band. <a href="/core-sources.txt" target="_blank" rel="noreferrer">Sources</a></p>
            {learning
              ? <TeahouseToggle checked={examplesOnly} onChange={setExamplesOnly}>With examples only</TeahouseToggle>
              : learningFailed && <p className={styles.optionsNote}>Examples unavailable.</p>}
            {levelsFailed && <p className={styles.optionsNote}>Difficulty levels could not be loaded. Your saved words are still here.</p>}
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
                <button key={s.value} type="button" className={styles.chip} aria-pressed={sort === s.value} disabled={s.value === 'hsk' && !levels} onClick={() => setSort(s.value)}>{s.value === 'hsk' ? 'Estimated HSK level' : s.label}</button>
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
function WordSummary({ word,display,revealed }: { word: SavedWord;display:DisplayPrefs;revealed:boolean }) {
  return (
    <div className={styles.summary}>
      <span className={styles.summaryHanzi} lang="zh-Hans">{word.hanzi}</span>
      {(display.showPinyin || revealed) && <span className={styles.summaryPinyin}>{word.pinyin}</span>}
      {(display.showTranslation || revealed) && <span className={styles.summaryMeaning}>{word.meaning}</span>}
    </div>
  );
}

function WordDetails({ word, now, levels, levelsFailed, item, display, revealed }: {
  word: SavedWord; now:number; levels:DifficultyIndex | null; levelsFailed:boolean;
  item?:LearningIndex[string]; display:DisplayPrefs; revealed:boolean;
}) {
  const meanings = meaningsOf(word.meaning);
  const saved = dateText(word.savedAt);
  const srs = ensureSrs(word);
  const reviewed = dateText(srs.lastReviewed);
  const due = new Date(srs.due);
  const dueNow = Number.isNaN(due.getTime()) || due.getTime() <= now;
  const lexicalCategory = category(word.hanzi,item);
  const label = difficultyLabel(levels?.[word.hanzi]) ?? (levelsFailed || levels ? 'Unavailable' : 'Looking up…');
  return (
    <div className={styles.details}>
      <span className={styles.summaryHanzi} lang="zh-Hans">{word.hanzi}</span>
      <dl className={styles.facts}>
        {(display.showPinyin || revealed) && <><dt>Pinyin</dt><dd>{word.pinyin}</dd></>}
        {(display.showTranslation || revealed) && <>
          <dt>{meanings.length > 1 ? 'Meanings' : 'Meaning'}</dt>
          <dd>{meanings.length > 1 ? <ol className={styles.meanings}>{meanings.map(m => <li key={m}>{m}</li>)}</ol> : word.meaning}</dd>
        </>}
        <dt>Difficulty</dt><dd>{label}</dd>
        {lexicalCategory && <><dt>Category</dt><dd>{lexicalCategory}</dd></>}
        {item?.example && <>
          <dt className={styles.exampleTitle}>例句 · Example{!lexicalCategory && ' · '+item.example.topic}</dt>
          <dd className={styles.example}><ExampleText word={word.hanzi} item={item} display={display} revealed={revealed} /></dd>
        </>}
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
