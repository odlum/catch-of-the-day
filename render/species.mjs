// Parameters for fishdraw's fish() that look like real fish.
//
// fishdraw's own generate_params() picks every feature independently, so a
// tuna's forked tail can land on a catfish with a giant eye, spiny sail and
// a wolf's teeth. Here a fish first gets a body plan (loosely modelled on a
// real family), and each plan only draws from features and proportions that
// family actually has. Within a plan everything still varies, so no two
// fish are alike.
//
// `*_type` and `has_*` fields are lists, picked from evenly with choice();
// every other field is [low, mode, high] for fishdraw's triangular rndtri(). Fields left out keep the plan's
// `base` value or fishdraw's default_params().
//
// fishdraw parameter notes (see vendor/fishdraw/fishdraw.js, fish()):
//   body_curve_type   0 symmetric, 1 heavy-headed and tapering
//   body_length/height  in a 500x300 frame; height is half the depth
//   scale_type        0 overlapping scales, 1 shaded scales, 2 crosshatch,
//                     3 faint ribbing (smooth-skinned)
//   pattern_type      0 none, 1 spots, 2 blotches, 3 bars, 4 freckles
//   dorsal_type       0 long and even, 1 tall at the front
//   *_texture_type    0 soft rays, 1 spines with webbing
//   wing_*            pectoral fin; wing_type 1 is long and pointed
//   tail_type         1 round, 3 square, 5 forked, 2 deeply forked
//   finlet_type       0 none, 1 tuna finlets, 2 adipose, 3 second dorsal

