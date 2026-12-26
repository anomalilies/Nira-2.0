const { EmbedBuilder, MessageFlags, SlashCommandBuilder } = require("discord.js");
const { colour } = require("../config.json");

module.exports = {
  data: new SlashCommandBuilder().setName("help").setDescription("List all commands."),
  async execute(interaction, commands) {
    const list = [...commands.values()]
      .filter(({ data, onlyIn }) => data.name !== "say" && (!onlyIn || onlyIn === interaction.guildId))
      .map(({ data }) => `\`/${data.name}\`: ${data.description}`)
      .join("\n");

    const embed = new EmbedBuilder()
      .setColor(colour)
      .setTitle(`${interaction.client.user.username}'s Commands`)
      .setDescription(list);
    return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
