// The name of the game, in one place. Renamed from 茶馆接龙 (Teahouse Chain) to MandoMino on 24.12.2026.
// The logo (public/art/mandomino-logo.webp, src/app/icon.png, apple-icon.png, favicon.ico, opengraph-image.png)
// shows the four tiles 蛮 多 接 龙 with MAN DO MI NO.
export const GAME_NAME = 'MandoMino';
/** The name as the main menu sign writes it: four capital syllables without spaces, ivory and gold in turn (the syllables of the logo's tiles) */
export const GAME_NAME_PARTS = [
  { text: 'MAN', tone: 'ivory' }, { text: 'DO', tone: 'gold' }, { text: 'MI', tone: 'ivory' }, { text: 'NO', tone: 'gold' },
] as const;
/** The Chinese name on the main menu sign (the four tiles of the logo) */
export const GAME_NAME_ZH = '蛮多接龙';
export const GAME_TAGLINE = 'Chinese Word Chain';
export const GAME_DESCRIPTION = 'MandoMino: chain Chinese words by character or sound.';
export const GAME_LOGO = '/art/mandomino-logo.webp';
