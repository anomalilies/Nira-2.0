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
    // Carry on past the top 10 until we reach whoever ran the command, to work out their position
    const you = await db.getStats(interaction.user.id);
    const top = [];
    let place = 0;
    let yourPlace = null;
    const done = () => top.length === PLACES && (yourPlace || !you?.total_fish);

    for (let batch = 0; batch < MAX_BATCHES && !done(); batch++) {
      const players = await db.getTop(BATCH, batch * BATCH);
      if (!players.length) break;
      const members = await interaction.guild.members.fetch({ user: players.map((player) => player.user_id), time: 15000 });
      for (const player of players) {
        const member = members.get(player.user_id);
        if (!member) continue;
        place++;
        if (place <= PLACES) top.push({ name: member.displayName, total: player.total_fish });
        if (player.user_id === interaction.user.id) yourPlace = place;
      }
      if (players.length < BATCH) break;
    }

    if (!top.length) return interaction.editReply("Nobody here has caught anything yet. Try `/fishy`!");

    let position = "You haven't caught anything yet. Try `/fishy`!";
    if (yourPlace) position = `You're **#${yourPlace}** with **${you.total_fish}** fishy earned`;
    else if (you?.total_fish) position = `You've earned **${you.total_fish}** fishy, but you're too far down to place yet`;

    const embed = new EmbedBuilder()
      .setColor(colour)
      .setTitle("Fishy Leaderboard 🎣")
      .setDescription(
        top.map(({ name, total }, i) => `${MEDALS[i] ?? `**${i + 1}.**`} ${escapeMarkdown(name)}: **${total}** fishy earned`).join("\n"),
      )
      .addFields({ name: "Your position", value: position })
      .setFooter({ text: interaction.guild.name })
      .setTimestamp();
    return interaction.editReply({ embeds: [embed] });
  },
};
