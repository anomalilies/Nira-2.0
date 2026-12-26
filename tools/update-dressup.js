// Copies the art and the dressing rules out of the dress-up website, so /dressup always matches it.
// After changing the website, run: node tools/update-dressup.js path/to/dress-up/index.html
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(process.argv[2], "utf8");
const out = path.join(__dirname, "..", "dressup");

// The text from one marker up to another. Stops if the website has changed too much to find them
function between(from, to) {
  const start = html.indexOf(from);
  const end = html.indexOf(to, start);
  if (start < 0 || end < 0) throw new Error(`Couldn't find "${start < 0 ? from : to}" in the website`);
  return html.slice(start, end);
}
function swap(code, from, to) {
  if (code.split(from).length !== 2) throw new Error(`Expected "${from}" once in the website`);
  return code.replace(from, () => to);
}

const art = new Function(`${between("const ART = {", "const LABELS = {")}\nreturn ART;`)();
fs.writeFileSync(path.join(out, "art.json"), JSON.stringify(art));

let rules = between("const TABS = [", "function draw() {");
rules = swap(rules, "const $ = id => document.getElementById(id);\n", "");
rules = swap(rules, "const uri = svg => 'data:image/svg+xml,' + encodeURIComponent(svg);\n", "");

const draw = between("function draw() {", "  $('stage').innerHTML = character();") + "}\n\n";
const choosing = between("// A face sets the body and arm skin", "function wear(i)");
let random = between("const rand = n =>", "/* ---------- Turn timer ---------- */");
random = swap(random, "  startClock();\n", "");

const digits = html.match(/const DIGIT_PATH = .*\n/)[0] + "const DIGIT_BOXES = " + html.match(/const DIGITS = (\[\[.*?\]\])\.map/)[1] + ";\n";

fs.writeFileSync(
  path.join(out, "rules.js"),
  `// Made by tools/update-dressup.js from the dress-up website. Change it there, not here
const ART = require("./art.json");

// Each picture is swapped for a number while the rules arrange them, then looked up again to draw
const svgs = [];
const numbers = new Map();
function uri(svg) {
  if (!numbers.has(svg)) numbers.set(svg, svgs.push(svg) - 1);
  return String(numbers.get(svg));
}

${rules}${draw}${choosing}${random}
${digits}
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
      svg: svgs[a.match(/src="(\\d+)"/)[1]],
      lift: Number(a.match(/translateY\\((.+?)%\\)/)?.[1] ?? 0) * 1.8,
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
`,
);
console.log(`Copied ${Object.values(art).flat().length} pictures`);
