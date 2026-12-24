// Runs the bot and brings it back if it ever stops. Heroku restarts a crashed app too, but waits longer
// and longer between tries, which can leave the bot offline for a long time.
const { spawn } = require("node:child_process");
const path = require("node:path");

const FIRST_WAIT = Number(process.env.RESTART_WAIT_MS) || 5000;
const LONGEST_WAIT = 5 * 60 * 1000; // also keeps well under Discord's daily limit on logins
const STABLE_AFTER = 10 * 60 * 1000;

let wait = FIRST_WAIT;
let bot;
let stopping = false;

function run() {
  const started = Date.now();
  bot = spawn(process.execPath, [path.join(__dirname, "index.js")], { stdio: "inherit" });

  bot.once("close", (code, signal) => {
    if (stopping) process.exit(0);
    if (Date.now() - started > STABLE_AFTER) wait = FIRST_WAIT;
    console.error(`Nira stopped (${signal ?? `code ${code}`}). Restarting in ${Math.round(wait / 1000)} seconds.`);
    setTimeout(run, wait);
    wait = Math.min(wait * 2, LONGEST_WAIT);
  });
}

// Heroku asks politely before it stops or restarts the app
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => {
    stopping = true;
    if (!bot || bot.exitCode !== null || bot.signalCode !== null) process.exit(0);
    bot.kill("SIGTERM");
  });
}

run();
