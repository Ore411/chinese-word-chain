'use client';

import { TeahouseScreen, TeahousePanel, TeahouseProgress } from '@/components/teahouse';
import styles from './dictionaryLoading.module.css';

/**
 * Shown while the dictionary is being loaded before a game. The same scene, sign and wooden panel as the table and the
 * connecting screen, so the table appears in place of it without a jump. The loading time cannot be measured, so the
 * bar is the endless one: no made-up percentage and no extra actions.
 */
export default function DictionaryLoading() {
  return (
    <TeahouseScreen title="茶馆接龙" subtitle="Loading" music={false}>
      <TeahousePanel variant="wood" ornaments padding="lg">
        <div className={styles.loading} role="status">
          <p className={styles.text}>Loading dictionary…</p>
          <TeahouseProgress label="Loading dictionary" />
        </div>
      </TeahousePanel>
    </TeahouseScreen>
  );
}
