// Holiday fish: on special days the fish of the day gets a themed name and
// some decoration (a hat, things floating around it). The fish itself is
// drawn as usual, so the frame still gets an ordinary 1-bit bitmap.
//
// To add your own days (birthdays, anniversaries), add entries to PERSONAL
// below. Use `node render/render.mjs --holiday <theme>` to preview a theme
// on any day.

import { createHash } from 'node:crypto';

// Your own days: { date: 'MM-DD', theme: <a key of THEMES> }. For example:
//   { date: '06-15', theme: 'birthday' },
export const PERSONAL = [
  { date: '02-06', theme: 'birthday' },
  { date: '05-20', theme: 'birthday' },
  { date: '07-15', theme: 'birthday' },
];

// Each theme: the genus that replaces the fish name's first word (Latin-ish,
// letters only: fishdraw's font has nothing else), extra room to leave
// around the fish (px), and what to draw.
export const THEMES = {
  newyearseve: {
    title: "New Year's Eve",
    genus: 'Sylvestrichthys', // St. Sylvester's day
    room: { top: 50 },
    hat: partyHat,
    scatter: [{ shape: confetti, count: 40, size: [12, 20], width: 2 }],
  },
  newyear: {
    title: "New Year's Day",
    genus: 'Kalendichthys', // the Kalends, first day of the Roman month
    room: { top: 50 },
    hat: partyHat,
    scatter: [
      { shape: firework, count: 3, size: [60, 95], width: 2 },
      { shape: confetti, count: 24, size: [12, 20], width: 2 },
    ],
  },
  valentine: {
    title: "Valentine's Day",
    genus: 'Amorichthys',
    scatter: [
      { shape: heart, count: 6, size: [28, 44], width: 0 },
      { shape: heart, count: 14, size: [14, 30], width: 2 },
    ],
  },
  leapday: {
    title: 'Leap Day',
    genus: 'Saltichthys', // saltus, a leap
    tilt: 0.28, // nose up
    room: { bottom: 40 },
    after: splashUnderTail,
  },
  stpatrick: {
    title: "St. Patrick's Day",
    genus: 'Hibernichthys', // Hibernia, Ireland
    room: { top: 55 },
    hat: buckleTopHat,
    scatter: [{ shape: shamrock, count: 16, size: [20, 36], width: 2 }],
  },
  aprilfools: {
    title: "April Fools' Day",
    genus: 'Credulichthys', // the gullible fish
    room: { left: 60 },
    after: fishHook,
  },
  easter: {
    title: 'Easter',
    genus: 'Paschichthys',
    room: { top: 70 },
    hat: bunnyEars,
    scatter: [{ shape: egg, count: 10, size: [26, 40], width: 2 }],
  },
  july4: {
    title: 'Independence Day',
    genus: 'Libertichthys',
    room: { top: 55 },
    hat: starTopHat,
    scatter: [
      { shape: firework, count: 4, size: [60, 95], width: 2 },
      { shape: star, count: 10, size: [12, 20], width: 2 },
    ],
  },
  halloween: {
    title: 'Halloween',
    genus: 'Lemurichthys', // lemures, restless spirits
    room: { top: 60 },
    hat: witchHat,
    scatter: [{ shape: bat, count: 9, size: [36, 64], width: 0 }],
  },
  thanksgiving: {
    title: 'Thanksgiving',
    genus: 'Gratichthys',
    room: { top: 55 },
    hat: pilgrimHat,
    scatter: [{ shape: leaf, count: 14, size: [24, 40], width: 2 }],
  },
  christmaseve: {
    title: 'Christmas Eve',
    genus: 'Vigilichthys', // the vigil
    room: { top: 55 },
    hat: santaHat,
    scatter: [{ shape: star, count: 18, size: [8, 18], width: 2 }],
  },
  christmas: {
    title: 'Christmas',
    genus: 'Natalichthys',
    room: { top: 55 },
    hat: santaHat,
    scatter: [{ shape: snowflake, count: 22, size: [16, 34], width: 2 }],
  },
  springequinox: {
    title: 'Spring Equinox',
    genus: 'Vernichthys', // ver, spring
    room: { top: 40 },
    // day and night in balance: the sun on one side, the moon on the other
    scatter: [
      { shape: sun, count: 1, size: [70, 90], width: 2, area: [0, 0.5], band: [0, 0.6], upright: true },
      { shape: moon, count: 1, size: [60, 80], width: 0, area: [0.5, 1], band: [0, 0.6], upright: true },
      { shape: flower, count: 12, size: [22, 34], width: 2 },
    ],
  },
  summersolstice: {
    title: 'Summer Solstice',
    genus: 'Aestivichthys', // aestas, summer
    room: { top: 55 },
    hat: sunHat,
    scatter: [
      { shape: sun, count: 1, size: [75, 100], width: 2, band: [0, 0.6], upright: true },
      { shape: gull, count: 6, size: [26, 42], width: 2 },
    ],
  },
  autumnequinox: {
    title: 'Autumn Equinox',
    genus: 'Autumnichthys',
    room: { top: 40 },
    scatter: [
      { shape: sun, count: 1, size: [70, 90], width: 2, area: [0, 0.5], band: [0, 0.6], upright: true },
      { shape: moon, count: 1, size: [60, 80], width: 0, area: [0.5, 1], band: [0, 0.6], upright: true },
      { shape: acorn, count: 6, size: [24, 34], width: 2 },
      { shape: leaf, count: 8, size: [24, 38], width: 2 },
    ],
  },
  wintersolstice: {
    title: 'Winter Solstice',
    genus: 'Brumichthys', // bruma, the shortest day
    room: { top: 55 },
    hat: beanie,
    // the longest night
    scatter: [
      { shape: moon, count: 1, size: [70, 95], width: 0, band: [0, 0.6], upright: true },
      { shape: star, count: 22, size: [8, 18], width: 2 },
    ],
  },
  birthday: {
    title: 'Birthday',
    genus: 'Genethlichthys', // genethlia, birthday
    room: { top: 50 },
    hat: partyHat,
    scatter: [
      { shape: balloon, count: 5, size: [40, 56], width: 2 },
      { shape: confetti, count: 24, size: [12, 20], width: 2 },
    ],
  },
};

