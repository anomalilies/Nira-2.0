const { EmbedBuilder, SlashCommandBuilder, escapeMarkdown } = require("discord.js");
const { colour } = require("../config.json");
const db = require("../db");

const PLACES = 10;
const MEDALS = ["🥇", "🥈", "🥉"];
const BATCH = 100; // the most members Discord lets a bot look up at once
const MAX_BATCHES = 10;

module.exports = {
  needsDatabase: true,
  data: new SlashCommandBuilder().setName("fishyleaderboard").setDescription("See who has the most fishy in this server."),
  async execute(interaction) {
    await interaction.deferReply();

    // Scores are shared by every server, so go down the list and keep the players who are in this one
    const top = [];
    for (let batch = 0; batch < MAX_BATCHES && top.length < PLACES; batch++) {
      const players = await db.getTop(BATCH, batch * BATCH);
      if (!players.length) break;
      const members = await interaction.guild.members.fetch({ user: players.map((player) => player.user_id), time: 15000 });
      for (const player of players) {
        const member = members.get(player.user_id);
        if (member && top.length < PLACES) top.push({ name: member.displayName, total: player.total_fish });
      }
      if (players.length < BATCH) break;
    }

    if (!top.length) return interaction.editReply("Nobody here has caught anything yet. Try `/fishy`!");

    const embed = new EmbedBuilder()
      .setColor(colour)
      .setTitle("Fishy Leaderboard 🎣")
      .setDescription(
        top.map(({ name, total }, i) => `${MEDALS[i] ?? `**${i + 1}.**`} ${escapeMarkdown(name)}: **${total}** fishy`).join("\n"),
      )
      .setFooter({ text: interaction.guild.name })
      .setTimestamp();
    return interaction.editReply({ embeds: [embed] });
  },
};
