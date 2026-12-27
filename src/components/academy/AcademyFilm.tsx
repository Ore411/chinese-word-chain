'use client';

import { useState } from 'react';
import { TeahouseButton } from '@/components/teahouse';

export default function AcademyFilm() {
  const [watch, setWatch] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!watch) return <TeahouseButton size="sm" variant="secondary" onClick={() => setWatch(true)}>Watch the film · 1 min 10 s</TeahouseButton>;
  return <section aria-label="MandoMino film" style={{width:'100%',textAlign:'center'}}>
    {failed ? <p role="status">Video unavailable. You can still play Quick Start.</p> :
      <video aria-label="How to play MandoMino" controls playsInline autoPlay preload="metadata" style={{width:'100%', maxHeight:'48dvh', background:'var(--tea-wood-950)'}} src="/academy/teahouse.mp4" onError={() => setFailed(true)}>
        <track kind="captions" label="English" srcLang="en" src="/academy/teahouse.en.vtt" default />
        <track kind="subtitles" label="简体中文" srcLang="zh-Hans" src="/academy/teahouse.zh.vtt" />
      </video>}
    <TeahouseButton size="sm" variant="secondary" onClick={() => { setWatch(false); setFailed(false); }}>Close film</TeahouseButton>
  </section>;
}
