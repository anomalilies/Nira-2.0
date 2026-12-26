const { ART } = require("./rules");

// An outfit is packed into its picture's file name, so nothing is saved and old messages work after a restart.
// Only add to the end of this list, or outfits in older messages will come out wrong
const ORDER = ["backHair", "face", "body", "arms", "eyes", "eyebrows", "mouth", "blush", "fringe", "pigtails",
  "sideHair", "tops", "dresses", "bottoms", "socks", "shoes"];
const NONE = 255;
const FLAGS = 12; // bytes, so room for 96 accessories

function pack(outfit) {
  const bytes = Buffer.alloc(ORDER.length + FLAGS, 0);
  ORDER.forEach((id, n) => (bytes[n] = outfit[id] ?? NONE));
  for (const i of outfit.accessories ?? []) bytes[ORDER.length + (i >> 3)] |= 1 << (i & 7);
  return bytes.toString("hex");
}

function unpack(text) {
  const bytes = Buffer.from(text, "hex");
  const outfit = {};
  ORDER.forEach((id, n) => {
    if (bytes[n] < ART[id].length) outfit[id] = bytes[n];
  });
  const accessories = ART.accessories.map((_, i) => i).filter((i) => bytes[ORDER.length + (i >> 3)] & (1 << (i & 7)));
  if (accessories.length) outfit.accessories = accessories;
  return outfit;
}

const toFileName = ({ category, page, outfit }) => `character_${category ?? "none"}_${page ?? 0}_${pack(outfit)}.png`;
function fromFileName(name) {
  const [, category, page, packed] = name?.match(/^character_([a-zA-Z]+)_(\d+)_([0-9a-f]{56})\.png$/) ?? [];
  return packed && { category: category === "none" ? undefined : category, page: Number(page), outfit: unpack(packed) };
}

module.exports = { pack, unpack, toFileName, fromFileName };