// The theme key for a date ('YYYY-MM-DD'), or null on an ordinary day.
export function holidayFor(date) {
  const [y, m, d] = date.split('-').map(Number);
  const md = date.slice(5);
  const personal = PERSONAL.find((p) => p.date === md);
  if (personal) return personal.theme;
  const fixed = {
    '01-01': 'newyear', '02-14': 'valentine', '02-29': 'leapday', '03-17': 'stpatrick',
    '04-01': 'aprilfools', '07-04': 'july4', '10-31': 'halloween', '12-24': 'christmaseve',
    '12-25': 'christmas', '12-31': 'newyearseve',
  };
  if (fixed[md]) return fixed[md];
  const [em, ed] = easter(y);
  if (m === em && d === ed) return 'easter';
  // US Thanksgiving: the fourth Thursday of November.
  const firstThu = 1 + ((4 - new Date(Date.UTC(y, 10, 1)).getUTCDay() + 7) % 7);
  if (m === 11 && d === firstThu + 21) return 'thanksgiving';
  // Solstices and equinoxes, on the date they fall in the frame's time zone.
  for (const [i, key] of ['springequinox', 'summersolstice', 'autumnequinox', 'wintersolstice'].entries()) {
    if (localDate(seasonStart(y, i)) === date) return key;
  }
  return null;
}

// The frame's time zone (firmware config.h TZ_INFO "EST5EDT,..."). Only
// used to put solstices and equinoxes on the right local date.
export const LOCAL_TIME_ZONE = 'America/New_York';

function localDate(when) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: LOCAL_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(when);
}

