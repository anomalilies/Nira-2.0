// Made by tools/update-dressup.js from the dress-up website. Change it there, not here
const ART = require("./art.json");

// Each picture is swapped for a number while the rules arrange them, then looked up again to draw
const svgs = [];
const numbers = new Map();
function uri(svg) {
  if (!numbers.has(svg)) numbers.set(svg, svgs.push(svg) - 1);
  return String(numbers.get(svg));
}

const TABS = [
  { id: 'backHair',    name: 'back hair',   crop: [75, 75, 134] },
  { id: 'face',        name: 'head',        crop: [75, 66, 115] },
  { id: 'body',        name: 'body',        crop: [75, 129, 56] },
  { id: 'arms',        name: 'arms',        crop: [75, 123, 62] },
  { id: 'eyes',        name: 'eyes',        crop: [75, 80, 75] },
  { id: 'eyebrows',    name: 'eyebrows',    crop: [75, 68, 75] },
  { id: 'mouth',       name: 'mouth',       crop: [75, 93, 30] },
  { id: 'blush',       name: 'blush',       crop: [75, 86, 60] },
  { id: 'fringe',      name: 'fringe',      crop: [75, 60, 110] },
  { id: 'pigtails',    name: 'pigtails',    crop: [75, 60, 140] },
  { id: 'sideHair',    name: 'side hair',   crop: [75, 85, 110] },
  { id: 'tops',        name: 'tops',        crop: [75, 114, 36] },
  { id: 'dresses',     name: 'dresses',     crop: [75, 121, 48] },
  { id: 'bottoms',     name: 'bottoms',     crop: [75, 132, 48] },
  { id: 'socks',       name: 'socks',       crop: [75, 137, 48] },
  { id: 'shoes',       name: 'shoes',       crop: [75, 156, 40] },
  { id: 'accessories', name: 'accessories' }, // each item has its own crop, below
];

/* Drawing order, back to front. */
const LAYERS = ['pigtails', 'backHair', 'body', 'socks', 'shoes', 'tops', 'bottoms', 'dresses',
  'face', 'blush', 'eyes', 'mouth', 'sideHair', 'fringe', 'eyebrows', 'arms'];

/* Accessories: any number can be worn at once. In the same order as ART.accessories.
   behind: the layer (from LAYERS) it sits just behind. Leave it out to draw on top of everything.
   'pigtails' is the first layer, so that means right at the back. */
const ACCESSORIES = [
  // how many tiles, name, crop, behind
  [2, 'wheelchair', [75, 136, 70], 'body'],
  [1, 'glasses', [75, 78, 85], 'arms'],
  [3, 'headband', [75, 47, 96]],
  [3, 'frill headband', [75, 41, 96]],
  [3, 'left bow', [50, 44, 50]],
  [3, 'right bow', [100, 44, 50]],
  [3, 'left side bow', [33, 75, 34]],
  [3, 'right side bow', [117, 75, 34]],
  [3, 'left hair clips', [52, 57, 40]],
  [3, 'right hair clips', [98, 57, 40]],
  [3, 'left flower', [37, 79, 70]],
  [3, 'right flower', [113, 79, 70]],
  [3, 'hat', [78, 47, 102], 'arms'],
  [3, 'hat', [68, 47, 108], 'arms'],
  [3, 'headphones', [75, 68, 104], 'arms'],
  [3, 'left earring', [42, 102, 22], 'sideHair'],
  [3, 'right earring', [108, 102, 22], 'sideHair'],
  [3, 'left earring', [42, 102, 22], 'sideHair'],
  [3, 'right earring', [108, 102, 22], 'sideHair'],
  [3, 'left earring', [42, 102, 22], 'sideHair'],
  [3, 'right earring', [108, 102, 22], 'sideHair'],
  [3, 'necklace', [76, 111, 22], 'face'],
  [3, 'left hearing aid', [35, 91, 22], 'sideHair'],
  [3, 'right hearing aid', [115, 91, 22], 'sideHair'],
  [6, 'eyepatch', [75, 81, 95], 'sideHair'],
].flatMap(([count, name, crop, behind]) => Array.from({ length: count }, () => ({ name, behind, crop })));

/* ---------- Rules: how the choices in each list are arranged ---------- */

const DEFAULT = { face: 0, eyes: 0, eyebrows: 0, mouth: 0, body: 0, arms: 0, shoes: 0 };
const DEFAULT_TAB = 'backHair';
const REQUIRED = ['face', 'eyes', 'eyebrows', 'mouth'];       // can be swapped, not removed
const HAIR = ['backHair', 'fringe', 'sideHair', 'pigtails'];  // hidden under a hijab

