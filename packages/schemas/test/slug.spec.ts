import { expect, test } from 'vitest';
import { toSlug } from '../src/index.js';

test.each([
  ['Čika Đorđe', 'cika-djordje'],
  ['čćžšđ ČĆŽŠĐ', 'cczsdj-cczsdj'],
  ['Ana - -- Marija 2', 'ana-marija-2'],
  ['  Kapetan   Bura!  12 ', 'kapetan-bura-12'],
  ['Ponoć: „Kraj“ (1/2)', 'ponoc-kraj-1-2'],
  ['Élan Ørsted Łódź Öl', 'elan-orsted-lodz-ol'],
  ['Straße Ægir Œuvre', 'strasse-aegir-oeuvre'],
  ['ǆep', 'dzep'],
  ['Bura № 5', 'bura-no-5'],
  ['𝐁𝐔𝐑𝐀', 'bura'],
  ['S\u030cuma', 'suma'],
  ['?!…', ''],
  ['', ''],
])('rule 23: turns "%s" into "%s"', (text, slug) => {
  expect(toSlug(text)).toBe(slug);
});
