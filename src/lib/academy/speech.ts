import { useSyncExternalStore } from 'react';

// Bundled Mandarin examples first, then Web Speech on demand.

export type SpeechProblem = 'unsupported' | 'no-voice' | 'failed';

export interface SpeechState {
  /** The text that is being spoken, or null */
  speaking: string | null;
  problem: SpeechProblem | null;
}

export const SPEECH_PROBLEM_TEXT: Record<SpeechProblem, string> = {
  'unsupported': 'This browser cannot speak. The pinyin with its tone marks shows you how to say it.',
  'no-voice': 'No Mandarin voice is installed on this device. You can add one in the system settings under speech or text to speech. The pinyin shows you how to say it.',
  'failed': 'The voice did not start. Tap again, or read the pinyin.',
};

/** Slower than normal speech, so that tones are easy to hear */
export const SPEECH_RATE = 0.8;
/** A voice that has not started after this long will not start any more */
const START_LIMIT_MS = 4000;

const silent: SpeechState = { speaking: null, problem: null };
let state: SpeechState = silent;
let current: SpeechSynthesisUtterance | null = null;   // kept here: Safari and Chrome drop an utterance nobody holds, and its events with it
let startTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(next: SpeechState) {
  state = next;
  listeners.forEach(notify => notify());
}

const languageOf = (voice: Pick<SpeechSynthesisVoice, 'lang'>) => voice.lang.replace(/_/g, '-').toLowerCase();

/** The best Mandarin voice: mainland first, then Taiwan or Singapore. Cantonese (zh-HK, yue) is another language and is never used. */
export function pickMandarinVoice<V extends Pick<SpeechSynthesisVoice, 'lang' | 'localService'>>(voices: readonly V[]): V | null {
  const rank = (voice: V) => {
    const lang = languageOf(voice);
    if (/hk|mo\b|yue/.test(lang)) return 0;
    if (lang === 'zh-cn' || lang === 'cmn-cn' || lang === 'cmn-hans-cn' || lang === 'zh-hans-cn') return voice.localService ? 4 : 3;
    if (/^(zh|cmn)\b/.test(lang)) return voice.localService ? 2 : 1;
    return 0;
  };
  return voices.reduce<V | null>((best, voice) => (rank(voice) > (best ? rank(best) : 0) ? voice : best), null);
}

function finish(utterance: SpeechSynthesisUtterance, problem: SpeechProblem | null) {
  if (current !== utterance) return;   // an older word that was cut off by a new one
  clearTimeout(startTimer);
  current = null;
  set({ speaking: null, problem });
}

/** Speaks a Chinese word or character. Call it from a tap or key press only. */
// Only reviewed words are bundled. A tap loads a single short recording.
// Stopping also invalidates late play() rejections from a previous tap.
const recordings = new Set('今天 甜点 电脑 电 时间 有 朋友 妈妈 飞机 天气 你好 老师 高兴 可爱 好吃 家人 汽车 学习 中国 车站 上海 人口 森林 学生 生日 银行 旅行 音乐 快乐 什么 模型 明天 心情 晴天 请问 马上 麻烦 图书馆 女儿 耳机 我们 医生 太阳 国家 乐队 您好 大家'.split(' '));
let playing: HTMLAudioElement | null = null;
export function recordingPath(text: string): string | null {
  return recordings.has(text) ? '/academy/audio/' + [...text].map(c => c.codePointAt(0)!.toString(16)).join('-') + '.mp3' : null;
}

export function speak(text: string): void {
  stopSpeaking();
  const path = recordingPath(text);
  if (!path || typeof Audio === 'undefined') return speakOnDevice(text);
  const clip = new Audio();
  playing = clip;
  set({ speaking: text, problem: null });
  const fallback = () => {
    if (playing !== clip) return;
    stopSpeaking();
    speakOnDevice(text);
  };
  clip.onended = () => { if (playing === clip) stopSpeaking(); };
  clip.onerror = fallback;
  clip.onplaying = () => { if (playing === clip) clearTimeout(startTimer); };
  startTimer = setTimeout(fallback, START_LIMIT_MS);
  clip.src = path;
  try { void clip.play().catch(fallback); } catch { fallback(); }
}

function speakOnDevice(text: string): void {
  if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
    set({ speaking: null, problem: 'unsupported' });
    return;
  }
  const synth = window.speechSynthesis;
  let voices: SpeechSynthesisVoice[];
  try { voices = synth.getVoices(); } catch { set({ speaking: null, problem: 'failed' }); return; }
  const voice = pickMandarinVoice(voices);
  // Some browsers list their voices late or never. An empty list says nothing, so the browser may try by language; a list without Mandarin is an answer.
  if (!voice && voices.length > 0) {
    stopSpeaking();
    set({ speaking: null, problem: 'no-voice' });
    return;
  }
  clearTimeout(startTimer);
  current = null;
  if (synth.speaking || synth.pending) synth.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'zh-CN';
  utterance.rate = SPEECH_RATE;
  if (voice) utterance.voice = voice;
  utterance.onstart = () => { if (current === utterance) clearTimeout(startTimer); };
  utterance.onend = () => finish(utterance, null);
  utterance.onerror = event => finish(utterance, event.error === 'canceled' || event.error === 'interrupted' ? null
    : event.error === 'language-unavailable' || event.error === 'voice-unavailable' ? 'no-voice' : 'failed');
  current = utterance;
  set({ speaking: text, problem: null });
  startTimer = setTimeout(() => { if (current === utterance) { finish(utterance, 'failed'); synth.cancel(); } }, START_LIMIT_MS);
  try { synth.speak(utterance); } catch { finish(utterance, 'failed'); }
}

/** Silence, for example when the Academy closes */
export function stopSpeaking(): void {
  clearTimeout(startTimer);
  const clip = playing;
  playing = null;
  if (clip) {
    clip.onended = clip.onerror = clip.onplaying = null;
    clip.pause();
    clip.removeAttribute('src');
  }
  const wasSpeaking = current !== null;
  current = null;
  if (wasSpeaking) { try { window.speechSynthesis.cancel(); } catch { /* nothing to stop */ } }
  if (state !== silent) set(silent);
}

export function subscribeSpeech(notify: () => void): () => void {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}

export function useSpeech(): SpeechState {
  return useSyncExternalStore(subscribeSpeech, () => state, () => silent);
}