const PLANS = {
  // Perch, bass: spiny dorsal, barred flanks, big scales.
  perch: {
    weight: 3,
    body_curve_type: [0],
    body_curve_amount: [0.7, 0.82, 0.92],
    body_length: [300, 340, 380],
    body_height: [75, 90, 105],
    scale_type: [0, 1],
    scale_scale: [0.9, 1, 1.2],
    pattern_type: [0, 3, 3],
    pattern_scale: [0.8, 1, 1.3],
    dorsal_type: [0],
    dorsal_texture_type: [1],
    dorsal_length: [45, 60, 80],
    dorsal_start: [7, 8, 9],
    dorsal_end: [22, 25, 27],
    finlet_type: [0, 3],
    tail_type: [3, 5],
    tail_length: [60, 70, 85],
    eye_size: [10, 11, 13],
    has_teeth: [0, 0, 1],
    mouth_size: [8, 9, 10],
  },
  // Trout, salmon: long, freckled, small scales, adipose fin.
  trout: {
    weight: 3,
    body_curve_type: [0],
    body_curve_amount: [0.6, 0.7, 0.8],
    body_length: [360, 390, 420],
    body_height: [55, 65, 78],
    scale_type: [1],
    scale_scale: [0.8, 0.9, 1],
    pattern_type: [1, 4, 4],
    pattern_scale: [0.9, 1.1, 1.4],
    dorsal_type: [0],
    dorsal_texture_type: [0],
    dorsal_length: [40, 55, 70],
    dorsal_start: [11, 12, 13],
    dorsal_end: [18, 19, 20],
    finlet_type: [2],
    tail_type: [3, 5],
    tail_length: [60, 70, 80],
    eye_size: [9, 10, 11],
    has_teeth: [0, 1],
    teeth_length: [4, 5, 7],
    mouth_size: [9, 10, 11],
  },
  // Tuna, mackerel: torpedo body, sickle fins, finlets, deep fork.
  tuna: {
    weight: 2,
    body_curve_type: [0],
    body_curve_amount: [0.9, 0.95, 0.98],
    body_length: [370, 400, 420],
    body_height: [70, 82, 95],
    scale_type: [2, 3],
    scale_scale: [0.8, 0.9, 1],
    pattern_type: [0, 3],
    pattern_scale: [0.6, 0.8, 1],
    dorsal_type: [1],
    dorsal_texture_type: [1],
    dorsal_length: [50, 70, 90],
    dorsal_start: [8, 9, 11],
    dorsal_end: [15, 16, 17],
    finlet_type: [1],
    wing_type: [1],
    wing_texture_type: [0],
    wing_length: [80, 110, 140],
    tail_type: [2],
    tail_length: [90, 110, 130],
    eye_size: [10, 11, 13],
    has_teeth: [0],
    mouth_size: [7, 8, 9],
  },
  // Carp, minnow: plain, big scales, soft fins, sometimes barbels.
  carp: {
    weight: 3,
    body_curve_type: [0, 1],
    body_curve_amount: [0.7, 0.8, 0.88],
    body_length: [300, 340, 370],
    body_height: [75, 90, 110],
    scale_type: [0, 1],
    scale_scale: [1.1, 1.25, 1.45],
    pattern_type: [0],
    dorsal_type: [0],
    dorsal_texture_type: [0],
    dorsal_length: [40, 55, 70],
    dorsal_start: [9, 10, 11],
    dorsal_end: [19, 21, 24],
    finlet_type: [0],
    tail_type: [5, 5, 3],
    tail_length: [65, 75, 90],
    eye_size: [9, 10, 12],
    has_teeth: [0],
    has_moustache: [0, 1],
    moustache_length: [8, 12, 16],
    mouth_size: [6, 7, 8],
  },
  // Catfish: long, smooth, blotchy, whiskers, adipose fin.
  catfish: {
    weight: 2,
    body_curve_type: [1],
    body_curve_amount: [0.5, 0.6, 0.72],
    body_length: [370, 400, 420],
    body_height: [55, 65, 80],
    scale_type: [3],
    scale_scale: [0.8, 0.85, 0.95],
    pattern_type: [0, 2],
    pattern_scale: [0.8, 1, 1.3],
    dorsal_type: [1],
    dorsal_texture_type: [0],
    dorsal_length: [40, 55, 70],
    dorsal_start: [8, 9, 10],
    dorsal_end: [13, 14, 15],
    finlet_type: [2],
    tail_type: [1, 3],
    tail_length: [55, 65, 75],
    eye_size: [8, 8.5, 9.5],
    has_teeth: [0],
    has_moustache: [1],
    moustache_length: [18, 24, 30],
    has_beard: [0, 1],
    beard_length: [12, 15, 20],
    mouth_size: [8, 9, 10],
    nose_height: [0, 10, 20],
  },
  // Grouper, snapper: heavy head, toothy jaw, spots, long spiny dorsal.
  grouper: {
    weight: 2,
    body_curve_type: [1],
    body_curve_amount: [0.75, 0.82, 0.9],
    body_length: [320, 360, 400],
    body_height: [85, 100, 115],
    scale_type: [0, 1],
    scale_scale: [0.85, 0.95, 1.05],
    pattern_type: [1, 2, 4],
    pattern_scale: [0.8, 1, 1.3],
    dorsal_type: [0],
    dorsal_texture_type: [1],
    dorsal_length: [45, 60, 75],
    dorsal_start: [7, 8, 9],
    dorsal_end: [25, 26, 28],
    finlet_type: [0],
    tail_type: [1, 3],
    tail_length: [60, 70, 80],
    eye_size: [10, 11, 12],
    has_teeth: [1],
    teeth_length: [5, 7, 10],
    jaw_size: [1, 1.15, 1.3],
    mouth_size: [10, 10, 11],
  },
  // Sunfish, butterflyfish: short and deep, tall fins, bars.
  sunfish: {
    weight: 2,
    body_curve_type: [0],
    body_curve_amount: [0.88, 0.93, 0.98],
    body_length: [230, 260, 290],
    body_height: [115, 130, 150],
    scale_type: [0],
    scale_scale: [0.8, 0.9, 1],
    pattern_type: [0, 3, 3],
    pattern_scale: [0.6, 0.8, 1],
    dorsal_type: [0],
    dorsal_texture_type: [0],
    dorsal_length: [40, 55, 75],
    dorsal_start: [7, 8, 9],
    dorsal_end: [25, 27, 28],
    anal_length: [35, 45, 60],
    anal_start: [17, 18, 20],
    finlet_type: [0],
    tail_type: [1, 3],
    tail_length: [55, 65, 75],
    eye_size: [10, 11, 13],
    has_teeth: [0],
    mouth_size: [6, 6, 7],
    nose_height: [-15, -5, 0],
  },
  // Cod, hake: long, freckled, two dorsals, chin barbel.
  cod: {
    weight: 2,
    body_curve_type: [1],
    body_curve_amount: [0.6, 0.7, 0.8],
    body_length: [360, 390, 420],
    body_height: [65, 75, 90],
    scale_type: [1, 2],
    scale_scale: [0.8, 0.9, 1],
    pattern_type: [0, 4],
    pattern_scale: [0.6, 0.8, 1],
    dorsal_type: [0],
    dorsal_texture_type: [0],
    dorsal_length: [35, 45, 60],
    dorsal_start: [8, 9, 10],
    dorsal_end: [15, 16, 18],
    finlet_type: [3],
    tail_type: [3],
    tail_length: [55, 65, 75],
    eye_size: [10, 11, 12],
    has_teeth: [0],
    has_moustache: [0, 1],
    moustache_length: [8, 10, 14],
    mouth_size: [8, 9, 10],
  },
};

