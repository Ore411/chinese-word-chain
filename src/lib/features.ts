import type { ChainMode } from './gameRules';

/**
 * Feature switches for the first release.
 *
 * RULESET_CHOICE: show the Learner / Advanced choice (crane and phoenix tiles) in the setup
 * screens and the online lobby. While it is off, every game in every mode uses the Standard
 * ruleset ('learner': connection points only, no word-length or chengyu bonuses), and Play vs
 * Computer and Pass & Play start straight from their tile. Switch it on to bring the choice back;
 * the Advanced scoring, the selector and its artwork are all still in place.
 */
export const RULESET_CHOICE = false;

/**
 * The ruleset a game really uses. With the choice switched off this is always Standard, even if
 * an old link, an old client or a room saved before this change asks for Advanced, so no hidden
 * Advanced bonus can reach a game. Every place that starts or scores a game goes through this.
 */
export function effectiveChainMode(requested: ChainMode | undefined | null): ChainMode {
  return RULESET_CHOICE && requested === 'advanced' ? 'advanced' : 'learner';
}