// The moment of the March equinox (i = 0), June solstice (1), September
// equinox (2) or December solstice (3) of a year, as a Date. Meeus,
// Astronomical Algorithms, ch. 27: good to about a minute for 1000-3000.
export function seasonStart(year, i) {
  const Y = (year - 2000) / 1000;
  const poly = [
    [2451623.80984, 365242.37404, 0.05169, -0.00411, -0.00057],
    [2451716.56767, 365241.62603, 0.00325, 0.00888, -0.00030],
    [2451810.21715, 365242.01767, -0.11575, 0.00337, 0.00078],
    [2451900.05952, 365242.74049, -0.06223, -0.00823, 0.00032],
  ][i];
  const jde0 = poly.reduce((sum, c, k) => sum + c * Y ** k, 0);
  const T = (jde0 - 2451545.0) / 36525;
  const deg = Math.PI / 180;
  const W = (35999.373 * T - 2.47) * deg;
  const dl = 1 + 0.0334 * Math.cos(W) + 0.0007 * Math.cos(2 * W);
  const terms = [
    [485, 324.96, 1934.136], [203, 337.23, 32964.467], [199, 342.08, 20.186], [182, 27.85, 445267.112],
    [156, 73.14, 45036.886], [136, 171.52, 22518.443], [77, 222.54, 65928.934], [74, 296.72, 3034.906],
    [70, 243.58, 9037.513], [58, 119.81, 33718.147], [52, 297.17, 150.678], [50, 21.02, 2281.226],
    [45, 247.54, 29929.562], [44, 325.15, 31555.956], [29, 60.93, 4443.417], [18, 155.12, 67555.328],
    [17, 288.79, 4562.452], [16, 198.04, 62894.029], [14, 199.76, 31436.921], [12, 95.39, 14577.848],
    [12, 287.11, 31931.756], [12, 320.81, 34777.259], [9, 227.73, 1222.114], [8, 15.45, 16859.074],
  ];
  const S = terms.reduce((sum, [A, B, C]) => sum + A * Math.cos((B + C * T) * deg), 0);
  const jde = jde0 + (0.00001 * S) / dl; // Terrestrial Time
  const DELTA_T = 69 / 86400; // TT - UT, about 69 s this century
  return new Date((jde - DELTA_T - 2440587.5) * 86400000);
}

// Western Easter Sunday as [month, day] (the anonymous Gregorian algorithm).
export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  return [month, ((h + l - 7 * m + 114) % 31) + 1];
}

// "Genus species" -> "<theme genus> species".
export function themedName(key, name) {
  return `${THEMES[key].genus} ${name.split(' ').slice(1).join(' ')}`;
}

