export const TOTAL_FRAMES = 241;
export const COLUMNS = 6;
export const ROWS = 5;
export const SHEET_SIZE = COLUMNS * ROWS;
// The last frame doubles as the static hero and always loads at full resolution.
export const SHEET_COUNT = Math.ceil((TOTAL_FRAMES - 1) / SHEET_SIZE);

export function framePath(index: number, portrait: boolean) {
  const folder = portrait ? 'hero-sequence-mobile' : 'hero-sequence';
  return `/assets/${folder}/frame-${String(index + 1).padStart(3, '0')}.webp`;
}
