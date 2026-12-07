// Fits fishdraw polylines to the panel and rasterizes them to a 1-bit
// bitmap: row-major, MSB first, 1 = black.

import { deflateSync } from 'node:zlib';

export const WIDTH = 800;
export const HEIGHT = 480;
export const BYTES_PER_ROW = WIDTH / 8;

// 32 px keeps the drawing clear of the firmware's battery icon
// (20x10 px, 8 px from the bottom-right corner).
export const MARGIN = 32;

// Scales and centers polylines into WIDTH x HEIGHT minus MARGIN on each
// side, preserving aspect ratio. Returns new polylines. Any further
// arguments are fitted together with the first and returned after it:
// fitToPanel(fish, name) -> [fish, name].
export function fitToPanel(polylines, ...others) {
  const move = fitTransform(PANEL_BOX, polylines.concat(...others));
  const moveAll = (pls) => pls.map((line) => line.map(move));
  return others.length ? [moveAll(polylines), ...others.map(moveAll)] : moveAll(polylines);
}

// The drawable area inside the margin: { left, top, right, bottom }.
export const PANEL_BOX = { left: MARGIN, top: MARGIN, right: WIDTH - MARGIN, bottom: HEIGHT - MARGIN };

// The point transform that scales `lines` to fit `box` and centres them.
function fitTransform(box, lines) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const line of lines) {
    for (const [x, y] of line) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  const w = maxX - minX || 1;
  const h = maxY - minY || 1;
  const bw = box.right - box.left, bh = box.bottom - box.top;
  const s = Math.min(bw / w, bh / h);
  const ox = box.left + (bw - w * s) / 2 - minX * s;
  const oy = box.top + (bh - h * s) / 2 - minY * s;
  return ([x, y]) => [x * s + ox, y * s + oy];
}

// Rasterizes polylines with Bresenham lines and a square pen of
// lineWidth (1 or 2) pixels. Returns a Uint8Array of WIDTH*HEIGHT/8 bytes.
export function rasterize(polylines, lineWidth = 2, buf = new Uint8Array(BYTES_PER_ROW * HEIGHT)) {
  // A 2 px pen covers the pixel and its right/bottom neighbours; shift by
  // half a pixel so the stroke stays centred on the path.
  const shift = (lineWidth - 1) / 2;

  const plot = (x, y) => {
    for (let dy = 0; dy < lineWidth; dy++) {
      const py = y + dy;
      if (py < 0 || py >= HEIGHT) continue;
      for (let dx = 0; dx < lineWidth; dx++) {
        const px = x + dx;
        if (px < 0 || px >= WIDTH) continue;
        buf[py * BYTES_PER_ROW + (px >> 3)] |= 0x80 >> (px & 7);
      }
    }
  };

  const line = (x0, y0, x1, y1) => {
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      plot(x0, y0);
      if (x0 === x1 && y0 === y1) return;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  };

  for (const pl of polylines) {
    let prev = null;
    for (const [x, y] of pl) {
      const p = [Math.round(x - shift), Math.round(y - shift)];
      if (prev) line(prev[0], prev[1], p[0], p[1]);
      else plot(p[0], p[1]);
      prev = p;
    }
  }
  return buf;
}

// The fish the way a field-guide plate draws one: a bold outer contour,
// fine lines for the scales, fins and shading inside it, and the name
// lettered underneath. fish = { polylines, nameLines, anchors } as
// drawFish() returns it. Returns the panel bitmap.
//
// The contour comes from the drawing itself: the 1 px line art is closed
// (dilated, flood-filled from the panel edge, eroded back) to get the
// fish's silhouette, and every pixel within `outline` px inside the
// silhouette's edge is inked. That picks up the true outside edge of the
// body, fins, tail, jaw and barbels, but not lines that lie inside them.
//
// Options for decorations (holidays.mjs):
//   room      { left, top, right, bottom } extra px to keep free around
//             the fish and name, e.g. for a hat
//   decorate  called with a Decor (below) once the fish is drawn
export function renderFish(fish, { lineWidth = 2, outline = lineWidth + 2, nameWidth = 2, room = {}, decorate } = {}) {
  const box = {
    left: MARGIN + (room.left || 0),
    top: MARGIN + (room.top || 0),
    right: WIDTH - MARGIN - (room.right || 0),
    bottom: HEIGHT - MARGIN - (room.bottom || 0),
  };
  const move = fitTransform(box, fish.polylines.concat(fish.nameLines));
  const moveAll = (pls) => pls.map((line) => line.map(move));
  const lines = moveAll(fish.polylines);
  const name = moveAll(fish.nameLines);
  const buf = rasterize(lines, lineWidth);
  let inside = null;
  if (outline > 0 || decorate) {
    const ink = unpack(rasterize(lines, 1));
    const CLOSE = 3; // gaps up to 2*CLOSE px between strokes count as closed
    const solid = dilate(ink, CLOSE);
    const outside = floodFromEdges(solid);
    // Close: the silhouette is everything not reached from outside, eroded
    // back by CLOSE (that is, grown outwards from `outside` by CLOSE).
    inside = invert(dilate(outside, CLOSE));
  }
  if (outline > 0) {
    // The contour band: inside pixels within `outline - 1` px of outside.
    const nearOutside = dilate(invert(inside), outline - 1);
    for (let i = 0; i < inside.length; i++) {
      if (inside[i] && nearOutside[i]) setPixel(buf, i % WIDTH, i / WIDTH | 0);
    }
  }
  rasterize(name, nameWidth, buf);
  if (decorate) {
    const anchors = fish.anchors && { snout: move(fish.anchors.snout), neck: move(fish.anchors.neck) };
    decorate(new Decor(buf, inside, name, anchors, lineWidth, outline || lineWidth + 2));
  }
  return buf;
}