// Hair lists are three equal blocks: white, dithered, black.
// Faces: 0 plain, 1-2 hijabs, 3 dithered skin, 4-5 hijabs with dithered skin.
const HIJAB_FACES = [1, 2, 4, 5];
const darkSkin = face => face >= 3 ? 1 : 0;
// Body: female, male, female dithered, male dithered.   sex: 0 = female, 1 = male
// Arms: bare (4 white hands, 4 dithered), then long sleeved (the same again),
// then long sleeved with dithered sleeves (the same again). 24 and up are the baggy
// sleeves: white (white hands, dithered hands), then dithered sleeves.
// Pose: 0 both down, 1 left up, 2 right up, 3 both up.
// 40 and up are the heart hands: bare (white, dithered), long sleeved (white hands,
// dithered hands), then the same with dithered sleeves. Baggy sleeves use the same art, so
// 46-49 are copies of 42-45.
const armIndex = (long, dark, pose) => 8 * long + 4 * dark + pose;
const HEART = 40;
const longSleeved = a => a >= 8 && a !== HEART && a !== HEART + 1;
// Tops: blocks of 18 (F1-9, M1-9): sleeveless, sleeveless dithered, sleeved, sleeved dithered.
const TOPS = 9;                 // tops per body in each block
const SLEEVED = 4 * TOPS;       // where the sleeved blocks start
// Dresses: blocks of 6 (F1-3, M1-3) in the same block order.
const topSex = i => Math.floor(i / TOPS) % 2;
// After them, two more dresses, each as F, M, then both dithered: the frill sleeve one
// (24-27, its sleeves stay white) and the sleeveless layered one (28-31).
const pairedDress = i => i >= 24;
const frillDress = i => i >= 24 && i < 28;
const sleevedDress = i => i >= 12 && i < 28;
const dressSex = i => pairedDress(i) ? i % 2 : i % 6 < 3 ? 0 : 1;
const shortSleeves = w => w.tops >= SLEEVED || sleevedDress(w.dresses);
const dottedSleeves = w => w.tops >= SLEEVED + 2 * TOPS || (w.dresses >= 12 && !pairedDress(w.dresses) && w.dresses % 12 >= 6);

/* ---------- State ---------- */

const hijab = () => HIJAB_FACES.includes(worn.face);
const isEarWear = i => /earring|hearing aid/.test(ACCESSORIES[i].name);
const hijabBlocks = i => isEarWear(i) || /headband|hat/.test(ACCESSORIES[i].name);
// Glasses and eyepatches don't go together: whichever is on greys out the other.
const CLASHES = { glasses: 'eyepatch', eyepatch: 'glasses' };
const clashes = i => !!worn.accessories?.some(n => ACCESSORIES[n].name === CLASHES[ACCESSORIES[i].name]);
const sex = () => worn.body === undefined ? null : worn.body % 2;
let worn = { ...DEFAULT }, tab = DEFAULT_TAB, drag = null;

// Male and female clothes only show for the matching body.
const fits = (id, i) => sex() === null ||
  (id === 'tops' ? topSex(i) === sex() : id === 'dresses' ? dressSex(i) === sex() : true);

/* ---------- Drawing ---------- */

const PICS = Object.fromEntries(Object.entries(ART).map(([id, list]) => [id, list.map(uri)]));
const img = src => `<img alt="" src="${src}">`;
const line = d => img(uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 180" width="1200" height="1440">` +
  `<path fill="none" stroke="#000" stroke-width="1" stroke-linecap="round" d="${d}"/></svg>`));
// Fringe fills cover the inner half of the head outline, so it is drawn again on top.
const HEADLINE = line('M32.12,68.47A42.69,39.2 0 0 1 117.5,68.47');

// Short sleeves keep their edge over bare arms. Long sleeved arms (8 and up) blend into them.
function sleeveEdge() {
  const a = worn.arms;
  if (!(a < 8) || !shortSleeves(worn) || frillDress(worn.dresses)) return '';
  const pose = a % 4;
  const d = (pose === 0 || pose === 2 ? 'M63.5,114.98L59.1,112.41' : '') +
            (pose === 0 || pose === 1 ? 'M86.47,114.98L90.87,112.41' : '');
  return d ? line(d) : '';
}

// Back hair and fringe together, either one white or dithered: no line across the top of the head.
// With only one of them (or neither) the line stays.
const notBlack = id => worn[id] !== undefined && worn[id] < ART[id].length * 2 / 3;
const noHeadLine = () => worn.backHair !== undefined && worn.fringe !== undefined && (notBlack('backHair') || notBlack('fringe'));
// The same faces with their outline only from the temples down.
const OPEN_FACE = Object.fromEntries([0, 3].map(i => [i, uri(ART.face[i].replace(/<path class="cls-1" d="([^"]+)"\/>/,
  '<clipPath id="low"><rect y="68.47" width="150" height="112"/></clipPath>' +
  // the skin's dots stop just short of the top edge, so they don't peek out past a white fringe
  '<clipPath id="skin"><rect y="68.47" width="150" height="112"/><ellipse cx="74.81" cy="68.47" rx="42" ry="38.5"/></clipPath>' +
  '<path class="cls-1" style="stroke:none" clip-path="url(#skin)" d="$1"/>' +
  '<path class="cls-1" style="fill:none" clip-path="url(#low)" d="$1"/>'))]));

// The loose socks (every colour) go over the shoes; other socks go under.
const overShoes = i => i % 4 === 1;
// the knee shorts (white and dithered) can be worn under a dress
const underDress = i => i % 9 === 6;

// The worn accessories that sit at one point in the stack, in list order.
// Hats sit higher over back hair so they cover its arc. HAT_LIFT is in art units (of 180).
const HAT_LIFT = 6;
const lifted = a => a.name === 'hat' && worn.backHair !== undefined
  ? ` style="transform:translateY(-${HAT_LIFT / 1.8}%)"` : '';
const accessoriesAt = layer => ACCESSORIES.map((a, i) => a.behind === layer && worn.accessories?.includes(i)
  ? `<img alt="" src="${accessoryPicture(a, i)}"${lifted(a)}>` : '').join('');

