import { describe, expect, it } from 'vitest';
import { detectImageMime } from './image-signature.js';

const pad = (head: number[]) => Buffer.concat([Buffer.from(head), Buffer.alloc(16)]);

const png = pad([137, 80, 78, 71, 13, 10, 26, 10]);
const jpeg = pad([0xff, 0xd8, 0xff, 0xe0]);
const gif = pad([...Buffer.from('GIF89a', 'latin1')]);
const webp = Buffer.concat([
  Buffer.from('RIFF', 'latin1'),
  Buffer.from([0, 0, 0, 0]),
  Buffer.from('WEBP', 'latin1'),
  Buffer.alloc(8),
]);

describe('detectImageMime', () => {
  it('identifies each supported format', () => {
    expect(detectImageMime(png)).toBe('image/png');
    expect(detectImageMime(jpeg)).toBe('image/jpeg');
    expect(detectImageMime(gif)).toBe('image/gif');
    expect(detectImageMime(webp)).toBe('image/webp');
  });

  it('rejects a file that only claims to be an image', () => {
    const svg = Buffer.from('<svg onload="alert(1)"></svg>'.padEnd(32), 'latin1');
    const html = Buffer.from('<!doctype html><script>'.padEnd(32), 'latin1');
    const elf = pad([0x7f, 0x45, 0x4c, 0x46]);

    expect(detectImageMime(svg)).toBeNull();
    expect(detectImageMime(html)).toBeNull();
    expect(detectImageMime(elf)).toBeNull();
  });

  it('rejects a file too short to identify', () => {
    expect(detectImageMime(Buffer.from([137, 80, 78]))).toBeNull();
    expect(detectImageMime(Buffer.alloc(0))).toBeNull();
  });

  it('rejects a RIFF container that is not WebP', () => {
    const wav = Buffer.concat([
      Buffer.from('RIFF', 'latin1'),
      Buffer.from([0, 0, 0, 0]),
      Buffer.from('WAVE', 'latin1'),
      Buffer.alloc(8),
    ]);
    expect(detectImageMime(wav)).toBeNull();
  });
});
