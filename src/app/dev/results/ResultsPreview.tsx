'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import type { GameResultsProps } from '@/components/results/GameResults';
import { DEFAULT_TARGET_SCORE, activeWinner } from '@/lib/matchGoal';
import { rankPlayers, onlineTone } from '@/lib/results';
import type { LeaderboardEntry } from '@/components/teahouse';
import { makeChain } from './fixtures';

// The results only ever render in the browser after a game; mirror that here (they read localStorage and the motion setting)
const GameResults = dynamic(() => import('@/components/results/GameResults'), { ssr: false });

type Scenario = { label: string; props: () => GameResultsProps };

const noop = () => undefined;

function online(players: { name: string; score: number; lives?: number; out?: boolean }[], myIndex: number, opts: { host?: boolean; reason?: string; target?: number; wordCount?: number } = {}): GameResultsProps {
  const list = players.map((p, i) => ({ id: `p${i}`, name: p.name, score: p.score, index: i, lives: p.lives ?? 3, eliminated: p.out ?? false }));
  const { ranked, winnerId } = rankPlayers(list, activeWinner(list));
  const winner = ranked.find(r => r.isWinner)?.player;
  const entries: LeaderboardEntry[] = ranked.map(r => ({
    id: r.player.id, name: r.player.name, position: r.position, score: r.player.score, isYou: r.player.index === myIndex, isWinner: r.isWinner,
    lives: { current: r.player.lives, max: 3 }, eliminated: r.player.eliminated,
  }));
  return {
    kind: 'competitive', reviewPresentation: 'scroll', tone: onlineTone(winnerId, `p${myIndex}`),
    title: winner === undefined ? "It's a draw" : winner.index === myIndex ? 'You win!' : `${winner.name} wins`,
    detail: opts.reason ?? 'Time ran out', meta: `Table K7M2 · ${opts.target ? `First to ${opts.target} · ` : ''}3 lives`,
    entries, chain: makeChain(opts.wordCount ?? 7, list.map(p => p.name)),
    playAgain: opts.host ? noop : undefined, waitingText: 'Waiting for the host to start again…', onMenu: noop,
  };
}

const NAMES10 = ['Lin', '王小明', 'Wolfgang Amadeus Mozart the Third', 'Ana', 'Ben', '小林', 'Dara', 'Eli', '李华', 'Fay'];