// Black bows and headbands have white lines so they show up on black hair. Anywhere else
// they are plain black. Black hair here means the piece right under the accessory.
const WHITE_LINES = 'fill="#000" stroke="#fff"';
const PLAIN_BLACK = ART.accessories.map(s => s.includes(WHITE_LINES) ? uri(s.replaceAll(WHITE_LINES, 'fill="#000" stroke="#000"')) : null);
function onBlackHair(a) {
  const side = /side|earring|hearing/.test(a.name);
  const id = [side && 'sideHair', 'fringe', 'backHair'].find(id => id && worn[id] !== undefined);
  return id ? worn[id] >= ART[id].length * 2 / 3 : worn.face === 5; // 5 is the black hijab
}
// The dithered hair clips (the ones with black stars and hearts) get white lines all over on black hair.
const ON_BLACK = ART.accessories.map((s, i) =>
  ACCESSORIES[i].name.endsWith('hair clips') && s.includes('url(#d)') && s.includes('fill="#000"')
    ? uri(s.replaceAll('stroke="#000"', 'stroke="#fff"')) : null);
// Over a hijab the eyepatch has shorter straps: left white, dithered, black, then right.
const HIJAB_PATCHES = [
"<svg width=\"1200\" height=\"1440\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 150 180\"><path d=\"M40.44,72.89v19.52c0,.48.1.94.27,1.36h.01c.34.83.99,1.49,1.8,1.85.44.21.94.32,1.45.32h23.63c1.95,0,3.53-1.58,3.53-3.53v-19.52c0-1.95-1.58-3.53-3.53-3.53h-23.63c-.92,0-1.77.36-2.4.93-.63.59-1.05,1.41-1.11,2.32C40.44,72.7,40.44,72.8,40.44,72.89Z\" fill=\"#fff\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><line x1=\"71.13\" y1=\"72.9\" x2=\"107.24\" y2=\"72.9\" fill=\"#fff\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><line x1=\"71.13\" y1=\"92.42\" x2=\"104.57\" y2=\"92.42\" fill=\"#fff\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><\/svg>",
"<svg width=\"1200\" height=\"1440\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 150 180\"><defs><pattern id=\"d\" width=\"1.3\" height=\"1.3\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><rect width=\"1.3\" height=\"1.3\" fill=\"#fff\"/><circle cx=\"0.65\" cy=\"0.65\" r=\"0.33\"/><\/pattern><\/defs><path d=\"M40.44,72.89v19.52c0,.48.1.94.27,1.36h.01c.34.83.99,1.49,1.8,1.85.44.21.94.32,1.45.32h23.63c1.95,0,3.53-1.58,3.53-3.53v-19.52c0-1.95-1.58-3.53-3.53-3.53h-23.63c-.92,0-1.77.36-2.4.93-.63.59-1.05,1.41-1.11,2.32C40.44,72.7,40.44,72.8,40.44,72.89Z\" fill=\"url(#d)\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><line x1=\"71.13\" y1=\"72.9\" x2=\"107.24\" y2=\"72.9\" fill=\"url(#d)\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><line x1=\"71.13\" y1=\"92.42\" x2=\"104.57\" y2=\"92.42\" fill=\"url(#d)\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><\/svg>",
"<svg width=\"1200\" height=\"1440\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 150 180\"><path d=\"M40.44,72.89v19.52c0,.48.1.94.27,1.36h.01c.34.83.99,1.49,1.8,1.85.44.21.94.32,1.45.32h23.63c1.95,0,3.53-1.58,3.53-3.53v-19.52c0-1.95-1.58-3.53-3.53-3.53h-23.63c-.92,0-1.77.36-2.4.93-.63.59-1.05,1.41-1.11,2.32C40.44,72.7,40.44,72.8,40.44,72.89Z\" fill=\"#000\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><line x1=\"71.13\" y1=\"72.9\" x2=\"107.24\" y2=\"72.9\" fill=\"#000\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><line x1=\"71.13\" y1=\"92.42\" x2=\"104.57\" y2=\"92.42\" fill=\"#000\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><\/svg>",
"<svg width=\"1200\" height=\"1440\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 150 180\"><path d=\"M109.18,72.89v19.52c0,.48-.1.94-.27,1.36h0c-.35.83-1,1.49-1.81,1.85-.44.21-.94.32-1.45.32h-23.63c-1.95,0-3.53-1.58-3.53-3.53v-19.52c0-1.95,1.58-3.53,3.53-3.53h23.63c.92,0,1.77.36,2.4.93.63.59,1.05,1.41,1.11,2.32C109.18,72.7,109.18,72.8,109.18,72.89Z\" fill=\"#fff\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><line x1=\"78.5\" y1=\"72.9\" x2=\"42.39\" y2=\"72.9\" fill=\"#fff\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><line x1=\"78.5\" y1=\"92.42\" x2=\"45.06\" y2=\"92.42\" fill=\"#fff\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><\/svg>",
"<svg width=\"1200\" height=\"1440\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 150 180\"><defs><pattern id=\"d\" width=\"1.3\" height=\"1.3\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><rect width=\"1.3\" height=\"1.3\" fill=\"#fff\"/><circle cx=\"0.65\" cy=\"0.65\" r=\"0.33\"/><\/pattern><\/defs><path d=\"M109.18,72.89v19.52c0,.48-.1.94-.27,1.36h0c-.35.83-1,1.49-1.81,1.85-.44.21-.94.32-1.45.32h-23.63c-1.95,0-3.53-1.58-3.53-3.53v-19.52c0-1.95,1.58-3.53,3.53-3.53h23.63c.92,0,1.77.36,2.4.93.63.59,1.05,1.41,1.11,2.32C109.18,72.7,109.18,72.8,109.18,72.89Z\" fill=\"url(#d)\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><line x1=\"78.5\" y1=\"72.9\" x2=\"42.39\" y2=\"72.9\" fill=\"url(#d)\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><line x1=\"78.5\" y1=\"92.42\" x2=\"45.06\" y2=\"92.42\" fill=\"url(#d)\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><\/svg>",
"<svg width=\"1200\" height=\"1440\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 150 180\"><path d=\"M109.18,72.89v19.52c0,.48-.1.94-.27,1.36h0c-.35.83-1,1.49-1.81,1.85-.44.21-.94.32-1.45.32h-23.63c-1.95,0-3.53-1.58-3.53-3.53v-19.52c0-1.95,1.58-3.53,3.53-3.53h23.63c.92,0,1.77.36,2.4.93.63.59,1.05,1.41,1.11,2.32C109.18,72.7,109.18,72.8,109.18,72.89Z\" fill=\"#000\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><line x1=\"78.5\" y1=\"72.9\" x2=\"42.39\" y2=\"72.9\" fill=\"#000\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><line x1=\"78.5\" y1=\"92.42\" x2=\"45.06\" y2=\"92.42\" fill=\"#000\" stroke=\"#000\" stroke-width=\"1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><\/svg>",
].map(uri);
const firstPatch = ACCESSORIES.findIndex(a => a.name === 'eyepatch');

