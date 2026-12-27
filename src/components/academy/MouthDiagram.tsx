import type { MouthPlace } from '@/lib/academy';
import styles from './academy.module.css';

// A side view of the mouth, facing left, drawn for the Academy. Only what a learner needs: lips, teeth, the roof of the mouth, the tongue, and a golden dot
// where the sound is made. It is a teaching sketch, not an anatomical plate.

/** The tongue for each family: from the root, along the floor, to the tip, and back over the top */
const TONGUE: Record<MouthPlace, string> = {
  lips: 'M168 152 L80 138 Q60 132 62 118 Q66 108 86 104 Q120 96 146 102 Q162 106 170 118 Z',
  ridge: 'M168 152 L82 138 Q60 122 60 80 Q62 72 69 78 Q74 98 98 100 Q130 96 150 104 Q164 108 170 118 Z',
  back: 'M168 152 L82 140 Q64 134 66 122 Q74 112 94 106 Q114 92 124 70 Q134 52 146 64 Q164 84 170 118 Z',
  palate: 'M168 152 L82 138 Q56 128 57 112 Q62 100 70 84 Q80 56 96 54 Q112 58 128 80 Q154 100 170 118 Z',
  curled: 'M168 152 L84 138 Q68 118 72 66 Q76 56 82 66 Q84 90 104 96 Q134 90 152 102 Q164 108 170 118 Z',
  teeth: 'M168 152 L82 138 Q62 122 56 96 Q56 86 66 88 Q90 90 112 96 Q136 94 152 104 Q164 108 170 118 Z',
};
/** Where the sound is made */
const SPOT: Record<MouthPlace, readonly [number, number]> = { lips: [34, 88], ridge: [63, 74], back: [140, 57], palate: [95, 51], curled: [77, 58], teeth: [55, 88] };

export default function MouthDiagram({ place, label }: { place: MouthPlace; label: string }) {
  const closed = place === 'lips';
  const [x, y] = SPOT[place];
  return (
    <svg className={styles.mouth} viewBox="0 0 200 165" role="img" aria-label={`Side view of the mouth. ${label}`}>
      {/* the head: nose, upper lip side and the space above the palate */}
      <path className={styles.flesh} d="M44 8 Q34 30 16 48 Q12 56 26 60 L30 72 L48 68 L56 70 Q64 76 70 64 Q80 46 110 44 Q138 46 156 80 L164 78 Q160 40 178 8 Z" />
      {/* lower jaw and throat */}
      <path className={styles.flesh} d="M30 106 L48 112 L58 128 L84 146 L166 160 L166 165 L56 165 Q30 150 30 130 Z" />
      <path className={styles.tongue} d={TONGUE[place]} />
      <path className={styles.tooth} d="M48 68 L57 70 L52 86 L48 86 Z" />
      <path className={styles.tooth} d="M48 113 L56 116 L53 98 L49 98 Z" />
      <ellipse className={styles.lip} cx="36" cy={closed ? 80 : 74} rx="11" ry="9" />
      <ellipse className={styles.lip} cx="36" cy={closed ? 97 : 107} rx="11" ry="9" />
      <circle className={styles.spot} cx={x} cy={y} r="7" />
    </svg>
  );
}