// Tilts the fish (not its name) for themes that ask for it. Mutates and
// returns the fish from drawFish().
export function poseFish(key, fish) {
  const tilt = THEMES[key].tilt;
  if (!tilt) return fish;
  let cx = 0, cy = 0, n = 0;
  for (const line of fish.polylines) for (const [x, y] of line) { cx += x; cy += y; n++; }
  cx /= n; cy /= n;
  const c = Math.cos(tilt), s = Math.sin(tilt);
  const rot = ([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
  fish.polylines = fish.polylines.map((line) => line.map(rot));
  if (fish.anchors) fish.anchors = { snout: rot(fish.anchors.snout), neck: rot(fish.anchors.neck) };
  return fish;
}

// Options for renderFish(): the room to leave and the decorate() callback.
// `seed` (the date) makes the scattering repeatable.
export function decorations(key, seed) {
  const theme = THEMES[key];
  return {
    room: theme.room || {},
    decorate(decor) {
      const rand = prng(`${key} ${seed}`);
      if (theme.hat && decor.anchors) placeHat(decor, theme.hat);
      if (theme.after) theme.after(decor, rand);
      for (const item of theme.scatter || []) scatter(decor, rand, item);
    },
  };
}

// --- placing things ---------------------------------------------------------

// Sits a hat on the top of the head, between the snout and the neck, tilted
// back a little. Hat shapes are drawn in a unit frame: base centred on
// (0, 0), about 1 wide, rising towards -y.
function placeHat(decor, hatFn) {
  const { snout, neck } = decor.anchors;
  const fishWidth = decor.fishBox.right - decor.fishBox.left;
  const size = Math.max(48, Math.min(80, fishWidth * 0.11));
  const x = snout[0] + (neck[0] - snout[0]) * 0.55;
  const y = decor.topAt(x);
  if (y >= 480) return;
  const slope = (decor.topAt(x + 12) - decor.topAt(x - 12)) / 24;
  const angle = Math.atan(slope) * 0.5 + 0.12;
  const at = (p) => place(p, x, y + size * 0.16, size, angle);
  const hat = hatFn();
  for (const part of hat) {
    const poly = part.poly.map(at);
    if (part.solid) decor.fill(poly);
    else decor.clear(poly);
    decor.draw([closed(poly)], decor.outline);
    for (const d of part.detail || []) decor.draw([d.map(at)], decor.lineWidth);
    for (const f of part.fill || []) decor.fill(f.map(at));
  }
  decor.claim({ left: x - size, top: y - size * 1.6, right: x + size, bottom: y });
}

// Scatters `count` copies of a shape into free space around the fish.
// width 0 means solid (filled) shapes. `area` and `band` limit it to a
// slice of the panel across and down ([0, 0.5] is the left or top half);
// `upright` turns off the random tilt (for the sun and moon).
function scatter(decor, rand, { shape: shapeFn, count, size: [smin, smax] = [20, 30], width, area = [0, 1], band = [0, 1], upright = false }) {
  let placed = 0;
  const span = 800 - 64;
  for (let tries = 0; placed < count && tries < count * 60; tries++) {
    const size = smin + rand() * (smax - smin);
    const x = 32 + size / 2 + (area[0] + rand() * (area[1] - area[0])) * (span - size);
    const y = 32 + size / 2 + (band[0] + rand() * (band[1] - band[0])) * (480 - 64 - size);
    const r = size * 0.6;
    const box = { left: x - r, top: y - r, right: x + r, bottom: y + r };
    if (!decor.isFree(box)) continue;
    const angle = upright ? 0 : (rand() - 0.5) * 0.8;
    const shape = shapeFn(rand);
    const at = (p) => place(p, x, y, size, angle);
    for (const line of shape.lines || []) decor.draw([line.map(at)], width || decor.lineWidth);
    for (const poly of shape.solid || []) {
      if (width === 0) decor.fill(poly.map(at));
      else decor.draw([closed(poly.map(at))], width);
    }
    for (const poly of shape.fill || []) decor.fill(poly.map(at));
    decor.claim({ left: box.left - 6, top: box.top - 6, right: box.right + 6, bottom: box.bottom + 6 });
    placed++;
  }
  // No room where it was asked for: put the rest anywhere that fits.
  if (placed < count && (area[0] > 0 || area[1] < 1 || band[0] > 0 || band[1] < 1)) {
    scatter(decor, rand, { shape: shapeFn, count: count - placed, size: [smin, smax], width, upright });
  }
}

// A line and hook dangling just in front of the fish's mouth.
function fishHook(decor) {
  if (!decor.anchors) return;
  const sy = decor.anchors.snout[1];
  const mouthX = decor.leftAt(sy);
  const hx = mouthX - 30, hy = sy + 6, r = 9;
  const lines = [
    [[hx, 32], [hx, hy - r * 2.2]],
    // eye of the hook
    circle(hx, hy - r * 2.2 - 3, 3, 10),
    // shank, bend and barbed point
    [[hx, hy - r * 2.2 + 0], [hx, hy], ...arc(hx + r, hy, r, Math.PI, 0, 12).slice(1), [hx + 2 * r, hy - r * 1.1], [hx + 2 * r - 5, hy - r * 0.5]],
  ];
  decor.draw(lines, decor.outline - 1);
  // a little worm curled on the bend
  const worm = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    worm.push([hx + r - 9 + t * 18, hy + r + 3 + Math.sin(t * Math.PI * 3) * 3]);
  }
  decor.draw([worm], 3);
  decor.claim({ left: hx - 20, top: 32, right: hx + 2 * r + 20, bottom: hy + r + 20 });
}

// Water splashing up under the leaping fish's tail.
function splashUnderTail(decor, rand) {
  const { left, right, bottom } = decor.fishBox;
  const cx = left + (right - left) * 0.8;
  const base = Math.min(448 - 10, bottom + 16);
  const lines = [];
  // a short stretch of ripples, kept to the tail's side of the name
  lines.push(wave(cx - 70, cx + 90, base, 3, 5));
  lines.push(wave(cx - 40, cx + 60, base + 9, 2, 3));
  // drops flying up
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.28;
    const d0 = 18 + rand() * 10, d1 = d0 + 12 + rand() * 14;
    lines.push([[cx + Math.cos(a) * d0, base - 4 + Math.sin(a) * d0 * 0.8], [cx + Math.cos(a) * d1, base - 4 + Math.sin(a) * d1 * 0.8]]);
  }
  decor.draw(lines, decor.lineWidth);
}

