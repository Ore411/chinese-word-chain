// When the steam above the tea cup of the main menu moves (UI-21). A decoration: it stops whenever nobody could see or use it.

/** After this long without a tap, a key press, a pointer move or a scroll the steam fades out and stops */
export const STEAM_IDLE_MS = 60_000;

/** The steam moves only on the main menu itself (no sub menu, no dialog), on a visible page, and while somebody is there */
export function steamRuns(o: { active: boolean; pageVisible: boolean; idle: boolean }): boolean {
  return o.active && o.pageVisible && !o.idle;
}