const accessoryPicture = (a, i) => a.name === 'eyepatch' && hijab() ? HIJAB_PATCHES[i - firstPatch] : PLAIN_BLACK[i] && (!onBlackHair(a) || (isEarWear(i) && darkSkin(worn.face))) ? PLAIN_BLACK[i]
  : ON_BLACK[i] && onBlackHair(a) ? ON_BLACK[i] : PICS.accessories[i];

// Width: everything below the neck stretches about the centre; the head doesn't.
let bodyWidth = 1;
const BODY_LAYERS = ['body', 'socks', 'shoes', 'tops', 'bottoms', 'dresses', 'arms'];
const stretch = html => html.replaceAll('<img ', `<img style="transform:scaleX(${bodyWidth})" `);

function character() {
  return LAYERS.map(id => {
    // the necklace (behind the face) follows the body; the wheelchair keeps its size
    const extras = id === 'face' ? stretch(accessoriesAt(id)) : accessoriesAt(id);
    const own = layerPicture(id) + (id === 'shoes' && overShoes(worn.socks) ? img(PICS.socks[worn.socks]) : '');
    return extras + (BODY_LAYERS.includes(id) ? stretch(own) : own);
  }).join('') + stretch(sleeveEdge()) + accessoriesAt(undefined);
}

// The body art, showing only what is inside the path d.
const bodyPatch = (n, d) => img(uri(ART.body[n]
  .replace(/<svg[^>]*>/, open => `${open}<clipPath id="s"><path d="${d}"/></clipPath><g clip-path="url(#s)">`)
  .replace('</svg>', '</g></svg>')));
const SHOULDERS = 'M57,105H67.5L65.3,110L65,112L65.3,116H58Z M93,105H82.5L84.7,110L85,112L84.7,116H92Z';
// Long sleeves under a top or dress: the shoulders and neckline panel are shirt, not skin.
// For dithered bodies, this lays those patches of the matching white body on top.
const SHIRT = [0, 1].map(n => bodyPatch(n, SHOULDERS + ' M68,105H82V113H68Z'));
// Dithered sleeves carry on over the shoulders: the dithered body (2, 3), clipped to them.
const DOTTED_SHOULDERS = [2, 3].map(n => bodyPatch(n, SHOULDERS));
const dottedArms = w => (w.arms >= 16 && w.arms < 24) || (w.arms >= 32 && w.arms < HEART) || (w.arms >= HEART + 4 && w.arms < HEART + 6) || w.arms >= HEART + 8;
const showShirt = w => !dottedArms(w) && w.body >= 2 && longSleeved(w.arms) && (w.tops !== undefined || w.dresses !== undefined);

// The coily fringe curls up at the sides and leaves the open tops of the pointed side hair
// showing, and a gap above the others. These carry side hair on up behind the fringe, one per shade.
const PATTERN = ART.sideHair[4].match(/<pattern.*?<\/pattern>/)[0];
// Two outlines: straight and wavy side hair end flat, pointed side hair ends on a slant.
// The right side is mirrored number by number, so the dots still line up with the hair's.
const mirrorPath = d => d.replace(/([\d.]+),/g, (_, x) => (149.63 - x).toFixed(2) + ',');
const sidePatch = (d, edge) => ['#fff', 'url(#d)', '#000'].map(fill => img(uri(
  '<svg width="1200" height="1440" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 180">' + PATTERN +
  [s => s, mirrorPath].map(side => `<path fill="${fill}" d="${side(d)}"/>` +
    (edge ? `<path fill="none" stroke="#000" stroke-width="1" stroke-linecap="round" d="${side(edge)}"/>` : '')).join('') +
  '</svg>')));
const FLAT_TOPS = sidePatch('M30,61.5L30,57L39.4,57L39.4,61.5Z');
const SLANT_TOPS = sidePatch('M29.12,68.6L30.4,60L36,56.5L41.75,61L41.6,61.5Z', 'M29.12,68.47Q29.3,64 30.4,60');
const sideTop = () => worn.fringe % 15 !== 14 || worn.sideHair === undefined ? ''
  : (worn.sideHair % 3 === 1 ? SLANT_TOPS : FLAT_TOPS)[Math.floor(worn.sideHair / 3)];

// Long sleeved and baggy arms turn dithered to match a dithered sleeve. Returns that picture, if any.
function dottedArt(a) {
  if (a >= 8 && a < 16) return PICS.dottedSleeves[a - 8];
  if (a >= 24 && a < 32) return PICS.arms[a + 8];
  if ((a >= HEART + 2 && a < HEART + 4) || (a >= HEART + 6 && a < HEART + 8)) return PICS.arms[a + 2];
}