// --- hats (unit frame: base centred on 0,0, up is -y) ----------------------
// Each is a list of parts drawn in order: a polygon (whited out and
// outlined bold, or filled black if `solid`), and optional fine `detail`
// lines and small black `fill` polygons.

function santaHat() {
  const cone = [
    ...bezier([-0.46, -0.05], [-0.32, -0.95], [0.18, -1.02]),
    ...bezier([0.18, -1.02], [0.56, -1.05], [0.64, -0.5]).slice(1),
    ...bezier([0.64, -0.5], [0.42, -0.74], [0.46, -0.05]).slice(1),
  ];
  const fur = [];
  for (let i = 0; i < 9; i++) {
    const x = -0.5 + i * 0.125;
    fur.push(arc(x, -0.04, 0.05, Math.PI * 1.1, Math.PI * 1.9, 5));
  }
  return [
    { poly: cone, detail: [bezier([-0.1, -0.2], [0.05, -0.6], [0.3, -0.85])] },
    { poly: stadium(-0.56, 0.56, -0.2, 0.08), detail: fur },
    { poly: circle(0.64, -0.5, 0.14, 16), detail: tufts(0.64, -0.5, 0.08, 6) },
  ];
}

function partyHat() {
  const cone = [[-0.42, 0], [0.02, -1.45], [0.42, 0]];
  const dots = [];
  for (const [x, y] of [[-0.14, -0.3], [0.16, -0.38], [0.0, -0.72], [-0.06, -1.0], [0.1, -0.12], [-0.25, -0.08]]) {
    dots.push(circle(x, y, 0.05, 10));
  }
  const fringe = [];
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.32;
    fringe.push([[0.02, -1.45], [0.02 + Math.cos(a) * 0.22, -1.45 + Math.sin(a) * 0.22]]);
  }
  return [{ poly: cone, fill: dots, detail: [zigzag(-0.38, 0.38, -0.06, 0.05, 9), ...fringe] }];
}

function witchHat() {
  const cone = [
    ...bezier([-0.36, -0.08], [-0.14, -0.9], [0.1, -1.32]),
    ...bezier([0.1, -1.32], [0.3, -1.38], [0.5, -1.12]).slice(1),
    ...bezier([0.5, -1.12], [0.22, -1.12], [0.18, -0.96]).slice(1),
    ...bezier([0.18, -0.96], [0.24, -0.4], [0.36, -0.08]).slice(1),
  ];
  return [
    { poly: ellipse(0, -0.06, 0.8, 0.14, 32) },
    { poly: cone, detail: [bezier([-0.05, -0.5], [0.0, -0.8], [0.12, -1.05])] },
    { poly: [[-0.35, -0.12], [0.35, -0.12], [0.31, -0.3], [-0.31, -0.3]], solid: true },
    { poly: rect(-0.09, 0.09, -0.32, -0.1) },
  ];
}

function pilgrimHat() {
  return [
    { poly: ellipse(0, -0.06, 0.72, 0.13, 32) },
    { poly: [[-0.34, -0.08], [0.34, -0.08], [0.29, -1.0], [-0.29, -1.0]] },
    { poly: [[-0.335, -0.12], [0.335, -0.12], [0.322, -0.34], [-0.322, -0.34]], solid: true },
    { poly: rect(-0.12, 0.12, -0.38, -0.08), detail: [rect(-0.06, 0.06, -0.3, -0.16).concat([[-0.06, -0.3]])] },
  ];
}

