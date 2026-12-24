const { MessageFlags, SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder().setName("ping").setDescription("Check if Nira is alive."),
  async execute(interaction) {
    return interaction.reply({ content: "Pong! 🏓", flags: MessageFlags.Ephemeral });
  },
};
