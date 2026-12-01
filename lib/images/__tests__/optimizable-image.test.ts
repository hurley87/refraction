import { describe, expect, it } from 'vitest';

import { isOptimizableImageSrc } from '../optimizable-image';

describe('isOptimizableImageSrc', () => {
  it.each([
    '/homepage/irl-tour-june.png',
    'https://dice-media.imgix.net/attachments/poster.jpg',
    'https://images.ra.co/abc.jpg',
    'https://abcd.supabase.co/storage/v1/object/public/events/poster.jpg',
    'https://drive.google.com/uc?id=123',
    'https://www.irl.energy/og.png',
  ])('allows configured src %s', (src) => {
    expect(isOptimizableImageSrc(src)).toBe(true);
  });

  it.each([
    'https://static.wixstatic.com/media/f001c1_68582eac~mv2.jpg/v1/fill/w_1200,h_1499/poster.jpg',
    'https://abcd.supabase.co/rest/v1/private.jpg',
    'https://drive.google.com/file/d/123/view',
    'http://images.ra.co/abc.jpg',
    '//cdn.example.com/poster.jpg',
    'not a url',
  ])('rejects unconfigured src %s', (src) => {
    expect(isOptimizableImageSrc(src)).toBe(false);
  });
});