function buckleTopHat() {
  return [
    { poly: ellipse(0, -0.06, 0.7, 0.13, 32) },
    { poly: [[-0.3, -0.08], [0.3, -0.08], [0.36, -0.95], [-0.36, -0.95]] },
    { poly: [[-0.305, -0.14], [0.305, -0.14], [0.315, -0.32], [-0.315, -0.32]], solid: true },
    { poly: rect(-0.11, 0.11, -0.36, -0.1), detail: [rect(-0.05, 0.05, -0.29, -0.17).concat([[-0.05, -0.29]])] },
  ];
}

function starTopHat() {
  const stripes = [];
  for (let i = -2; i <= 2; i++) stripes.push([[i * 0.12, -0.36], [i * 0.135, -0.93]]);
  const stars = [-0.18, 0, 0.18].map((x) => star().solid[0].map(([sx, sy]) => [x + sx * 0.13, -0.24 + sy * 0.13]));
  return [
    { poly: ellipse(0, -0.06, 0.7, 0.13, 32) },
    { poly: [[-0.3, -0.08], [0.3, -0.08], [0.36, -0.95], [-0.36, -0.95]], detail: stripes },
    { poly: [[-0.305, -0.13], [0.305, -0.13], [0.315, -0.35], [-0.315, -0.35]], fill: stars },
  ];
}

function bunnyEars() {
  const ear = (cx, tilt) => {
    const outer = ellipse(0, -0.62, 0.17, 0.62, 28).map((p) => rotate(p, tilt)).map(([x, y]) => [x + cx, y]);
    const inner = ellipse(0, -0.66, 0.07, 0.44, 20).map((p) => rotate(p, tilt)).map(([x, y]) => [x + cx, y]);
    return { poly: outer, detail: [closed(inner)] };
  };
  return [ear(-0.2, -0.25), ear(0.22, 0.18)];
}

function sunHat() {
  const flowerAt = flower().solid.map((petal) => petal.map(([x, y]) => [0.26 + x * 0.4, -0.21 + y * 0.4]));
  return [
    { poly: ellipse(0, -0.07, 0.95, 0.16, 40) },
    { poly: [...arc(0, -0.1, 0.42, Math.PI, Math.PI * 2, 20).map(([x, y]) => [x, -0.1 + (y + 0.1) * 1.5])] },
    { poly: [[-0.415, -0.14], [0.415, -0.14], [0.395, -0.27], [-0.395, -0.27]], solid: true },
    ...flowerAt.map((petal) => ({ poly: petal })),
    { poly: circle(0.26, -0.21, 0.03, 8), solid: true },
  ];
}

function beanie() {
  const ribs = [];
  for (let i = -4; i <= 4; i++) ribs.push([[i * 0.11, -0.2], [i * 0.11, 0.0]]);
  return [
    { poly: arc(0, -0.18, 0.47, Math.PI, Math.PI * 2, 24).map(([x, y]) => [x, -0.18 + (y + 0.18) * 1.35]), detail: [
      bezier([-0.3, -0.25], [-0.15, -0.55], [0.0, -0.8]), bezier([0.3, -0.25], [0.15, -0.55], [0.0, -0.8]),
    ] },
    { poly: rect(-0.52, 0.52, -0.22, 0.03), detail: ribs },
    { poly: circle(0, -0.86, 0.14, 16), detail: tufts(0, -0.86, 0.09, 7) },
  ];
}

// --- scattered shapes (unit size, centred on 0,0) ----------------------------
// Each returns { lines, solid, fill }: open polylines, closed outlines (or
// filled shapes when scattered with width 0), and always-filled bits.

function heart() {
  const pts = [];
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push([x / 34, (y + 2) / 34]);
  }
  return { solid: [pts] };
}

