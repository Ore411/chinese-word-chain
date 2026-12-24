// What running out of time costs online. The Worker applies these, and the help text reads them, so the two cannot drift apart.
// Offline there are no points lost: Practice loses nothing, and the lives games take a life (3 lives).
export const TIMEOUT_PENALTY = 5;   // points taken from the player (online, every mode)
export const MAX_TIMEOUTS = 3;      // third missed turn puts a player out (online, games without lives)
export const STARTING_LIVES = 3;    // offline lives games