const SCENARIOS: Record<string, Scenario> = {
  'online-victory': { label: 'Online: victory (host)', props: () => online([{ name: 'Lin', score: 24, lives: 0, out: true }, { name: '小林', score: 41, lives: 2 }, { name: 'Ana', score: -5, lives: 0, out: true }], 1, { host: true, reason: '小林 is the last player standing!' }) },
  'online-long': { label: 'Online: vocabulary scroll (22 words)', props: () => online([{ name: 'Lin', score: 32 }, { name: 'Ana', score: 49 }], 1, { host: true, wordCount: 22 }) },
  'online-defeat': { label: 'Online: defeat (guest)', props: () => online([{ name: 'Lin', score: 36 }, { name: '王小明', score: -15, lives: 0, out: true }, { name: '小林', score: -15, lives: 0, out: true }], 2, { reason: 'Lin is the last player standing!' }) },
  'online-draw': { label: 'Online: draw', props: () => online([{ name: 'Lin', score: 18, lives: 1 }, { name: '小林', score: 18, lives: 1 }], 1, { host: true, reason: 'Time ran out' }) },
  'online-ten': { label: 'Online: 10 players', props: () => online(NAMES10.map((name, i) => ({ name, score: i === 3 ? DEFAULT_TARGET_SCORE + 2 : 60 - i * 7, lives: Math.max(0, 3 - Math.floor(i / 3)), out: i > 7 })), 5, { host: true, target: DEFAULT_TARGET_SCORE, reason: `Ana reached ${DEFAULT_TARGET_SCORE} points!` }) },
  'online-ten-win': { label: 'Online: 10 players, you win', props: () => online(NAMES10.map((name, i) => ({ name, score: i === 5 ? 80 : 50 - i * 5, lives: 2 })), 5, { host: true }) },
  'computer-victory': { label: 'Computer: you win', props: () => ({ kind: 'competitive', tone: 'victory', title: 'You win!', detail: 'Computer ran out of time', meta: '10 Rounds · Computer HSK ≤2', entries: [
    { id: '0', name: 'You', position: 1, score: 64, isYou: true, isWinner: true }, { id: '1', name: 'Computer', position: 2, score: 47 }], chain: makeChain(8, ['0', '1']), playAgain: noop, onMenu: noop }) },
  'computer-defeat': { label: 'Computer: defeat (more points, lost lives)', props: () => ({ kind: 'competitive', tone: 'defeat', title: 'Computer wins', detail: 'Out of lives', meta: '3 Lives · Computer HSK ≤2', entries: [
    { id: '1', name: 'Computer', position: 1, score: 30, isWinner: true }, { id: '0', name: 'You', position: 2, score: 52, isYou: true, lives: { current: 0, max: 3 } }], chain: makeChain(5, ['0', '1']), playAgain: noop, onMenu: noop }) },
  'computer-draw': { label: 'Computer: draw', props: () => ({ kind: 'competitive', tone: 'draw', title: "It's a draw", detail: 'Rounds complete', meta: '10 Rounds · Computer HSK ≤3', entries: [
    { id: '0', name: 'You', position: 1, score: 40, isYou: true }, { id: '1', name: 'Computer', position: 1, score: 40 }], chain: makeChain(6, ['0', '1']), playAgain: noop, onMenu: noop }) },
  'pass-and-play': { label: 'Pass & Play', props: () => ({ kind: 'competitive', tone: 'victory', title: 'Player 2 wins', detail: 'Out of lives', meta: 'Pass & Play', entries: [
    { id: '1', name: 'Player 2', position: 1, score: 0, isWinner: true, lives: { current: 3, max: 3 } }, { id: '0', name: 'Player 1', position: 2, score: 0, lives: { current: 0, max: 3 } }], chain: makeChain(0), playAgain: noop, onMenu: noop }) },
  'solo': { label: 'Solo practice (7 words)', props: () => ({ kind: 'practice', tone: 'practice', title: 'Practice complete', practiceScore: 73, chain: makeChain(7, ['0']), playAgain: noop, onMenu: noop }) },
  'solo-one': { label: 'Solo practice (1 word)', props: () => ({ kind: 'practice', tone: 'practice', title: 'Practice complete', practiceScore: 12, chain: makeChain(1, ['0']), playAgain: noop, onMenu: noop }) },
  'solo-empty': { label: 'Solo practice (no words played)', props: () => ({ kind: 'practice', tone: 'practice', title: 'Practice complete', practiceScore: 0, chain: makeChain(0), playAgain: noop, onMenu: noop }) },
  'long-vocab': { label: 'Solo practice (38 words)', props: () => ({ kind: 'practice', tone: 'practice', title: 'Practice complete', practiceScore: 412, chain: makeChain(38, ['0']), playAgain: noop, onMenu: noop }) },
  'long-names': { label: 'Long and Chinese names', props: () => online([{ name: 'Wolfgang Amadeus Mozart the Third', score: 22 }, { name: '欧阳娜娜欧阳娜娜欧阳', score: 31 }], 1, { host: true }) },
};

export default function ResultsPreview({ scenario }: { scenario: string }) {
  const found = SCENARIOS[scenario];
  if (!found) {
    return (
      <main style={{ padding: 24, fontFamily: 'serif', color: '#f0e4cc', background: '#2a130a', minHeight: '100vh' }}>
        <h1>Results preview</h1>
        <ul>{Object.entries(SCENARIOS).map(([key, s]) => <li key={key}><Link href={`/dev/results?s=${key}`} style={{ color: '#e0b36b' }}>{s.label}</Link></li>)}</ul>
      </main>
    );
  }
  return <GameResults key={scenario} {...found.props()} />;
}