function layerPicture(id) {
  const i = worn[id];
  if (i === undefined || (id === 'socks' && overShoes(i))) return '';
  const sleeves = id === 'arms' && dottedSleeves(worn) && dottedArt(i);
  if (sleeves) return img(sleeves);
  if (id === 'face' && i in OPEN_FACE && noHeadLine()) return img(OPEN_FACE[i]);
  // under a fringe with white curl lines, so the head outline doesn't cut across them
  const head = id === 'fringe' && !noHeadLine() ? HEADLINE : '';
  const under = head && ART.fringe[i].includes('stroke="#fff"');
  return (id === 'sideHair' ? sideTop() : '') + (under ? head : '') + img(PICS[id][i]) + (under ? '' : head) +
    (id === 'body' && showShirt(worn) ? SHIRT[i - 2] : '') +
    (id === 'body' && dottedArms(worn) ? DOTTED_SHOULDERS[i % 2] : '');
}

function thumb(i) {
  const [x, y, w] = (tab === 'accessories' ? ACCESSORIES[i] : TABS.find(t => t.id === tab)).crop, k = 15000 / w;
  return `<span class="thumb"><img alt="" src="${PICS[tab][i]}" style="width:${k}%;height:${k * 1.2}%;left:${50 - x * 100 / w}%;top:${50 - y * 100 / w}%"></span>`;
}

const isWorn = i => tab === 'accessories' ? !!worn.accessories?.includes(i) : worn[tab] === i;

// The L and R on left and right accessories.
const LR = {
  l: { w: 10, h: 14, u: 'data:image/svg+xml,%3Csvg%20width%3D%2210%22%20height%3D%2214%22%20viewBox%3D%220%200%2010%2014%22%20fill%3D%22none%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%0A%3Cpath%20d%3D%22M1.88796%2013.28C0.847962%2013.28%20-3.80278e-05%2012.432%20-3.80278e-05%2011.392V1.79198C-3.80278e-05%200.79998%200.799962%20-2.00272e-05%201.79196%20-2.00272e-05C2.76796%20-2.00272e-05%203.56796%200.79998%203.56796%201.79198V9.79198C3.56796%209.83998%203.61596%209.88798%203.66396%209.88798H7.85596C8.78396%209.88798%209.55196%2010.656%209.55196%2011.584C9.55196%2012.512%208.78396%2013.28%207.85596%2013.28H1.88796Z%22%20fill%3D%22%23FF7DBC%22/%3E%0A%3C/svg%3E' },
  r: { w: 11, h: 14, u: 'data:image/svg+xml,%3Csvg%20width%3D%2211%22%20height%3D%2214%22%20viewBox%3D%220%200%2011%2014%22%20fill%3D%22none%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%0A%3Cpath%20d%3D%22M1.75996%2013.28C0.783962%2013.28%20-3.80278e-05%2012.496%20-3.80278e-05%2011.52V1.88798C-3.80278e-05%200.84798%200.847962%20-2.00272e-05%201.88796%20-2.00272e-05H4.75196C8.33596%20-2.00272e-05%2010.352%201.48798%2010.352%204.81598C10.352%206.43198%209.93596%207.59998%208.67196%208.60798C8.62396%208.63998%208.60796%208.70398%208.63996%208.75198L9.66396%2010.736C10.096%2011.568%209.77596%2012.608%208.92796%2013.04C8.09596%2013.456%207.07196%2013.152%206.63996%2012.304L5.34396%209.69598C5.31196%209.64798%205.26396%209.61598%205.19996%209.61598C5.07196%209.63198%204.94396%209.63198%204.75196%209.63198H3.61596C3.56796%209.63198%203.51996%209.67998%203.51996%209.72798V11.52C3.51996%2012.496%202.73596%2013.28%201.75996%2013.28ZM4.70396%206.60798C5.99996%206.60798%206.71996%206.11198%206.71996%204.81598C6.71996%203.51998%205.99996%203.02398%204.70396%203.02398H3.61596C3.56796%203.02398%203.51996%203.07198%203.51996%203.11998V6.51198C3.51996%206.55998%203.56796%206.60798%203.61596%206.60798H4.70396Z%22%20fill%3D%22%23FF7DBC%22/%3E%0A%3C/svg%3E' },
};
const lettering = l => `<span class="label" style="--w:${l.w}px;--h:${l.h}px;--m:url(${l.u})"></span>`;

// The arm tiles are grouped by sleeve, each group ending with its heart hands: bare,
// long sleeved, dithered sleeves, baggy, dithered baggy.
const run = (from, n) => Array.from({ length: n }, (_, k) => from + k);
const ARM_GROUPS = [[0, HEART], [8, HEART + 2], [16, HEART + 4], [24, HEART + 6], [32, HEART + 8]]
  .map(([first, heart]) => [...run(first, 8), ...(heart === undefined ? [] : run(heart, 2))]);
const tileOrder = () => tab === 'arms' ? ARM_GROUPS.flat() : run(0, PICS[tab].length);

function draw() {
  if (hijab()) {
    HAIR.forEach(id => delete worn[id]);
    if (worn.accessories) worn.accessories = worn.accessories.filter(i => !hijabBlocks(i));
  }
  // a body change swaps worn clothes to the matching male or female version
  if (worn.tops !== undefined && !fits('tops', worn.tops)) worn.tops += topSex(worn.tops) ? -TOPS : TOPS;
  if (worn.dresses !== undefined && !fits('dresses', worn.dresses)) worn.dresses += pairedDress(worn.dresses) ? (dressSex(worn.dresses) ? -1 : 1) : dressSex(worn.dresses) ? -3 : 3;

}

