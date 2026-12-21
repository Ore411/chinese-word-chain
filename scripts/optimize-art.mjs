// Converts the supplied menu artwork (PNG) into small WebP files for the website.
// Usage: node scripts/optimize-art.mjs ~/Desktop/Mandarin-Link
import sharp from 'sharp';
import { join } from 'path';

const source = process.argv[2];
if (!source) throw new Error('Pass the folder with the PNG files');

const jobs = [
  ['hintergrund.png', 'menu-background.webp', 1170, 72],
  ['schild.png', 'menu-sign.webp', 1100, 85],
  ['stein-drache.png', 'tile-dragon.webp', 700, 86],
  ['stein-bambus.png', 'tile-panda.webp', 700, 86],
  ['stein-buch.png', 'tile-book.webp', 900, 86],
];

for (const [input, output, width, quality] of jobs) {
  const info = await sharp(join(source, input)).resize({ width, withoutEnlargement: true }).webp({ quality, alphaQuality: 90 }).toFile(join('public/art', output));
  console.log(`${output}: ${info.width}x${info.height}, ${(info.size / 1024).toFixed(0)} KB`);
}