// What a decorate() callback gets: where the fish is, and pens that never
// draw outside the panel margin (so the firmware's battery icon stays clear).
class Decor {
  constructor(buf, inside, nameLines, anchors, lineWidth, outline) {
    this.buf = buf;
    this.inside = inside;          // fish silhouette, byte per pixel
    this.anchors = anchors;        // { snout, neck } in panel px, or undefined
    this.lineWidth = lineWidth;    // the fish's fine pen
    this.outline = outline;        // the fish's bold pen
    const nameMask = unpack(rasterize(nameLines, 2));
    // Pixels decorations should keep off: the fish and the name, padded.
    this.taken = dilate(inside.map((v, i) => v | nameMask[i]), 8);
    let x0 = WIDTH, x1 = 0, y0 = HEIGHT, y1 = 0;
    for (let i = 0; i < inside.length; i++) {
      if (!inside[i]) continue;
      const x = i % WIDTH, y = i / WIDTH | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    this.fishBox = { left: x0, top: y0, right: x1, bottom: y1 };
  }

  // Topmost silhouette pixel in column x (HEIGHT if none).
  topAt(x) {
    x = Math.round(x);
    for (let y = 0; y < HEIGHT; y++) if (this.inside[y * WIDTH + x]) return y;
    return HEIGHT;
  }

  // Leftmost silhouette pixel in row y (WIDTH if none).
  leftAt(y) {
    y = Math.round(y);
    for (let x = 0; x < WIDTH; x++) if (this.inside[y * WIDTH + x]) return x;
    return WIDTH;
  }

  // Strokes polylines with a square pen of `width` px.
  draw(polylines, width = this.lineWidth) {
    const tmp = rasterize(polylines, width);
    for (let y = MARGIN; y < HEIGHT - MARGIN; y++) {
      for (let b = MARGIN >> 3; b < (WIDTH - MARGIN) >> 3; b++) this.buf[y * BYTES_PER_ROW + b] |= tmp[y * BYTES_PER_ROW + b];
    }
  }

  // Whites out a closed polygon (so a hat covers the lines under it).
  clear(polygon) {
    forEachInPolygon(polygon, (x, y) => {
      if (x >= MARGIN && x < WIDTH - MARGIN && y >= MARGIN && y < HEIGHT - MARGIN) {
        this.buf[y * BYTES_PER_ROW + (x >> 3)] &= ~(0x80 >> (x & 7));
      }
    });
  }

  // Inks a closed polygon solid.
  fill(polygon) {
    forEachInPolygon(polygon, (x, y) => {
      if (x >= MARGIN && x < WIDTH - MARGIN && y >= MARGIN && y < HEIGHT - MARGIN) setPixel(this.buf, x, y);
    });
  }

  // True if the rectangle is inside the margin and clear of the fish, the
  // name and anything claimed so far.
  isFree({ left, top, right, bottom }) {
    if (left < MARGIN || top < MARGIN || right >= WIDTH - MARGIN || bottom >= HEIGHT - MARGIN) return false;
    for (let y = Math.floor(top); y <= bottom; y++) {
      for (let x = Math.floor(left); x <= right; x++) if (this.taken[y * WIDTH + x]) return false;
    }
    return true;
  }

  // Marks a rectangle as used, so later isFree() calls avoid it.
  claim({ left, top, right, bottom }) {
    for (let y = Math.max(0, Math.floor(top)); y <= Math.min(HEIGHT - 1, bottom); y++) {
      for (let x = Math.max(0, Math.floor(left)); x <= Math.min(WIDTH - 1, right); x++) this.taken[y * WIDTH + x] = 1;
    }
  }
}

function setPixel(buf, x, y) {
  buf[y * BYTES_PER_ROW + (x >> 3)] |= 0x80 >> (x & 7);
}

// Calls f(x, y) for each pixel centre inside the polygon (even-odd rule).
function forEachInPolygon(poly, f) {
  let y0 = Infinity, y1 = -Infinity;
  for (const [, y] of poly) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(HEIGHT - 1, Math.ceil(y1)); y++) {
    const cy = y + 0.5;
    const xs = [];
    for (let i = 0; i < poly.length; i++) {
      const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length];
      if ((ay <= cy) !== (by <= cy)) xs.push(ax + (cy - ay) / (by - ay) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.max(0, Math.ceil(xs[k] - 0.5)); x <= Math.min(WIDTH - 1, Math.floor(xs[k + 1] - 0.5)); x++) f(x, y);
    }
  }
}

