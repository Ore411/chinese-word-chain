// The musical reward for an accepted move of our own (AUDIO-03): what is played, as plain data, so the rules of the music can be tested without any audio.
// `sound.ts` turns a plan into Web Audio. Everything is tuned to the G/D sound of the existing samples, in the pentatonic scale G A B D E.
//
//   link 1  a soft pluck with a rising jade bell
//   link 4  two rising plucks followed by a brighter bell
//   link 5  the guzheng chord (correct-chord.mp3: G/D)
//   link 6  a bright rising arpeggio with the chord and a fine, short bianzhong bell
//   time +1 a warmer fullness (an octave below), +2 that and a bright accent
//   Chengyu a short, quick pipa-like run and tremolo (synthesised)
//   9+ points in all (10 is the most): a short festive finale of bell tones
// The layers add up; the gain of each is small and the sum is scaled and limited, so nothing clips and the biggest reward is only a little louder than the smallest.

import { CONNECTION_POINTS } from './gameRules';

export interface RewardInfo {
  /** The link points: 1 for a one-character word, 4 similar sound, 5 same pinyin, 6 same character */
  baseScore: number;
  /** 0, 1 or 2 points for the time */
  timeBonus: number;
  /** 'chengyu' for a verified Chengyu; the other bonuses make no sound of their own */
  bonusType?: string | null;
  /** The points of the whole move */
  totalScore: number;
}

export type SampleKey = 'c1' | 'c2' | 'chord';

export type RewardLayer =
  /** An existing sample, shifted by whole semitones to a note of the scale (c1 is G4, c2 is D5, the chord is G/D) */
  | { kind: 'sample'; sample: SampleKey; at: number; semitones: number; gain: number; dur: number; fadeFrom: number; primary: boolean }
  /** A fine bell: a few inharmonic partials that die away */
  | { kind: 'bell'; at: number; freq: number; gain: number; decay: number }
  /** One plucked string of the pipa ornament (synthesised) */
  | { kind: 'pluck'; at: number; freq: number; gain: number; decay: number };

export interface RewardPlan {
  /** The kind of reward, from the link: 1 one-character word, 2 similar sound, 3 same pinyin, 4 same character */
  tier: 1 | 2 | 3 | 4;
  layers: RewardLayer[];
  /** Applied to the whole reward, so that the sum of the layers keeps its headroom */
  scale: number;
  /** For a verified Chengyu: when (seconds after the start) the last rising tone of the pipa run sounds, the moment the “成语 Chengyu” label of the points popup pops; otherwise null */
  chengyuAccentAt: number | null;
}

/** From this many points in all a move gets the festive finale */
export const FINALE_POINTS = 9;
/** The pentatonic scale of the G/D sound, as semitones above G */
export const PENTATONIC = [0, 2, 4, 7, 9] as const;
/** Notes of the scale in Hz (G4 = 392) */
export const NOTE = { G3: 196, G4: 392, A4: 440, B4: 494, D5: 587, E5: 659, G5: 784, A5: 880, B5: 988, D6: 1175, E6: 1319, G6: 1568 } as const;
/** What each source peaks at when its gain is 1 (the samples are normalised to about 0.7) */
export const SAMPLE_PEAK = 0.7;
/** The reward's gain-staging target: the power sum of all layers, after `scale` */
export const MIX_TARGET = 0.85;
/** How quickly the reward before fades when the next one starts */
export const PREVIOUS_FADE_SECONDS = 0.12;

const sample = (sample: SampleKey, at: number, semitones: number, gain: number, dur: number, primary: boolean, fadeFrom = dur * 0.6): RewardLayer =>
  ({ kind: 'sample', sample, at, semitones, gain, dur, fadeFrom, primary });

/** The pitch class of a layer in semitones above G, to check that everything is in the scale */
export function pitchClass(layer: RewardLayer): number | null {
  if (layer.kind === 'sample') return layer.sample === 'chord' ? 0 : (((layer.sample === 'c2' ? 7 : 0) + layer.semitones) % 12 + 12) % 12;
  return (((Math.round(12 * Math.log2(layer.freq / NOTE.G4))) % 12) + 12) % 12;
}

export function layerPower(layer: RewardLayer): number {
  return layer.kind === 'sample' ? layer.gain * SAMPLE_PEAK : layer.gain;
}

