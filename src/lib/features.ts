import type { ChainMode } from './gameRules';

/**
 * The Learner / Advanced selector (crane and phoenix tiles) stays hidden. Since the new scoring both names mean the same
 * rules: the points never depend on the mode (evaluateMove has no mode argument any more). Only the label is still carried
 * through links and saved rooms so that nothing old breaks.
 */
export const RULESET_CHOICE = false;

/** The mode label a game carries. With the choice switched off it is always 'learner', also for old links and saved rooms. */
export function effectiveChainMode(requested: ChainMode | undefined | null): ChainMode {
  return RULESET_CHOICE && requested === 'advanced' ? 'advanced' : 'learner';
}
