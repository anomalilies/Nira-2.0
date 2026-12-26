const { ACCESSORIES } = require("./rules");

// Accessories people unlock with fishy. One price covers every colour and style, and both sides.
// An average catch is about 50. Glasses, hearing aids, the wheelchair and hijabs should always stay free
const SHOP = {
  clips: { name: "hair clips", price: 50, match: (name) => name.endsWith("hair clips") },
  headbands: { name: "headbands", price: 50, match: (name) => name === "headband" },
  bows: { name: "bows", price: 50, match: (name) => name === "left bow" || name === "right bow" },
  frills: { name: "frill headbands", price: 50, match: (name) => name === "frill headband" },
  eyepatch: { name: "eyepatches", price: 50, match: (name) => name === "eyepatch" },
  earrings: { name: "earrings", price: 50, match: (name) => name.endsWith("earring") },
  sidebows: { name: "side bows", price: 50, match: (name) => name.endsWith("side bow") },
  flowers: { name: "flowers", price: 100, match: (name) => name.endsWith("flower") },
  necklace: { name: "necklaces", price: 100, match: (name) => name === "necklace" },
  beret: { name: "berets", price: 200, match: (name, i) => name === "hat" && i < firstHat + 3 },
  headphones: { name: "headphones", price: 250, match: (name) => name === "headphones" },
  cap: { name: "baseball caps", price: 200, match: (name, i) => name === "hat" && i >= firstHat + 3 },
};
const firstHat = ACCESSORIES.findIndex(({ name }) => name === "hat");

// Which shop item each accessory belongs to, if any
const itemFor = ACCESSORIES.map(({ name }, i) => Object.keys(SHOP).find((id) => SHOP[id].match(name, i)));

module.exports = { SHOP, itemFor, firstHat };
