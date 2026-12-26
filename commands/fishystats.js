const { EmbedBuilder, MessageFlags, SlashCommandBuilder } = require("discord.js");
const { colour } = require("../config.json");
const db = require("../db");

module.exports = {
  needsDatabase: true,
  anywhere: true,
  data: new SlashCommandBuilder()
    .setName("fishystats")
    .setDescription("Group your previous catches by type.")
    .addUserOption((option) => option.setName("user").setDescription("Who you want to check the stats of.")),
  async execute(interaction) {
    const target = interaction.options.getUser("user") ?? interaction.user;
    const stats = await db.getStats(target.id);
    if (!stats) {
      return interaction.reply({
        content: "There's nothing to see here, but at least there's plenty more fish in the sea!",
        flags: MessageFlags.Ephemeral,
      });
    }

    // Catches people received, which includes gifts, so the averages and percentages add up
    const catches = db.TYPES.reduce((sum, type) => sum + stats[type], 0) || 1;
    const embed = new EmbedBuilder()
      .setColor(colour)
      .setTitle("Fishy Stats 🎣")
      .setDescription(
        [
          `Current fishy: **${stats.total_fish - stats.fish_spent}**`,
          `Total earned: **${stats.total_fish}**`,
          `Fishy gifted: **${stats.fish_gifted}**`,
          `Times fished: **${stats.times_fished}**`,
          `Biggest fish: **${stats.biggest_fish}**`,
          `Average fish: **${(stats.total_fish / catches).toFixed(2)}**`,
        ].join("\n"),
      )
      .addFields({
        name: "Rarity Breakdown",
        value: db.TYPES.map(
          (type) =>
            `${type[0].toUpperCase()}${type.slice(1)}: **${stats[type]}** (${((stats[type] / catches) * 100).toFixed(2)}%)`,
        ).join("\n"),
      })
      .setFooter({ text: target.username, iconURL: target.displayAvatarURL() })
      .setTimestamp();
    return interaction.reply({ embeds: [embed] });
  },
};