// Every plan starts from these; they keep the parts that fishdraw tends to
// exaggerate (giant pectoral fins, shaggy heads, huge jaws) in proportion.
const BASE = {
  dorsal_texture_type: [0],
  wing_type: [0],
  wing_texture_type: [0],
  wing_length: [50, 70, 95],
  wing_width: [8, 10, 13],
  wing_y: [0.55, 0.65, 0.75],
  wing_start: [5, 6, 7],
  wing_end: [5, 6, 7],
  pelvic_type: [0],
  pelvic_length: [35, 50, 65],
  pelvic_start: [8, 9, 10],
  pelvic_end: [12, 13, 14],
  anal_type: [0],
  anal_length: [25, 35, 50],
  anal_start: [18, 20, 22],
  anal_end: [25, 27, 29],
  neck_type: [0, 1],
  nose_height: [-15, 0, 10],
  head_length: [25, 30, 35],
  head_texture_amount: [30, 45, 70],
  has_moustache: [0],
  has_beard: [0],
  has_teeth: [0],
  teeth_length: [5, 7, 9],
  teeth_space: [3.5, 4, 5],
  eye_type: [0, 1],
  jaw_size: [0.85, 1, 1.1],
  jaw_open: [0.6, 0.8, 1],
};

// Fields fishdraw uses as array indices.
const INTEGER = new Set([
  'dorsal_start', 'dorsal_end', 'wing_start', 'wing_end', 'pelvic_start', 'pelvic_end',
  'anal_start', 'anal_end', 'mouth_size', 'head_texture_amount',
]);

// Picks a plan and its parameters with fishdraw's own PRNG, so the result
// depends only on how that PRNG was seeded (the fish's name).
export function speciesParams({ rndtri, choice }, defaults) {
  const names = Object.keys(PLANS);
  const species = choice(names, names.map((n) => PLANS[n].weight));
  const spec = { ...BASE, ...PLANS[species] };
  delete spec.weight;
  const params = { ...defaults };
  // A fixed key order keeps the PRNG sequence stable.
  for (const key of Object.keys(spec).sort()) {
    const v = spec[key];
    const x = isChoice(key) ? choice(v) : v[0] === v[2] ? v[0] : rndtri(v[0], v[1], v[2]);
    params[key] = INTEGER.has(key) ? Math.round(x) : x;
  }
  // The pelvic fin's root has to end after it starts, and in front of the
  // anal fin; the anal fin after the pelvic.
  params.pelvic_end = Math.max(params.pelvic_end, params.pelvic_start + 2);
  params.anal_start = Math.max(params.anal_start, params.pelvic_end + 2);
  params.anal_end = Math.max(params.anal_end, params.anal_start + 4);
  params.dorsal_end = Math.max(params.dorsal_end, params.dorsal_start + 4);
  return { species, params };
}

// Which fields are lists of options rather than [low, mode, high] ranges.
function isChoice(key) {
  return key.endsWith('_type') || key.startsWith('has_');
}
