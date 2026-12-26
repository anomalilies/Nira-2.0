# Nira lite

Nira-chan, trimmed down. In every server:

- slash commands (`/help` lists them)
- the fishing game, if you give it a database. Scores and the two-hour wait are shared by all servers, but each leaderboard shows only that server's members
- `/dressup`, which uses the art and rules from the dress-up website. Some accessories are unlocked with fishy: prices are in `dressup/shop.js`. After changing the website, run `node tools/update-dressup.js path/to/index.html` to copy the changes over

Only in the home server, set in `config.json`:

- sends the wave emoji after Discord's own "X joined" message
- posts joins and leaves in the mod log channel
- `/invite`, and `/say` for the bot owner

To keep a command to one server, give its file an `onlyIn` server ID, like `commands/uncle.js`.

Each command is one file in the `commands` folder. Delete a file to remove that command.

## 1. Create the bot

1. Go to https://discord.com/developers/applications and choose **New Application**.
2. On the **Bot** page, choose **Reset Token** and copy the token. Treat it like a password.
3. Further down the same page, switch on **Server Members Intent**. The other two intents can stay off.
4. Copy the **Application ID** from **General Information**, put it in this link in place of `APP_ID`, then open it:

   `https://discord.com/oauth2/authorize?client_id=APP_ID&scope=bot%20applications.commands&permissions=537201728`

   That asks for View Channels, Send Messages, Use External Emojis, Add Reactions, Read Message History and Manage Webhooks. The last one lets `/uwu` and `/yunyah` post under another name and picture. If you skip it, everything else still works.

## 2. Put it on Heroku

You don't need to install anything on your own computer for this.

1. On GitHub, make a new **private** repository and upload the files from this folder (the files and the `commands` and `data` folders, not the outer folder).
   Leave out `.env` if you have made one.
2. On https://dashboard.heroku.com, create a new app.
3. In **Settings**, choose **Reveal Config Vars** and add `CLIENT_TOKEN` with your bot's token as the value.
4. In **Deploy**, connect GitHub, pick the repository, then choose **Deploy Branch** at the bottom.
5. In **Resources**, switch the **worker** dyno on. If a **web** dyno is listed, switch it off: the bot isn't a website, so Heroku would keep restarting it.
6. Open **More > View logs**. You should see `YourBot#1234 activated!`, plus a warning if something needs fixing.

If the bot crashes, `start.js` restarts it after a few seconds and writes the reason in the logs.

Run only one worker, and don't run the bot on your computer at the same time, or everything gets posted twice.

## 3. Turn on the fishing game (optional)

It needs a Postgres database to remember everyone's fish. Either:

- **Neon (free plan):** make a project at https://neon.com, copy its connection string (it starts with `postgresql://`), and add it on Heroku under **Settings > Reveal Config Vars** as `DATABASE_URL`. Treat it like a password.
- **Heroku Postgres (paid):** in your app's **Resources** tab, add **Heroku Postgres** on the **Essential 0** plan. Heroku sets `DATABASE_URL` for you.

The bot restarts by itself, makes its own table, and adds `/fishy`, `/fishystats`, `/fishytimer`, `/fishyleaderboard` and `/deletefishy`. The logs should say `Fishing database ready`. Without a database those five commands stay hidden.

It stores each player's Discord user ID, their fishing scores and when they last fished. Players can erase theirs with `/deletefishy`.

## 4. Check your server

- **Server Settings > Engagement** (or Overview): the "random welcome message when someone joins" option must be on. The wave follows that message.
- If the mod log channel is private, add the bot to it.

## Settings

The server, log channel, bot owner, server invite and emojis are in `config.json`. To copy an ID in Discord, switch on Developer Mode in the Advanced settings, then right-click the server or channel.

## Running it on your own computer instead

Needs Node.js 24. Copy `.env.example` to a new file called `.env`, paste the token after `CLIENT_TOKEN=`, then in this folder run `npm install` and `npm start`. It is online only while that is running. Never upload `.env` to GitHub.
