'use client';

import { useState, type ReactNode } from 'react';
import { TeahouseButton } from '@/components/teahouse';
import styles from './academy.module.css';

export default function AcademyFilm({ children }: { children: ReactNode }) {
  const [watch, setWatch] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!watch) return (
    <div className={styles.ways}>
      <TeahouseButton size="sm" variant="secondary" onClick={() => setWatch(true)}>Watch the film · 1 min 35 s</TeahouseButton>
      {children}
    </div>
  );
  return <section aria-label="MandoMino film" style={{width:'100%',textAlign:'center'}}>
    {failed ? <p role="status">Video unavailable. You can still play Quick Start.</p> :
      <video aria-label="How to play MandoMino" controls playsInline autoPlay preload="metadata" style={{display:'block', width:'100%', aspectRatio:'16 / 9', maxHeight:'min(48dvh, max(7rem, 100cqh - 6.5rem))', marginBottom:'var(--tea-space-2)', background:'var(--tea-wood-950)'}} src="/academy/teahouse.mp4" onError={() => setFailed(true)}>
        <track kind="captions" label="English" srcLang="en" src="/academy/teahouse.en.vtt" default />
        <track kind="subtitles" label="简体中文" srcLang="zh-Hans" src="/academy/teahouse.zh.vtt" />
      </video>}
    <TeahouseButton size="sm" variant="secondary" onClick={() => { setWatch(false); setFailed(false); }}>Close film</TeahouseButton>
  </section>;
}
