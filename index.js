const fs = require("node:fs");
const path = require("node:path");
const {
  ApplicationIntegrationType,
  Client,
  Events,
  GatewayIntentBits,
  InteractionContextType,
  MessageFlags,
  MessageType,
  Partials,
  Status,
  escapeMarkdown,
} = require("discord.js");
const { guildId, modlogChannelId, emojis } = require("./config.json");

// Read .env if there is one. Hosts that set variables in a dashboard don't need the file.
try {
  process.loadEnvFile(path.join(__dirname, ".env"));
} catch {}

const token = process.env.CLIENT_TOKEN?.trim();
if (!token || token === "paste-your-token-here") {
  console.error("CLIENT_TOKEN is not set. Copy .env.example to .env and paste your bot token in.");
  process.exit(1);
}

// These read the settings above, so they load after them
const db = require("./db");
const { emoji } = require("./util");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages, // to see Discord's "X joined" message, which the wave follows
    GatewayIntentBits.GuildMembers, // join/leave events. Must also be switched on in the Developer Portal
  ],
  // Without this, discord.js silently skips leaves by anyone it hasn't seen since starting up
  partials: [Partials.GuildMember],
  allowedMentions: { parse: [] },
});

// Wave when someone joins
client.on(Events.MessageCreate, async (message) => {
  if (message.guildId !== guildId || message.type !== MessageType.UserJoin) return;

  try {
    await message.channel.send(emoji(client, emojis.wave, "👋"));
  } catch (error) {
    console.error("Couldn't send the wave:", error.message);
  }
});

// Log joins and leaves
async function log(member, text) {
  if (member.guild.id !== guildId) return;

  try {
    const channel = await client.channels.fetch(modlogChannelId);
    await channel.send(text);
  } catch (error) {
    console.error("Couldn't write to the log channel:", error.message);
  }
}

client.on(Events.GuildMemberAdd, (member) =>
  log(member, `**${escapeMarkdown(member.user.username)}** joined! ${emoji(client, emojis.hello, "👋")}`),
);
client.on(Events.GuildMemberRemove, (member) =>
  log(member, `**${escapeMarkdown(member.user.username)}** left... ${emoji(client, emojis.wail, "😢")}`),
);

// Most commands only work in servers Nira has been added to. The ones marked "anywhere" also work for people
// who add her to their own account, in any server or DM
function setWhere({ data }, anywhere) {
  const { Guild, BotDM, PrivateChannel } = InteractionContextType;
  const { GuildInstall, UserInstall } = ApplicationIntegrationType;
  data.setContexts(...(anywhere ? [Guild, BotDM, PrivateChannel] : [Guild]));
  data.setIntegrationTypes(...(anywhere ? [GuildInstall, UserInstall] : [GuildInstall]));
}

// Slash commands: one file each in the commands folder. Delete a file to remove its command
const commands = new Map();
for (const file of fs.readdirSync(path.join(__dirname, "commands")).filter((name) => name.endsWith(".js"))) {
  let command;
  try {
    command = require(path.join(__dirname, "commands", file));
  } catch (error) {
    console.error(`Skipping commands/${file}, which couldn't load:`, error.message); // the rest of the bot still works
    continue;
  }
  if (command.needsDatabase && !db.enabled) continue;
  setWhere(command, command.anywhere);
  commands.set(command.data.name, command);
}

client.on(Events.InteractionCreate, async (interaction) => {
  if (interaction.isMessageComponent()) {
    // Menus and buttons that belong to a command start with its name. The rest are handled inside their own command
    const command = commands.get(interaction.customId.split(":")[0]);
    if (!command?.component || (!command.anywhere && !interaction.inCachedGuild())) return;
    try {
      await command.component(interaction);
    } catch (error) {
      console.error(`/${command.data.name} button failed:`, error);
      const reply = { content: "Something went wrong there. Please try again!", flags: MessageFlags.Ephemeral };
      await (interaction.deferred || interaction.replied ? interaction.followUp(reply) : interaction.reply(reply)).catch(() => {});
    }
    return;
  }
  if (!interaction.isChatInputCommand()) return;
  if (!interaction.inCachedGuild() && !commands.get(interaction.commandName)?.anywhere) {
    // The commands were added but the bot wasn't, which happens when an invite link leaves out the bot scope
    const content = "I'm not in this server properly yet. Please ask an admin to add me again.";
    return interaction.reply({ content, flags: MessageFlags.Ephemeral }).catch(() => {});
  }

  try {
    await commands.get(interaction.commandName)?.execute(interaction, commands);
  } catch (error) {
    console.error(`/${interaction.commandName} failed:`, error);
    const reply = { content: "There was an error while executing this command!", flags: MessageFlags.Ephemeral };
    await (interaction.deferred || interaction.replied ? interaction.followUp(reply) : interaction.reply(reply)).catch(() => {});
  }
});

