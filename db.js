// The fishing game's database. Without a DATABASE_URL the game is switched off and the rest of the bot still works
const { Pool } = require("pg");

const url = process.env.DATABASE_URL?.trim();
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url ?? "");
const pool = url
  ? // Heroku's databases use certificates that can't be checked, hence rejectUnauthorized
    new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 15000, ssl: local ? false : { rejectUnauthorized: false } })
  : null;
pool?.on("error", (error) => console.error("Database connection dropped:", error.message)); // reconnects by itself

const COOLDOWN = 2 * 60 * 60; // seconds
const TYPES = ["trash", "common", "uncommon", "rare", "legendary"];

async function setup() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS fishy (
      user_id      TEXT PRIMARY KEY,
      total_fish   INTEGER NOT NULL DEFAULT 0,
      fish_gifted  INTEGER NOT NULL DEFAULT 0,
      times_fished INTEGER NOT NULL DEFAULT 0,
      biggest_fish INTEGER NOT NULL DEFAULT 0,
      ${TYPES.map((type) => `${type} INTEGER NOT NULL DEFAULT 0`).join(", ")},
      last_fish    TIMESTAMPTZ
    )`);
  await pool.query("ALTER TABLE fishy ADD COLUMN IF NOT EXISTS fish_spent INTEGER NOT NULL DEFAULT 0");
  await pool.query("CREATE TABLE IF NOT EXISTS dressup_unlocks (user_id TEXT, item TEXT, PRIMARY KEY (user_id, item))");
}

async function getStats(userId) {
  const { rows } = await pool.query("SELECT * FROM fishy WHERE user_id = $1", [userId]);
  return rows[0];
}

// When someone can next fish, as a Unix time in seconds, or null if they can fish now
function nextFish(stats) {
  if (!stats?.last_fish) return null;
  const next = Math.ceil(new Date(stats.last_fish).getTime() / 1000) + COOLDOWN;
  return next * 1000 > Date.now() ? next : null;
}

// Use up someone's turn. One statement, so running /fishy twice at once can't get around the wait
async function takeTurn(userId, gifted) {
  const { rows } = await pool.query(
    `INSERT INTO fishy (user_id, times_fished, fish_gifted, last_fish) VALUES ($1, 1, $2, now())
     ON CONFLICT (user_id) DO UPDATE SET
       times_fished = fishy.times_fished + 1,
       fish_gifted = fishy.fish_gifted + $2,
       last_fish = now()
     WHERE fishy.last_fish IS NULL OR fishy.last_fish <= now() - make_interval(secs => $3)
     RETURNING user_id`,
    [userId, gifted, COOLDOWN],
  );
  return rows.length > 0;
}

// Give someone a catch, and return how many fishy they have to spend now
async function addCatch(userId, type, amount) {
  if (!TYPES.includes(type)) throw new Error(`Unknown catch type ${type}`);
  const { rows } = await pool.query(
    `INSERT INTO fishy (user_id, total_fish, biggest_fish, ${type}) VALUES ($1, $2, $2, 1)
     ON CONFLICT (user_id) DO UPDATE SET
       total_fish = fishy.total_fish + $2,
       biggest_fish = GREATEST(fishy.biggest_fish, $2),
       ${type} = fishy.${type} + 1
     RETURNING total_fish - fish_spent AS current`,
    [userId, amount],
  );
  return rows[0].current;
}

// Everyone with fish, highest first
async function getTop(limit, offset) {
  const { rows } = await pool.query(
    "SELECT user_id, total_fish FROM fishy WHERE total_fish > 0 ORDER BY total_fish DESC, user_id LIMIT $1 OFFSET $2",
    [limit, offset],
  );
  return rows;
}

// Which dress-up accessories someone has unlocked
async function getUnlocks(userId) {
  const { rows } = await pool.query("SELECT item FROM dressup_unlocks WHERE user_id = $1", [userId]);
  return rows.map((row) => row.item);
}

// Spend fishy on an accessory. One statement, so it can't take the fishy without giving the item.
// total_fish isn't touched, so spending never moves anyone down the leaderboard
async function unlock(userId, item, price) {
  try {
    const { rows } = await pool.query(
      `WITH paid AS (
         UPDATE fishy SET fish_spent = fish_spent + $3
         WHERE user_id = $1 AND total_fish - fish_spent >= $3
         RETURNING user_id
       )
       INSERT INTO dressup_unlocks (user_id, item) SELECT user_id, $2 FROM paid RETURNING item`,
      [userId, item, price],
    );
    return rows.length > 0;
  } catch (error) {
    if (error.code === "23505") return true; // a double click: already unlocked, and the second payment is undone
    throw error;
  }
}

const deleteStats = (userId) =>
  pool.query("WITH unlocks AS (DELETE FROM dressup_unlocks WHERE user_id = $1) DELETE FROM fishy WHERE user_id = $1", [userId]);

module.exports = { enabled: Boolean(pool), TYPES, setup, getStats, getTop, nextFish, takeTurn, addCatch, getUnlocks, unlock, deleteStats };
