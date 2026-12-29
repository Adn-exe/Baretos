import sharp from 'sharp';
import type { APIRoute } from 'astro';
import { COLUMNS, ROWS, SHEET_COUNT, SHEET_SIZE, TOTAL_FRAMES, framePath } from '../../data/sequence';

export function getStaticPaths() {
  return ['portrait', 'landscape'].flatMap(format =>
    Array.from({ length: SHEET_COUNT }, (_, index) => ({
      params: { sheet: `${format}-${index}` },
      props: { portrait: format === 'portrait', index }
    }))
  );
}

// Build from the production frames so a replacement shot also updates its previews.
export const GET: APIRoute = async ({ props }) => {
  const { portrait, index } = props;
  const width = portrait ? 216 : 384;
  const height = portrait ? 384 : 216;
  const tiles = [];
  for (let tile = 0; tile < SHEET_SIZE; tile++) {
    const frame = index * SHEET_SIZE + tile;
    if (frame >= TOTAL_FRAMES - 1) break;
    const input = await sharp('public' + framePath(frame, portrait))
      .resize(width, height).raw().toBuffer();
    tiles.push({
      input, raw: { width, height, channels: 3 as const },
      left: (tile % COLUMNS) * width,
      top: Math.floor(tile / COLUMNS) * height
    });
  }
  const sheet = await sharp({
    create: { width: COLUMNS * width, height: ROWS * height, channels: 3, background: 'black' }
  }).composite(tiles).webp({ quality: 78 }).toBuffer();
  return new Response(new Uint8Array(sheet), { headers: { 'Content-Type': 'image/webp' } });
};
