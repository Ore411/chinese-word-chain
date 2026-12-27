// The Teahouse design system. Import from '@/components/teahouse'. See DESIGN-SYSTEM.md.
export { default as TeahouseScreen } from './TeahouseScreen';
export { default as TeahousePanel } from './TeahousePanel';
export { default as TeahouseButton } from './TeahouseButton';
export { default as TeahouseInput } from './TeahouseInput';
export { default as TeahouseCodeInput } from './TeahouseCodeInput';
export { default as TeahouseDialog } from './TeahouseDialog';
export { default as TeahouseConfirmDialog } from './TeahouseConfirmDialog';
export { default as TeahouseNotification } from './TeahouseNotification';
export { default as TeahouseSeats } from './TeahouseSeats';
export type { TeahouseSeat } from './TeahouseSeats';
export { default as TeahousePlayerRow } from './TeahousePlayerRow';
export { default as TeahouseStat } from './TeahouseStat';
export { default as TeahouseProgress } from './TeahouseProgress';
export { default as TeahouseEmptyState } from './TeahouseEmptyState';
export { default as TeahouseCheckbox } from './TeahouseCheckbox';
export { default as TeahouseToggle } from './TeahouseToggle';
export { default as TeahouseChoices } from './TeahouseChoices';
export type { TeahouseChoice } from './TeahouseChoices';
export { default as TeahouseSlider } from './TeahouseSlider';
export { default as TeahouseTileRow } from './TeahouseTileRow';
export { default as TeahouseIcon } from './icons';

// Existing game-table components, reused as they are
export { default as HangingSign } from '../HangingSign';
export { default as MahjongTile } from '../MahjongTile';
export { default as MahjongMat } from '../MahjongMat';

// Post-game results (see DESIGN-SYSTEM.md, "Results screens")
export { default as TeahouseResultsScreen } from './TeahouseResultsScreen';
export { default as TeahouseResultHeader } from './TeahouseResultHeader';
export type { TeahouseResultTone } from './TeahouseResultHeader';
export { default as TeahouseLeaderboard } from './TeahouseLeaderboard';
export type { LeaderboardEntry } from './TeahouseLeaderboard';
export { default as TeahouseResultStats } from './TeahouseResultStats';
export { default as TeahouseWordReview } from './TeahouseWordReview';
export type { ReviewWordItem, WordReviewNotice } from './TeahouseWordReview';

// My Vocabulary (see DESIGN-SYSTEM.md, "My Vocabulary scroll")
export { default as TeahouseScroll } from './TeahouseScroll';
export { default as TeahouseVocabularyRow } from './TeahouseVocabularyRow';
export { default as TeahouseSearchField } from './TeahouseSearchField';

// The MandoMino menu (see DESIGN-SYSTEM.md, "The menu: sign and tile shelf")
export { default as TeahouseMenuSign } from './TeahouseMenuSign';
export { default as SignTitle } from './SignTitle';
export { default as TeahouseTileShelf, TILE_TURN_MS } from './TeahouseTileShelf';
export type { TileShelfItem } from './TeahouseTileShelf';
export { useMenuTurn } from './useMenuTurn';
