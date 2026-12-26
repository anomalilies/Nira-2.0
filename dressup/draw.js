const sharp = require("sharp");
const { ACCESSORIES, DIGIT_BOXES, DIGIT_PATH, TABS, choices, layers, svgs, ART } = require("./rules");

// Keep memory use low: Heroku's small dynos don't have much
sharp.cache(false);
sharp.concurrency(1);

const PINK = "#ff7dbc";
const PALE = "#ffeef6";
const TILE = 180;
const COLUMNS = 3;
const ROWS = 4;
const HEIGHT = TILE * ROWS;
const CHARACTER = 600;

// Pictures reuse the same names inside for patterns and styles, so number them before putting them together
function inner(svg, n) {
  return svg
    .replace(/<svg[^>]*>/, "")
    .replace(/<\/svg>\s*$/, "")
    .replace(/\bid="([^"]+)"/g, `id="p${n}-$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#p${n}-$1)`)
    .replace(/\bcls-(\d+)/g, `p${n}-cls-$1`);
}

const digitParts = DIGIT_PATH.split(/(?=M)/);
const digitPaths = DIGIT_BOXES.map(([x, w]) =>
  digitParts.filter((part) => parseFloat(part.slice(1)) >= x && parseFloat(part.slice(1)) <= x + w).join(""),
);

// A number in the website's own lettering, so it doesn't depend on which fonts the server has
function number(n, x, y, colour) {
  let at = x;
  return [...String(n)]
    .map((digit) => {
      const [left, width] = DIGIT_BOXES[digit];
      const path = `<path fill="${colour}" transform="translate(${at - left * 1.7} ${y}) scale(1.7)" d="${digitPaths[digit]}"/>`;
      at += (width + 1.5) * 1.7;
      return path;
    })
    .join("");
}

const padlock = (x, y) =>
  `<g transform="translate(${x} ${y})"><path d="M7 14V9a7 7 0 0 1 14 0v5" fill="none" stroke="${PINK}" stroke-width="4"/>` +
  `<rect x="2" y="13" width="24" height="18" rx="4" fill="${PINK}"/></g>`;

function tile({ i, worn, blocked, locked }, category, place, label) {
  const x = CHARACTER + (place % COLUMNS) * TILE;
  const y = Math.floor(place / COLUMNS) * TILE;
  const [cx, cy, w] = (category === "accessories" ? ACCESSORIES[i] : TABS.find((tab) => tab.id === category)).crop;
  const size = TILE - 12;
  const art = `<svg x="${x + 6}" y="${y + 6}" width="${size}" height="${size}" viewBox="${cx - w / 2} ${cy - w / 2} ${w} ${w}">${inner(ART[category][i], `t${place}`)}</svg>`;
  return (
    `<rect x="${x + 5}" y="${y + 5}" width="${TILE - 10}" height="${TILE - 10}" rx="18" fill="${worn ? PALE : "#fff"}" stroke="${worn ? PINK : "#ddd"}" stroke-width="${worn ? 6 : 3}"/>` +
    `<g opacity="${blocked ? 0.2 : locked ? 0.5 : 1}">${art}</g>` +
    `<rect x="${x + 11}" y="${y + 11}" width="${label > 9 ? 50 : 34}" height="34" rx="10" fill="${worn ? PALE : "#fff"}" opacity="0.9"/>` +
    number(label, x + 17, y + 16, blocked ? "#bbb" : PINK) +
    (locked ? padlock(x + TILE - 44, y + 12) : "")
  );
}

// The character, and beside it a page of numbered choices if a category is open
async function draw(outfit, category, page = []) {
  const width = CHARACTER + (page.length ? COLUMNS * TILE : 0);
  const character = layers(outfit)
    .map(({ svg, lift }, n) => `<svg y="${lift * 4}" width="${CHARACTER}" height="${HEIGHT}" viewBox="0 0 150 180">${inner(svg, n)}</svg>`)
    .join("");
  const tiles = page.map((choice, place) => tile(choice, category, place, choice.label)).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${HEIGHT}"><rect width="100%" height="100%" fill="#fff"/>${character}${tiles}</svg>`;
  return sharp(Buffer.from(svg)).png({ compressionLevel: 6, palette: false }).toBuffer();
}

module.exports = { PAGE: COLUMNS * ROWS, draw };