export function planReward(info: RewardInfo): RewardPlan {
  const base = Number.isFinite(info.baseScore) ? info.baseScore : 1;
  const tier = (base >= CONNECTION_POINTS.sameCharacter ? 4 : base >= CONNECTION_POINTS.samePronunciation ? 3 : base >= CONNECTION_POINTS.relatedInitial ? 2 : 1) as RewardPlan['tier'];
  const layers: RewardLayer[] = [];

  if (tier === 1) {
    layers.push(
      sample('c1', 0, 0, 0.49, 0.29, true),
      { kind: 'bell', at: 0.085, freq: NOTE.B4, gain: 0.19, decay: 0.32 },
    );
  } else if (tier === 2) {
    layers.push(
      sample('c1', 0, 0, 0.36, 0.28, true), sample('c2', 0.075, 0, 0.42, 0.32, true),
      { kind: 'bell', at: 0.155, freq: NOTE.G5, gain: 0.22, decay: 0.38 },
    );
  } else if (tier === 3) {
    layers.push(sample('chord', 0, 0, 0.75, 2, true, 1));   // exactly the chord it always was
  } else {
    // a quick rising arpeggio G4 B4 D5 E5 G5, the chord under it from the third note, a fine bell on top
    layers.push(
      sample('c1', 0, 0, 0.5, 0.5, true), sample('c1', 0.045, 4, 0.5, 0.5, true), sample('c2', 0.09, 0, 0.5, 0.5, true),
      sample('c1', 0.135, 9, 0.45, 0.5, true), sample('c1', 0.18, 12, 0.5, 0.5, true),
      sample('chord', 0.09, 0, 0.5, 2, true, 1),
      { kind: 'bell', at: 0.2, freq: NOTE.G6, gain: 0.16, decay: 0.7 },
    );
  }

  // the time bonus: +1 a warmer fullness (an octave below), +2 that and a bright accent (a high D)
  if (info.timeBonus >= 1) layers.push(sample('c1', 0, -12, tier < 3 ? 0.12 : 0.32, tier < 3 ? 0.32 : 1, false, tier < 3 ? 0.12 : 0.5));
  if (info.timeBonus >= 2) layers.push(sample('c2', tier < 3 ? 0.18 : 0.03, 12, tier < 3 ? 0.09 : 0.26, 0.4, false, 0.15));

  const mainEnd = Math.max(...layers.map(l => l.at));

  // a verified Chengyu: a quick pipa-like run up the scale and a tremolo on the top note
  let ornamentEnd = mainEnd;
  let chengyuAccentAt: number | null = null;
  if (info.bonusType === 'chengyu') {
    const start = mainEnd + 0.12;
    const run = [NOTE.G5, NOTE.A5, NOTE.B5, NOTE.D6, NOTE.E6];
    run.forEach((freq, i) => layers.push({ kind: 'pluck', at: start + i * 0.04, freq, gain: 0.15, decay: 0.2 }));
    for (let i = 1; i <= 3; i++) layers.push({ kind: 'pluck', at: start + 0.16 + i * 0.03, freq: NOTE.E6, gain: 0.11, decay: 0.18 });
    ornamentEnd = start + 0.16 + 3 * 0.03;
    chengyuAccentAt = start + (run.length - 1) * 0.04;   // the top note of the run, before the tremolo
  }

  // 9 or more points: a short festive finale of bell tones
  if (info.totalScore >= FINALE_POINTS) {
    const start = ornamentEnd + 0.08;
    [NOTE.G5, NOTE.D6, NOTE.G6].forEach((freq, i) => layers.push({ kind: 'bell', at: start + i * 0.07, freq, gain: 0.18, decay: 0.9 }));
  }

  const power = Math.sqrt(layers.reduce((sum, l) => sum + layerPower(l) ** 2, 0));
  return { tier, layers, scale: Math.min(1, MIX_TARGET / power), chengyuAccentAt };
}

/** The time of the last rising pipa tone, in milliseconds after the reward starts (null without a verified Chengyu); the points popup uses the same number */
export function chengyuAccentMs(info: RewardInfo): number | null {
  const at = planReward(info).chengyuAccentAt;
  return at === null ? null : Math.round(at * 1000);
}

/** The partials of the fine bell: ratio to the fundamental and relative gain (inharmonic, as a bianzhong is) */
export const BELL_PARTIALS: readonly (readonly [number, number])[] = [[1, 1], [2.43, 0.5], [3.92, 0.28]];
