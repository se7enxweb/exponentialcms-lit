// expImage(): an <img> of one alias with a srcset, or nothing when the alias is missing or unsafe.
import assert from 'node:assert/strict';
import { nothing, type TemplateResult } from 'lit';
import type { ImageValueLike } from '@exponentialcms/client';
import { expImage } from '@exponentialcms/lit';
import { show } from '../_mock/site.js';

// image { alt variations(aliases: ["i480", "i1200", "evil"]) { alias url width height } }
const image: ImageValueLike = {
  alt: 'The harbour at dawn',
  variations: [
    { alias: 'i480', url: '/var/site/storage/images/harbour-480.jpg', width: 480, height: 320 },
    { alias: 'i1200', url: 'https://cdn.example.com/harbour-1200.jpg', width: 1200, height: 800 },
    { alias: 'evil', url: 'javascript:alert(1)', width: 1, height: 1 },
  ],
};

// the bound values, in order: src, alt, width, height, srcset, sizes, loading
const hero = expImage(image, 'i1200', { srcSetAliases: ['i480', 'i1200', 'evil'], sizes: '100vw', loading: 'eager' }) as TemplateResult;
show(hero.values);
assert.deepEqual(hero.values, [
  'https://cdn.example.com/harbour-1200.jpg',
  'The harbour at dawn',
  1200,
  800,
  '/var/site/storage/images/harbour-480.jpg 480w, https://cdn.example.com/harbour-1200.jpg 1200w',
  '100vw',
  'eager',
]);
assert.match(hero.strings.join(''), /decoding="async"/);

// defaults: lazy loading, no srcset and no sizes without srcset aliases
const thumb = expImage(image, 'i480', { sizes: '50vw' }) as TemplateResult;
assert.deepEqual(thumb.values.slice(4), [nothing, nothing, 'lazy']);

// fallback alt for an image without one
const noAlt = expImage({ ...image, alt: '' }, 'i480', { alt: 'Harbour' }) as TemplateResult;
assert.equal(noAlt.values[1], 'Harbour');

// nothing: an alias not asked for, an unsafe address, no image
assert.equal(expImage(image, 'i2000'), nothing);
assert.equal(expImage(image, 'evil'), nothing);
assert.equal(expImage(null, 'i480'), nothing);
