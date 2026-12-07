// Loads the vendored, unmodified fishdraw.js and exposes it as a library.
//
// fishdraw.js is a plain script that keeps its PRNG state (`jsr`) and its
// Perlin noise table in top-level variables. Two consequences:
//   * main() seeds the name generator from Math.random()*10000, so it can
//     only ever produce 10,000 different fish.
//   * the Perlin table is built once per process, so in a warm Lambda the
//     same name would draw a different fish than in a cold one.
// Compiling the script as a function body and calling it once per fish
// avoids both: every fish starts from clean state, so a given name always
// draws the same fish. A short tail appended here (fishdraw.js itself is
// untouched) hands back a PRNG seed setter and fishdraw's internal
// random helpers, which species.mjs uses to pick its own parameters.

import { readFileSync } from 'node:fs';
import { createHash, randomInt } from 'node:crypto';
import vm from 'node:vm';
import { speciesParams } from './species.mjs';

const SOURCE_URL = new URL('./vendor/fishdraw/fishdraw.js', import.meta.url);
const TAIL = '\n;return { setSeed: (seed) => { jsr = seed; }, rand, rndtri, choice };\n';
const factory = vm.compileFunction(
  readFileSync(SOURCE_URL, 'utf8') + TAIL,
  ['module', 'require'],
  { filename: 'fishdraw.js' },
);

// Returns a fresh copy of fishdraw's exports plus its internals.
function loadFishdraw() {
  const module = { exports: {} };
  // `require.main !== module` keeps fishdraw's CLI block from running.
  const internals = factory(module, { main: null });
  return { api: module.exports, ...internals };
}

export const STYLES = ['natural', 'classic'];

// Returns { name, species, polylines, nameLines, anchors } where polylines
// (the fish) and nameLines (the name lettered under it) are arrays of
// [[x, y], ...] in fishdraw's 500x300 frame, and anchors = { snout, neck }
// are rough [x, y] points in the same frame for placing hats and such.
//   drawFish()                           a new random fish
//   drawFish({ seed: '2026-10-04' })     the same fish every time for this seed
//   drawFish({ name: 'Biggus fishus' })  the fish with this name
// style 'natural' (default) picks parameters from species.mjs, which keeps
// them to combinations that look like real fish. 'classic' is fishdraw's own
// generator, identical to `node fishdraw.js --seed "<name>" --format json`.
export function drawFish(options = {}) {
  const { fd, name, species, params } = pick(options);
  const { api } = fd;
  // What main() does, but keeping the name's strokes apart from the fish's.
  // cleanup() works line by line, so cleaning the parts separately gives
  // the same lines as cleaning the whole.
  const label = name + '.';
  const drawing = api.fish(params);
  const anchors = headAnchors(params, drawing);
  const framed = api.reframe(drawing, 20, label);
  const textCount = api.reframe([[[0, 0], [1, 1]]], 20, label).length - 1;
  const polylines = api.cleanup(framed.slice(0, framed.length - textCount));
  const nameLines = api.cleanup(framed.slice(framed.length - textCount));
  return { name, species, polylines, nameLines, anchors };
}

// The name, body plan and fishdraw parameters drawFish() would use, without
// drawing (which takes most of a second).
export function fishParams(options = {}) {
  const { name, species, params } = pick(options);
  return { name, species, params };
}

function pick({ name, seed, style = 'natural' }) {
  if (!STYLES.includes(style)) throw new Error(`unknown style ${style}`);
  const fd = loadFishdraw();
  const { api } = fd;
  if (name === undefined) {
    fd.setSeed(seed === undefined ? randomInt(1, 2 ** 31) : seedFrom(seed));
    name = api.binomen();
  }
  // Same seeding as main(): the name alone determines the drawing.
  fd.setSeed(api.str_to_seed(name));
  if (style === 'classic') return { fd, name, species: 'classic', params: api.generate_params() };
  return { fd, name, ...speciesParams(fd, api.default_params()) };
}

// Where fish() put the snout and the top of the neck (the head runs between
// them), moved the way reframe(drawing, 20, text) will move the drawing.
// Only rough: fish_head() adds up to 20 units of noise near the snout.
function headAnchors(params, drawing) {
  const snout = [50 - params.head_length, 150 + params.nose_height];
  const neckIndex = params.neck_type == 0 ? 6 : 5;
  const neck = [225 + (neckIndex / 31 - 0.5) * params.body_length, 150 - params.body_height * 0.8];
  // reframe()'s transform, without running it on the drawing.
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const line of drawing) {
    for (const [x, y] of line) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
  }
  const pad = 20, W = 500 - pad * 2, H = 300 - pad * 2 - 10;
  const s = Math.min(W / (maxX - minX), H / (maxY - minY));
  const px = (W - (maxX - minX) * s) / 2, py = (H - (maxY - minY) * s) / 2;
  const move = ([x, y]) => [(x - minX) * s + px + pad, (y - minY) * s + py + pad];
  return { snout: move(snout), neck: move(neck) };
}

// Hash the seed text so that neighbouring dates give unrelated fish
// (fishdraw's own str_to_seed barely mixes the last characters).
function seedFrom(text) {
  const n = createHash('sha256').update(String(text)).digest().readUInt32BE(0) >>> 1;
  return n || 1; // xorshift state must be non-zero
}
