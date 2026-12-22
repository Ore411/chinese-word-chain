import type { SVGProps } from 'react';

export type TeahouseIconName = 'back' | 'close' | 'check' | 'cross' | 'info' | 'star' | 'heart' | 'heart-empty' | 'plus' | 'sound' | 'sound-off' | 'crown' | 'search' | 'sliders' | 'dots' | 'cards';

const PATHS: Record<TeahouseIconName, { d: string; fill?: boolean }> = {
  back: { d: 'M15 4 7 12l8 8' },
  close: { d: 'm6 6 12 12M18 6 6 18' },
  check: { d: 'm5 12.5 4.5 4.5L19 7.5' },
  cross: { d: 'm7 7 10 10M17 7 7 17' },
  info: { d: 'M12 11v6M12 7.2v.1' },
  star: { d: 'm12 3.5 2.6 5.4 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.3 2.8 1-5.9-4.2-4.2 5.8-.8L12 3.5Z' },
  heart: { d: 'M12 20.5C6 16 3.5 12.7 3.5 9.4A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 8.5 1.8c0 3.3-2.5 6.6-8.5 11.1Z', fill: true },
  'heart-empty': { d: 'M12 20.5C6 16 3.5 12.7 3.5 9.4A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 8.5 1.8c0 3.3-2.5 6.6-8.5 11.1Z' },
  plus: { d: 'M12 5v14M5 12h14' },
  sound: { d: 'M4 9v6h4l5 4V5L8 9H4Zm12 0a4 4 0 0 1 0 6m2.5-9a8 8 0 0 1 0 12' },
  crown: { d: 'M3.5 18.5 2.5 8l5 4L12 4.5 16.5 12l5-4-1 10.5h-17Zm1.5 2.5h14', fill: true },
  search: { d: 'm20 20-4.2-4.2' },
  sliders: { d: 'M4 7h7m4 0h5M4 17h3m4 0h9' },
  dots: { d: 'M5.5 12h.01M12 12h.01M18.5 12h.01' },
  cards: { d: 'M7.5 3.5h9A1.5 1.5 0 0 1 18 5v10.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 15.5V5a1.5 1.5 0 0 1 1.5-1.5ZM4 7.5v11A1.5 1.5 0 0 0 5.5 20H15' },
  'sound-off': { d: 'M4 9v6h4l5 4V5L8 9H4Zm12 0 5 6m0-6-5 6' },
};

/** Line icons drawn in the current text colour. They replace emoji in the interface. */
export default function TeahouseIcon({ name, size = 22, ...rest }: { name: TeahouseIconName; size?: number } & Omit<SVGProps<SVGSVGElement>, 'name'>) {
  const { d, fill } = PATHS[name];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={fill ? 1.4 : name === 'dots' ? 3.4 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      <path d={d} />
      {name === 'info' && <circle cx="12" cy="12" r="9.5" strokeWidth="1.6" />}
      {name === 'search' && <circle cx="10.5" cy="10.5" r="6.5" />}
      {name === 'sliders' && <><circle cx="13" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>}
    </svg>
  );
}