// Byte-per-pixel helpers for renderFish (1 = set).
function unpack(buf) {
  const px = new Uint8Array(WIDTH * HEIGHT);
  for (let i = 0; i < px.length; i++) px[i] = (buf[(i / WIDTH | 0) * BYTES_PER_ROW + ((i % WIDTH) >> 3)] >> (7 - ((i % WIDTH) & 7))) & 1;
  return px;
}

function invert(px) {
  return px.map((v) => 1 - v);
}

// Grows set pixels by a disc of radius r (two passes per row/column of the
// disc's extent, which is cheap enough at r <= 3).
function dilate(px, r) {
  if (r <= 0) return px.slice();
  const out = new Uint8Array(px.length);
  const offsets = [];
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + r) offsets.push([dx, dy]);
  }
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      if (!px[y * WIDTH + x]) continue;
      for (const [dx, dy] of offsets) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < WIDTH && ny >= 0 && ny < HEIGHT) out[ny * WIDTH + nx] = 1;
      }
    }
  }
  return out;
}

// Pixels reachable from the panel's edge without crossing a set pixel.
function floodFromEdges(walls) {
  const seen = new Uint8Array(walls.length);
  const stack = [];
  const push = (i) => { if (!walls[i] && !seen[i]) { seen[i] = 1; stack.push(i); } };
  for (let x = 0; x < WIDTH; x++) { push(x); push((HEIGHT - 1) * WIDTH + x); }
  for (let y = 0; y < HEIGHT; y++) { push(y * WIDTH); push(y * WIDTH + WIDTH - 1); }
  while (stack.length) {
    const i = stack.pop();
    const x = i % WIDTH;
    if (x > 0) push(i - 1);
    if (x < WIDTH - 1) push(i + 1);
    if (i >= WIDTH) push(i - WIDTH);
    if (i < WIDTH * (HEIGHT - 1)) push(i + WIDTH);
  }
  return seen;
}

// SVG of the panel bitmap, for the archive and gallery: the bitmap itself
// as an embedded 1-bit PNG, so the gallery shows exactly what the frame
// showed. `title` (the fish name) goes in <title>, which the gallery reads
// back.
export function toSVG(buf, title = '') {
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">` +
    (title ? `<title>${esc(title)}</title>` : '') +
    `<image width="${WIDTH}" height="${HEIGHT}" href="data:image/png;base64,${toPNG(buf).toString('base64')}"/>` +
    `</svg>
`
  );
}

// 1-bit grayscale PNG of the bitmap. PNG's 0 is black, so the bits flip.
export function toPNG(buf) {
  const raw = Buffer.alloc((BYTES_PER_ROW + 1) * HEIGHT);
  for (let y = 0; y < HEIGHT; y++) {
    for (let i = 0; i < BYTES_PER_ROW; i++) raw[y * (BYTES_PER_ROW + 1) + 1 + i] = ~buf[y * BYTES_PER_ROW + i];
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(WIDTH, 0);
  ihdr.writeUInt32BE(HEIGHT, 4);
  ihdr[8] = 1; // bit depth; colour type 0 (grayscale), no interlace
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function pngChunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  let c = 0xffffffff;
  for (const b of body) c = CRC_TABLE[(c ^ b) & 255] ^ (c >>> 8);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE((c ^ 0xffffffff) >>> 0, body.length + 4);
  return out;
}

// Binary PBM (P4) uses the same packing as our buffer, so it is just a header.
export function toPBM(buf) {
  return Buffer.concat([Buffer.from(`P4\n${WIDTH} ${HEIGHT}\n`), buf]);
}