function shamrock() {
  const leaf = heart().solid[0];
  const leaves = [0, 2.1, 4.2].map((a) => leaf.map(([x, y]) => rotate([x * 0.55, y * 0.55 - 0.2], a)));
  return { solid: leaves, lines: [bezier([0, 0.05], [0.05, 0.3], [0.2, 0.5])] };
}

function snowflake() {
  const lines = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const arm = (d) => [Math.cos(a) * d, Math.sin(a) * d];
    lines.push([[0, 0], arm(0.5)]);
    for (const [d, l] of [[0.25, 0.14], [0.38, 0.1]]) {
      const [bx, by] = arm(d);
      for (const s of [-1, 1]) lines.push([[bx, by], [bx + Math.cos(a + s * 1.0) * l, by + Math.sin(a + s * 1.0) * l]]);
    }
  }
  return { lines };
}

function star() {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.2 : 0.5;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return { solid: [pts] };
}

function egg(rand) {
  const outline = [];
  for (let i = 0; i < 36; i++) {
    const t = (i / 36) * Math.PI * 2;
    const y = -Math.cos(t) * 0.5;
    outline.push([Math.sin(t) * 0.36 * (1 - y * 0.25), y]);
  }
  const halfWidth = (y) => 0.36 * Math.sqrt(Math.max(0, 1 - (2 * y) ** 2)) * (1 - y * 0.25) - 0.03;
  const lines = [];
  const style = Math.floor(rand() * 3);
  if (style === 0) {
    for (const y of [-0.12, 0.12]) lines.push(zigzag(-halfWidth(y), halfWidth(y), y, 0.06, 6));
  } else if (style === 1) {
    for (const y of [-0.22, 0, 0.22]) lines.push([[-halfWidth(y), y], [halfWidth(y), y]]);
  } else {
    lines.push(wave(-halfWidth(0), halfWidth(0), 0, 4, 0.07));
  }
  const fill = style === 1 ? [[-0.12, -0.11], [0.12, -0.11], [0, 0.11]].map(([x, y]) => circle(x, y, 0.04, 8)) : [];
  return { solid: [outline], lines, fill };
}

function bat() {
  const half = [
    [0, -0.08], [0.04, -0.2], [0.07, -0.1], [0.16, -0.14], [0.32, -0.26], [0.5, -0.3],
    [0.46, -0.12], [0.5, 0.04], [0.4, -0.02], [0.32, 0.1], [0.24, 0.0], [0.14, 0.1], [0.06, 0.04], [0, 0.14],
  ];
  const left = half.slice(1, -1).reverse().map(([x, y]) => [-x, y]);
  return { solid: [[...half, ...left]] };
}

function leaf() {
  const outline = [...bezier([0, -0.5], [0.42, -0.1], [0, 0.4]), ...bezier([0, 0.4], [-0.42, -0.1], [0, -0.5]).slice(1)];
  const lines = [[[0, -0.42], [0, 0.55]]];
  for (const y of [-0.2, 0, 0.2]) {
    lines.push([[0, y], [0.18, y - 0.12]]);
    lines.push([[0, y], [-0.18, y - 0.12]]);
  }
  return { solid: [outline], lines };
}

function firework(rand) {
  const lines = [];
  const n = 14 + Math.floor(rand() * 6);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    lines.push([[c * 0.12, s * 0.12], [c * 0.3, s * 0.3]]);
    lines.push([[c * 0.36, s * 0.36], [c * 0.44, s * 0.44]]);
  }
  const fill = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    fill.push(circle(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.018, 6));
  }
  return { lines, fill };
}

function confetti(rand) {
  const kind = Math.floor(rand() * 3);
  if (kind === 0) return { fill: [rect(-0.3, 0.3, -0.12, 0.12)] };
  if (kind === 1) return { lines: [wave(-0.45, 0.45, 0, 2, 0.15)] };
  return { solid: [circle(0, 0, 0.2, 10)] };
}

function sun() {
  const lines = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r1 = i % 2 ? 0.38 : 0.48;
    lines.push([[Math.cos(a) * 0.3, Math.sin(a) * 0.3], [Math.cos(a) * r1, Math.sin(a) * r1]]);
  }
  return { solid: [ellipse(0, 0, 0.24, 0.24, 32)], lines };
}

