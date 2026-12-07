// Local checks for the renderer. Writes only to a temp directory.
//
// Usage: node render/test.mjs

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { drawFish, fishParams } from './fishdraw-loader.mjs';
import { renderFish, HEIGHT, MARGIN, WIDTH } from './raster.mjs';
import { decorations, holidayFor, poseFish, THEMES } from './holidays.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));

// The classic style matches fishdraw's own CLI exactly.
const cli = execFileSync(process.execPath,
  [here('vendor/fishdraw/fishdraw.js'), '--seed', 'Biggus fishus', '--format', 'json'], { encoding: 'utf8' });
const classic = drawFish({ name: 'Biggus fishus', style: 'classic' });
assert.equal(JSON.stringify(classic.polylines.concat(classic.nameLines)), cli.trim());
console.log('classic style matches fishdraw CLI');

// The natural style: a name always draws the same fish, and every body
// plan turns up over a few hundred names.
assert.equal(JSON.stringify(drawFish({ name: 'Biggus fishus' })), JSON.stringify(drawFish({ name: 'Biggus fishus' })));
const plans = new Set();
for (let i = 0; i < 300; i++) plans.add(fishParams({ seed: `plan ${i}` }).species);
assert.equal(plans.size, 8, `body plans seen: ${[...plans]}`);
console.log(`natural style repeatable; plans: ${[...plans].join(', ')}`);

// Same date, same fish; different dates, different fish; random is random.
const a = drawFish({ seed: '2026-10-04' });
assert.equal(drawFish({ seed: '2026-10-04' }).name, a.name);
assert.notEqual(drawFish({ seed: '2026-10-05' }).name, a.name);
assert.notEqual(drawFish().name, drawFish().name);
console.log(`date seeding ok (2026-10-04: ${a.name})`);

// Bitmap size, and both pens stay inside the margin (a 2 px pen may
// overhang the margin line by 1 px), well clear of the firmware's battery
// icon at x >= 772, y >= 462.
// Holiday dates, fixed and movable.
assert.equal(holidayFor('2026-12-25'), 'christmas');
assert.equal(holidayFor('2027-01-01'), 'newyear');
assert.equal(holidayFor('2027-03-28'), 'easter');
assert.equal(holidayFor('2026-04-05'), 'easter');
assert.equal(holidayFor('2026-11-26'), 'thanksgiving');
assert.equal(holidayFor('2027-11-25'), 'thanksgiving');
assert.equal(holidayFor('2028-02-29'), 'leapday');
// Solstices and equinoxes fall on the Eastern-time date: the 2026 September
// equinox is 00:05 UTC on the 23rd, so 20:05 on the 22nd in New York.
assert.equal(holidayFor('2026-03-20'), 'springequinox');
assert.equal(holidayFor('2026-06-21'), 'summersolstice');
assert.equal(holidayFor('2026-09-22'), 'autumnequinox');
assert.equal(holidayFor('2026-09-23'), null);
assert.equal(holidayFor('2026-12-21'), 'wintersolstice');
assert.equal(holidayFor('2027-12-21'), 'wintersolstice');
assert.equal(holidayFor('2027-12-22'), null);
assert.equal(holidayFor('2026-10-04'), null);
console.log('holiday dates ok');

// Every theme stays inside the margin too (decorations are clipped to it),
// and decorating twice gives the same bitmap.
const bitmaps = [];
for (const w of [1, 2]) bitmaps.push([w, renderFish(a, { lineWidth: w })]);
for (const key of Object.keys(THEMES)) {
  const f = poseFish(key, drawFish({ seed: '2026-10-04' }));
  const buf = renderFish(f, { ...decorations(key, '2026-10-04') });
  assert.deepEqual(buf, renderFish(poseFish(key, drawFish({ seed: '2026-10-04' })), { ...decorations(key, '2026-10-04') }), key);
  bitmaps.push([key, buf]);
}
for (const [w, buf] of bitmaps) {
  assert.equal(buf.length, 48000);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const inside = x >= MARGIN - 1 && x <= WIDTH - MARGIN + 1 && y >= MARGIN - 1 && y <= HEIGHT - MARGIN + 1;
      if (inside) continue;
      assert.equal((buf[y * 100 + (x >> 3)] >> (7 - (x & 7))) & 1, 0, `ink at ${x},${y} (${w})`);
    }
  }
}
console.log('bitmap size and margins ok, plain and every holiday');

// End to end: the script's output, run twice for the same date, is identical.
const out = mkdtempSync(join(tmpdir(), 'cotd-'));
const run = () => execFileSync(process.execPath,
  [here('render.mjs'), '--date', '2026-10-04', '--out', out], { encoding: 'utf8' });
const snapshot = () => Object.fromEntries(['latest.bin', 'latest.svg', 'index.html', 'archive/2026-10-04.svg']
  .map((f) => [f, readFileSync(join(out, f))]));
process.stdout.write(run());
const first = snapshot();
run();
assert.deepEqual(snapshot(), first, 'a re-run for the same date should change nothing');
assert.equal(first['latest.bin'].length, 48000);
assert.match(first['latest.svg'].toString(), new RegExp(`<title>${a.name}\\.</title>`));
assert.match(first['index.html'].toString(), /archive\/2026-10-04\.svg/);
assert.deepEqual(readdirSync(join(out, 'archive')), ['2026-10-04.svg']);
rmSync(out, { recursive: true });
console.log('render.mjs output ok and repeatable');
