const { ART } = require("./rules");

// An outfit is packed into the buttons themselves, so nothing is saved and old messages work after a restart.
// Only add to the end of this list, or outfits in older messages will come out wrong
const ORDER = ["backHair", "face", "body", "arms", "eyes", "eyebrows", "mouth", "blush", "fringe", "pigtails",
  "sideHair", "tops", "dresses", "bottoms", "socks", "shoes"];
const NONE = 255;
const FLAGS = 12; // bytes, so room for 96 accessories

function pack(outfit) {
  const bytes = Buffer.alloc(ORDER.length + FLAGS, 0);
  ORDER.forEach((id, n) => (bytes[n] = outfit[id] ?? NONE));
  for (const i of outfit.accessories ?? []) bytes[ORDER.length + (i >> 3)] |= 1 << (i & 7);
  return bytes.toString("base64url");
}

function unpack(text) {
  const bytes = Buffer.from(text, "base64url");
  const outfit = {};
  ORDER.forEach((id, n) => {
    if (bytes[n] < ART[id].length) outfit[id] = bytes[n];
  });
  const accessories = ART.accessories.map((_, i) => i).filter((i) => bytes[ORDER.length + (i >> 3)] & (1 << (i & 7)));
  if (accessories.length) outfit.accessories = accessories;
  return outfit;
}

module.exports = { pack, unpack };