// A face sets the body and arm skin to match, keeping their shape and pose.
function matchSkin(face) {
  const d = darkSkin(face);
  if (worn.body !== undefined) worn.body = worn.body % 2 + 2 * d;
  if (worn.arms >= HEART) worn.arms += d - worn.arms % 2;
  else if (worn.arms !== undefined) worn.arms = armIndex(Math.floor(worn.arms / 8), d, worn.arms % 4);
}

function putOn(i) {
  if (tab === 'accessories') { // adds to whatever is already on
    if (clashes(i)) return;
    // only one of each kind at a time, so picking another colour swaps it
    const others = (worn.accessories || []).filter(n => ACCESSORIES[n].name !== ACCESSORIES[i].name);
    worn.accessories = [...others, i];
    return;
  }
  worn[tab] = i;
  if (tab === 'face') matchSkin(i);
  // picking a short-sleeved top or dress swaps long sleeves for bare arms: same pose, face's skin colour
  if (((tab === 'tops' && i >= SLEEVED) || (tab === 'dresses' && sleevedDress(i))) && longSleeved(worn.arms))
    worn.arms = worn.arms >= HEART ? HEART + darkSkin(worn.face) : armIndex(0, darkSkin(worn.face), worn.arms % 4);
  // a dress replaces the top and bottom, and the other way round
  if (tab === 'dresses') { delete worn.tops; if (!underDress(worn.bottoms)) delete worn.bottoms; }
  if (tab === 'tops' || (tab === 'bottoms' && !underDress(worn.bottoms))) delete worn.dresses;
}

const rand = n => Math.random() * n | 0;  // 0 to n-1
const chance = p => Math.random() < p;

// Glasses 1 roll in 4. One colour for all the accessories in a roll. Headphones don't share with anything on the head,
// and hijabs get no hats, headbands, side bows, earrings or hearing aids. A hat takes the place of
// anything else on top of the head.
function randomAccessories(covered) {
  const tint = rand(3);
  const pick = (name, style = 0) =>
    ACCESSORIES.map((a, i) => i).filter(i => ACCESSORIES[i].name === name)[name === 'glasses' ? 0 : style * 3 + tint];
  const leftRight = (kind, style) => {
    const side = rand(3); // left, right or both
    return ['left', 'right'].filter((_, i) => side === 2 || side === i).map(s => pick(`${s} ${kind}`, style));
  };

  const out = [];
  if (chance(0.1)) out.push(ACCESSORIES.findIndex(a => a.name === 'wheelchair') + rand(2));
  if (chance(0.25)) out.push(pick('glasses'));
  const headphones = chance(0.1);
  if (headphones) out.push(pick('headphones'));
  else if (!covered && chance(0.15)) out.push(pick('hat', rand(2)));
  else {
    if (!covered && chance(0.25)) out.push(pick(chance(0.5) ? 'headband' : 'frill headband'));
    if (chance(0.3)) out.push(...leftRight(covered || chance(0.6) ? 'bow' : 'side bow'));
    else if (chance(0.25)) out.push(...leftRight('hair clips'));
    else if (chance(0.2)) out.push(...leftRight('flower'));
  }
  if (!covered && !headphones && chance(0.35)) out.push(...leftRight('earring', rand(3)));
  if (!covered && !headphones && chance(0.1)) out.push(...leftRight('hearing aid'));
  if (chance(0.15)) out.push(pick('necklace'));
  if (chance(0.1) && !out.some(i => ACCESSORIES[i].name === 'glasses')) out.push(pick('eyepatch', rand(2)));
  return out.filter(i => i !== undefined);
}

// Matching skin and hair shade, bare arms. Hijabs 1 roll in 10, dresses about 1 in 3.
function randomise() {
  const maybe = (p, value) => chance(p) ? value() : undefined;
  const any = id => rand(ART[id].length);

  const face = chance(0.1) ? HIJAB_FACES[rand(4)] : [0, 3][rand(2)];
  const dark = darkSkin(face), shade = rand(3), s = rand(2);
  const hair = id => { const block = ART[id].length / 3; return shade * block + rand(block); };
  const dress = maybe(0.35, () => chance(1 / 4) ? 24 + 4 * rand(2) + 2 * rand(2) + s : 6 * rand(4) + 3 * s + rand(3));

  const accessories = randomAccessories(HIJAB_FACES.includes(face));

  const next = {
    face, body: s + 2 * dark, arms: maybe(0.2, () => HEART + dark) ?? armIndex(0, dark, rand(4)),
    backHair: hair('backHair'), fringe: hair('fringe'),
    sideHair: maybe(0.35, () => hair('sideHair')), pigtails: maybe(0.35, () => hair('pigtails')),
    eyes: any('eyes'), eyebrows: any('eyebrows'), mouth: any('mouth'),
    blush: maybe(0.5, () => any('blush')),
    dresses: dress,
    tops: dress === undefined ? SLEEVED * rand(2) + 2 * TOPS * rand(2) + TOPS * s + rand(TOPS) : undefined,
    bottoms: dress === undefined ? any('bottoms') : undefined,
    socks: maybe(0.5, () => any('socks')),
    shoes: any('shoes'), accessories,
  };
  // the last shoes (black strap): any socks are plain black (8-10) or black and white stripes (3)
  if (next.shoes === 8 && next.socks !== undefined) next.socks = [3, 8, 9, 10][rand(4)];
  // no eyepatch with fringes 10 and 11 (any shade), which already cover an eye; a hijab has no fringe
  if (!HIJAB_FACES.includes(face) && [9, 10].includes(next.fringe % (ART.fringe.length / 3)))
    next.accessories = accessories.filter(i => ACCESSORIES[i].name !== 'eyepatch');
  worn = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined));
  draw();
}


