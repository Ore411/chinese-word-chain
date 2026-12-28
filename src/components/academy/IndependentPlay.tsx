'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import TeahouseTable from '@/components/TeahouseTable';
import { TeahouseButton, TeahouseDialog } from '@/components/teahouse';
import { academyWord, explainSimply, gloss, judge } from '@/lib/academy';
import { linkTitle } from '@/lib/linkCategory';
import { buildHistory } from '@/lib/wordHistory';
import { loadDictionary, lookupWord } from '@/lib/dictionary';
import { continuationHint } from '@/lib/continuation';
import { toToneMarks } from '@/lib/pinyin';
import { practiceWord } from '@/lib/academy/practiceWord';
import { formatDefinition } from '@/lib/definition';
import { spelling } from '@/lib/pinyinInput';
import styles from './guidedMatch.module.css';

const starts = ['中国', '文明', '医生', '老师', '今天'];
const opening = (at: number) => ({ word: academyWord(starts[at]), playedBy: 'start', score: 0, assisted: false });
const goal = 2;

export default function IndependentPlay({ back }: { back?: () => void }) {
  const router = useRouter();
  const leave = back ?? (() => router.push('/'));
  const [at,setAt] = useState(0);
  const [chain,setChain] = useState(() => [opening(0)]);
  const [input,setInput] = useState('');
  const [feedback,setFeedback] = useState('');
  const [hint,setHint] = useState('');
  const [busy,setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const current = chain[chain.length-1].word;
  const used = chain.map(e=>e.word.simplified);
  const count = chain.length-1;
  const done = count === goal;
  const independent = chain.filter(e => e.playedBy !== 'start' && !e.assisted).length;
  function reset() {
    const next = (at+1)%starts.length;
    setAt(next); setChain([opening(next)]); setFeedback(''); setHint(''); setInput('');
  }
  async function attempt(help = false) {
    if (busy || done || (!help && !input.trim())) return;
    setBusy(true);
    try {
      const dict = await loadDictionary();
      if (help) {
        const sound = continuationHint(current.pinyin,current.lastChar)?.syllable;
        if (!hint) {
          setHint('Start a word of two or more characters with ' + current.lastChar + (sound ? ' or try the sound ' + sound + ' in any tone.' : '.'));
          return;
        }
        const easy = practiceWord(current,dict,new Set(used));
        setHint(easy ? 'Try ' + easy.simplified + ' (' + toToneMarks(easy.pinyin) + ', ' + (gloss(easy.simplified)?.meaning ?? formatDefinition(easy.english,1)) + '). Type ' + spelling(easy.pinyin) + ' and press Find.' : 'No move left. Try another start.');
        return;
      }
      const result = judge(current,input.trim(),{used,lookup:lookupWord,seconds:15,turnSeconds:30});
      const {entry,move} = result;
      setFeedback((move.valid ? linkTitle(move.connectionType,move.baseScore) + '. ' : '') + explainSimply(current,result));
      if (!entry || !move.valid) { setInput(''); return; }
      setChain([...chain,{word:entry,playedBy:'You',score:move.totalScore,assisted:!!hint}]);
      setInput('');setHint('');
    } catch {
      setFeedback('Could not load the dictionary. Check your connection and try again.');
    } finally { setBusy(false); }
  }

  return <>
    <TeahouseTable localPinyin untimed subtitle={'On your own · ' + count + ' / ' + goal}
      seats={[{key:'you',name:'You',active:true,isMe:true,score:chain.reduce((n,e)=>n+e.score,0)}]}
      current={current} teachingMeaning={gloss(current.simplified)?.meaning} history={buildHistory(chain,()=> 'You')} timeRemaining={15} turnSeconds={30} timerPaused
      input={input} inputRef={inputRef} inputDisabled={busy || done} placeholder="Chinese or pinyin…"
      onInput={setInput} onKey={e=>{if(e.key==='Enter') void attempt();}} onPlay={()=>void attempt()} onLeave={leave}
      notice={<div className={styles.coach} role="status">
        <b>{count ? 'Connect one more word.' : 'Connect two words without a list.'} No timer · practice points ×2.</b>
        <p>{busy ? 'Looking up…' : feedback || 'Type Chinese and press Play. Or type a whole word in pinyin without tones, press Find, choose the characters, then Play.'}</p>
        {hint && <p className={styles.calm}>{hint}</p>}
      </div>}
      footer={<div className={styles.coachRow}>
        <TeahouseButton size="sm" variant="secondary" disabled={busy} onClick={()=>void attempt(true)}>{hint ? 'Show a word' : 'Hint'}</TeahouseButton>
        <TeahouseButton size="sm" variant="secondary" disabled={busy} onClick={reset}>Another start</TeahouseButton>
      </div>} />
    <TeahouseDialog open={done} onClose={leave} title="Two links made" scrollContent
      actions={<>
        <TeahouseButton fullWidth href="/game?mode=vs-computer&level=1&submode=lives&time=60&chainMode=learner">Beginner computer · 60s</TeahouseButton>
        <TeahouseButton fullWidth size="sm" variant="secondary" href="/game?mode=solo&time=60">Solo Practice · 60s</TeahouseButton>
        <TeahouseButton fullWidth size="sm" variant="secondary" href="/game?mode=vs-computer&submode=lives&time=30&chainMode=learner">Play vs Computer · 30s</TeahouseButton>

      </>}>
      <div className={styles.review}>
        <p><b>{used.join(' → ')}</b></p><p>{feedback}</p>
        <p>{independent} of {goal} moves without a hint. {independent===goal ? 'Try a timed game.' : 'Try a new chain without hints when you feel ready.'}</p>
        <p>The beginner computer plays HSK 1 words when possible. The first tile can be harder.</p>
        <p>Out of time? You lose a heart against the computer. Solo starts a new chain. A wrong word costs no heart. Try again before time runs out.</p>
        <TeahouseButton fullWidth size="sm" variant="secondary" onClick={reset}>Try a new chain</TeahouseButton>
      </div>
    </TeahouseDialog>
  </>;
}