// A crescent, lit on the right.
function moon() {
  const a = (110 * Math.PI) / 180;
  const outer = arc(0, 0, 0.42, -a, a, 24);
  const inner = bezier(outer[outer.length - 1], [0.22, 0], outer[0]).slice(1, -1);
  return { solid: [outer.concat(inner)] };
}

function flower() {
  const petals = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    petals.push(ellipse(0, -0.24, 0.12, 0.2, 16).map((p) => rotate(p, a)));
  }
  return { solid: petals, fill: [circle(0, 0, 0.08, 10)] };
}

function gull() {
  return { lines: [bezier([-0.48, 0.08], [-0.24, -0.26], [0, 0.06]).concat(bezier([0, 0.06], [0.24, -0.26], [0.48, 0.08]).slice(1))] };
}

function acorn() {
  const nut = [...bezier([-0.24, -0.06], [-0.28, 0.42], [0, 0.48]), ...bezier([0, 0.48], [0.28, 0.42], [0.24, -0.06]).slice(1)];
  const cap = [...arc(0, -0.06, 0.3, Math.PI, Math.PI * 2, 16).map(([x, y]) => [x, -0.06 + (y + 0.06) * 0.8]), [0.3, -0.04], [-0.3, -0.04]];
  return { solid: [nut], fill: [cap], lines: [[[0, -0.28], [0.05, -0.44]]] };
}

function balloon() {
  const body = ellipse(0, -0.12, 0.3, 0.38, 32);
  const knot = [[-0.05, 0.3], [0.05, 0.3], [0, 0.25]];
  const string = [];
  for (let i = 0; i <= 12; i++) string.push([Math.sin(i * 0.9) * 0.05, 0.3 + i * 0.04]);
  return { solid: [body], fill: [knot], lines: [string, bezier([-0.15, -0.3], [-0.2, -0.15], [-0.14, -0.02])] };
}

// --- geometry helpers -------------------------------------------------------

function place([x, y], cx, cy, size, angle) {
  const [rx, ry] = rotate([x * size, y * size], angle);
  return [cx + rx, cy + ry];
}

function rotate([x, y], a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [x * c - y * s, x * s + y * c];
}

function closed(poly) {
  return poly.concat([poly[0]]);
}

function bezier(p0, p1, p2, n = 16) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]);
  }
  return out;
}

function arc(cx, cy, r, a0, a1, n) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
}

function ellipse(cx, cy, rx, ry, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return out;
}

function circle(cx, cy, r, n) {
  return closed(ellipse(cx, cy, r, r, n));
}

function rect(x0, x1, y0, y1) {
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
}

// A rectangle with round ends (the fur trim of a Santa hat).
function stadium(x0, x1, y0, y1) {
  const r = (y1 - y0) / 2, cy = (y0 + y1) / 2;
  return [...arc(x1 - r, cy, r, -Math.PI / 2, Math.PI / 2, 10), ...arc(x0 + r, cy, r, Math.PI / 2, Math.PI * 1.5, 10)];
}

function tufts(cx, cy, r, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.3;
    out.push([[cx + Math.cos(a) * r * 0.4, cy + Math.sin(a) * r * 0.4], [cx + Math.cos(a) * r, cy + Math.sin(a) * r]]);
  }
  return out;
}

function zigzag(x0, x1, y, h, n) {
  const out = [];
  for (let i = 0; i <= n * 2; i++) out.push([x0 + ((x1 - x0) * i) / (n * 2), y + (i % 2 ? -h : h)]);
  return out;
}

function wave(x0, x1, y, periods, amp) {
  const out = [];
  const n = periods * 12;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    out.push([x0 + (x1 - x0) * t, y + Math.sin(t * periods * Math.PI * 2) * amp]);
  }
  return out;
}

// Small seeded PRNG (mulberry32) for scattering, so re-runs match.
function prng(text) {
  let a = createHash('sha256').update(text).digest().readUInt32BE(0);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