const DIGIT_PATH = 'M4.78401 13.68C3.80801 13.68 3.00801 12.88 3.00801 11.904V4.816C3.00801 4.768 2.96001 4.736 2.91201 4.752L1.44001 5.232C1.12001 5.344 0.51201 5.28 0.22401 4.72C9.77516e-06 4.272 0.11201 3.728 0.48001 3.392L3.32801 0.944004C3.90401 0.432004 4.54401 0.288004 5.37601 0.368004C6.04801 0.464005 6.57601 1.04 6.57601 1.776V11.904C6.57601 12.88 5.77601 13.68 4.78401 13.68ZM10.186 13.68C9.70601 13.68 9.27401 13.36 9.13001 12.88C8.98601 12.416 9.11401 11.888 9.43401 11.52L12.314 8.32C14.026 6.4 14.554 5.53601 14.554 4.608C14.554 3.888 14.026 3.52 13.306 3.52H13.29C12.65 3.52 12.234 3.792 11.914 4.448C11.354 5.504 10.298 5.584 9.81801 5.424C8.89001 5.136 8.42601 4.224 8.73001 3.456C9.41801 1.632 11.05 0.144004 13.53 0.144004C16.042 0.144004 18.154 1.6 18.154 4.24C18.154 6.592 16.666 8.24 14.65 10.096L14.49 10.256C14.458 10.272 14.474 10.32 14.506 10.32H16.81C17.738 10.32 18.49 11.072 18.49 12C18.49 12.928 17.738 13.68 16.81 13.68H10.186ZM24.62 13.936C22.732 13.936 20.924 13.136 20.012 11.136C19.66 10.32 20.156 9.408 20.94 9.168C21.66 8.96 22.54 9.28 23.164 10.048C23.532 10.48 23.964 10.64 24.556 10.64C25.212 10.64 26.092 10.4 26.092 9.42401C26.092 8.576 25.356 8.256 24.476 8.256H24.3C23.532 8.256 22.908 7.632 22.908 6.88C22.908 6.11201 23.532 5.488 24.3 5.488H24.508C25.18 5.488 25.836 5.136 25.836 4.464C25.836 3.76 25.244 3.376 24.508 3.376C23.916 3.376 23.5 3.68 23.212 4.048C22.716 4.688 21.868 5.248 21.084 5.024C20.204 4.784 19.628 3.872 19.996 3.056C20.94 1.008 22.732 0.144004 24.668 0.144004C27.18 0.144004 29.404 1.536 29.404 3.888C29.404 5.184 28.604 6.11201 27.66 6.688C27.628 6.704 27.628 6.752 27.66 6.768C28.796 7.264 29.724 8.256 29.724 9.87201C29.724 12.64 27.276 13.936 24.62 13.936ZM34.9416 8.528H36.8456C36.8936 8.528 36.9416 8.48001 36.9416 8.432V5.696C36.9416 5.664 36.9096 5.648 36.8936 5.68L34.8936 8.448C34.8776 8.48001 34.8936 8.528 34.9416 8.528ZM38.6376 13.68C37.7096 13.68 36.9416 12.912 36.9416 11.984V11.552C36.9416 11.504 36.8936 11.456 36.8456 11.456H31.9016C30.9096 11.456 30.5256 10.192 31.1336 9.408L37.1656 1.136C37.6936 0.400004 38.5896 0.240005 39.1016 0.320004C39.8056 0.416004 40.3336 1.024 40.3336 1.744V8.432C40.3336 8.48001 40.3816 8.528 40.4296 8.528H40.6536C41.4696 8.528 42.1256 9.18401 42.1256 10C42.1256 10.8 41.4696 11.456 40.6536 11.456H40.4296C40.3816 11.456 40.3336 11.504 40.3336 11.552V11.984C40.3336 12.912 39.5656 13.68 38.6376 13.68ZM48.03 13.936C46.878 13.936 45.79 13.648 44.846 12.992C44.014 12.4 43.006 11.312 43.31 10.336C43.454 9.92001 43.806 9.55201 44.238 9.36C45.006 9.072 45.742 9.37601 46.398 10.064C46.734 10.464 47.278 10.64 47.838 10.64C48.766 10.64 49.438 10.16 49.438 9.248C49.438 8.35201 48.814 7.792 47.79 7.792C47.086 7.792 46.558 8.03201 46.046 8.32C45.518 8.656 44.814 8.64001 44.302 8.288C43.774 7.936 43.47 7.328 43.534 6.688L43.902 2.272C43.998 1.216 44.894 0.400004 45.95 0.400004H50.67C51.582 0.400004 52.318 1.136 52.318 2.048C52.318 2.96 51.582 3.696 50.67 3.696H46.878C46.83 3.696 46.782 3.744 46.766 3.792L46.59 5.52C46.574 5.552 46.622 5.584 46.654 5.568C47.358 5.136 48.046 4.944 48.862 4.944C51.438 4.944 53.054 6.8 53.054 9.264C53.054 12.16 50.814 13.936 48.03 13.936ZM59.4888 13.936C56.4328 13.936 54.3368 11.856 54.3368 9.104C54.3368 7.024 55.6808 4.944 56.7688 3.28L58.2248 1.104C58.7368 0.320004 59.7128 3.8147e-06 60.6408 0.400004C61.3768 0.736004 61.7448 1.744 61.2168 2.512L59.7288 4.656C59.7128 4.688 59.7448 4.736 59.7768 4.72C62.7688 4.416 64.6088 6.624 64.6088 9.21601C64.6088 12.256 62.3048 13.936 59.4888 13.936ZM59.4568 10.704C60.5768 10.704 61.1048 9.87201 61.1048 9.04C61.1048 8.24 60.5928 7.37601 59.4568 7.37601C58.4968 7.37601 57.8248 8.08 57.8248 9.04C57.8248 10 58.4968 10.704 59.4568 10.704ZM74.5829 2.88L70.8069 12.4C70.3589 13.488 69.1909 13.856 68.4069 13.632C67.4469 13.392 66.9669 12.352 67.3189 11.52L70.4549 3.872C70.4709 3.824 70.4389 3.776 70.3909 3.776H66.8389C65.8949 3.776 65.1429 3.024 65.1429 2.096C65.1429 1.152 65.8949 0.400004 66.8389 0.400004H73.3509C73.8949 0.400004 74.3909 0.736004 74.5989 1.248C74.8069 1.776 74.8069 2.368 74.5829 2.88ZM81.0539 3.072C80.2539 3.072 79.5499 3.504 79.5499 4.304C79.5499 5.104 80.2059 5.568 81.0539 5.568C81.9019 5.568 82.5579 5.104 82.5579 4.304C82.5579 3.408 81.7099 3.072 81.0539 3.072ZM81.0539 8.03201C80.1259 8.03201 79.2459 8.528 79.2459 9.488C79.2459 10.448 80.0779 10.976 81.0539 10.976C81.8859 10.976 82.8619 10.56 82.8619 9.488C82.8619 8.544 81.9979 8.03201 81.0539 8.03201ZM81.0539 13.936C78.5419 13.936 75.8699 12.752 75.8699 9.92001C75.8699 8.56001 76.6379 7.408 77.8379 6.752C77.8699 6.72001 77.8699 6.672 77.8379 6.656C76.8139 6.08 76.1899 5.152 76.1899 3.936C76.1899 1.36 78.6539 0.144004 81.0539 0.144004C83.8059 0.144004 85.9499 1.6 85.9499 3.936C85.9499 5.2 85.2459 6.096 84.3019 6.656C84.2539 6.672 84.2699 6.72001 84.3019 6.752C85.5179 7.44 86.2379 8.592 86.2379 9.92001C86.2379 12.592 83.8379 13.936 81.0539 13.936ZM91.2351 13.712C90.4351 13.344 90.2111 12.336 90.7071 11.632L92.2751 9.42401C92.3071 9.392 92.2751 9.34401 92.2431 9.36C92.0511 9.37601 91.8911 9.392 91.7151 9.392C89.0911 9.392 87.4911 7.264 87.4911 4.864C87.4911 1.904 89.7471 0.144004 92.6271 0.144004C95.6351 0.144004 97.7791 2.256 97.7791 4.976C97.7791 7.08801 96.4671 9.08801 95.2831 10.8L93.6191 13.12C93.0591 13.904 91.9871 14.128 91.2351 13.712ZM92.6431 6.704C93.5871 6.704 94.2911 5.984 94.2911 5.04C94.2911 4.064 93.6191 3.376 92.6431 3.376C91.5711 3.376 90.9951 4.176 90.9951 5.04C90.9951 6.032 91.6831 6.704 92.6431 6.704ZM104.561 13.936C100.945 13.936 99.169 10.992 99.169 7.04C99.169 3.392 100.721 0.144004 104.561 0.144004C108.433 0.144004 109.969 3.408 109.969 7.04C109.969 10.88 108.289 13.936 104.561 13.936ZM104.561 10.48C105.985 10.48 106.401 8.896 106.401 7.04C106.401 5.184 105.985 3.6 104.561 3.6C103.105 3.6 102.737 5.296 102.737 7.04C102.737 8.35201 102.945 10.48 104.561 10.48Z';
const DIGIT_BOXES = [[99.1,10.9],[0,6.6],[8.4,10.1],[19.6,10.2],[30.5,11.7],[43.3,9.8],[54.3,10.4],[65.1,9.8],[75.8,10.5],[87.4,10.4]];