// Commands with an "onlyIn" server ID exist in that server and nowhere else
async function addServerCommands(guild) {
  const own = [...commands.values()].filter((command) => guild && command.onlyIn === guild.id);
  if (!own.length) return;
  try {
    await guild.commands.set(own.map((command) => command.data));
    console.log(`Only in ${guild.name}: ${own.map((command) => `/${command.data.name}`).join(", ")}`);
  } catch (error) {
    console.warn(`Couldn't add commands to ${guild.name} (${error.message}).`);
  }
}
client.on(Events.GuildCreate, addServerCommands); // when Nira is added to a server later on

// Say on startup if something is set up wrong, rather than failing quietly later
client.once(Events.ClientReady, async () => {
  console.log(`${client.user.tag} activated!`);

  if (db.enabled) {
    try {
      await db.setup();
      console.log("Fishing database ready");
    } catch (error) {
      console.warn(`Can't reach the fishing database (${error.message}). Check DATABASE_URL.`);
    }
  } else {
    console.log("No DATABASE_URL, so the fishing commands are off");
  }

  try {
    const all = [...commands.values()];
    const shared = all.filter((command) => !command.onlyIn);
    const register = () => client.application.commands.set(shared.map((command) => command.data));
    await register().catch((error) => {
      // Discord refuses these if User Install is off, so carry on with servers only
      console.warn(`Couldn't offer commands outside servers (${error.message}). Turn on User Install on the Installation page of the Developer Portal, then restart.`);
      shared.forEach((command) => setWhere(command, false));
      return register();
    });
    for (const id of new Set(all.map((command) => command.onlyIn).filter(Boolean))) await addServerCommands(client.guilds.cache.get(id));
    console.log(`${commands.size} slash commands ready in ${client.guilds.cache.size} server(s)`);
  } catch (error) {
    console.warn(`Couldn't set up the slash commands (${error.message}). Try inviting the bot again with the README link.`);
  }

  // The wave and the join/leave log only work in the home server
  const guild = client.guilds.cache.get(guildId);
  if (!guild) {
    console.warn(`Not in the server with ID ${guildId}. Invite the bot, or fix guildId in config.json.`);
    return;
  }
  console.log(`Watching ${guild.name}`);

  if (!guild.systemChannel) {
    console.warn("No system messages channel is set in Server Settings, so there's nothing to wave at.");
  }
  try {
    await client.channels.fetch(modlogChannelId);
  } catch (error) {
    console.warn(`Can't open the log channel (${error.message}). Check modlogChannelId and the bot's permissions.`);
  }
});

function fail(error) {
  if (/disallowed intent|privileged intent/i.test(error.message)) {
    console.error("Discord refused the connection: switch on Server Members Intent on the Bot page of the Developer Portal.");
  } else {
    console.error("Can't stay connected to Discord:", error.message);
  }
  process.exit(1);
}

client.on(Events.Error, (error) => console.error(error));
client.on(Events.ShardError, (error) => {
  // a missing intent is reported here; other connection errors are retried automatically
  if (/disallowed intent/i.test(error.message)) fail(error);
  console.error("Connection error:", error.message);
});

// One slip in a command shouldn't take the whole bot down
process.on("unhandledRejection", (error) => console.error("Something went wrong, carrying on:", error));

// If Discord drops the bot for good, or it can't reconnect, stop so that start.js can start it afresh
client.on(Events.ShardDisconnect, ({ code }) => fail(new Error(`Discord closed the connection (code ${code})`)));
let lastOnline = Date.now();
setInterval(() => {
  const { shards } = client.ws;
  if (shards.size && shards.every((shard) => shard.status === Status.Ready)) lastOnline = Date.now();
  else if (Date.now() - lastOnline > 5 * 60 * 1000) fail(new Error("offline for 5 minutes"));
}, 30 * 1000);

client.login(token).catch(fail);