// Runs one step on an outfit, and returns the outfit afterwards. Nothing in here waits, so outfits can't mix
function dress(outfit, category, change) {
  worn = structuredClone(outfit);
  tab = category;
  change?.();
  draw();
  return structuredClone(worn);
}

const blank = () => ({ ...DEFAULT });
const random = () => dress(blank(), DEFAULT_TAB, randomise);
const put = (outfit, category, i) => dress(outfit, category, () => putOn(i));
const view = (outfit, category, read) => {
  let result;
  dress(outfit, category, () => {
    draw();
    result = read();
  });
  return result;
};

module.exports = {
  ACCESSORIES, ART, DIGIT_BOXES, DIGIT_PATH, HAIR, REQUIRED, TABS, blank, random, put, dress,
  // The pictures that make up an outfit, back to front
  layers: (outfit) => view(outfit, DEFAULT_TAB, () =>
    [...character().matchAll(/<img ([^>]*)>/g)].map(([, a]) => ({
      svg: svgs[a.match(/src="(\d+)"/)[1]],
      lift: Number(a.match(/translateY\((.+?)%\)/)?.[1] ?? 0) * 1.8,
    }))),
  // The choices in a category, in the website's order
  choices: (outfit, category) => view(outfit, category, () =>
    tileOrder().filter((i) => fits(category, i)).map((i) => ({
      i,
      worn: isWorn(i),
      blocked: (HAIR.includes(category) && hijab()) ||
        (category === "accessories" && ((hijab() && hijabBlocks(i)) || clashes(i))),
    }))),
};
